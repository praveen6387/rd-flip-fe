import { selectionUploadPath } from "@/lib/photo-selection/folder";

const COMPRESS_CONCURRENCY = 2;
const UPLOAD_CONCURRENCY = 4;
const MAX_READY = 8;
const PREPARE_TIMEOUT_MS = 45000;

let workers = null;
let workerCursor = 0;
let nextJob = 0;
const jobs = new Map();

function canUseWorker() {
  return (
    typeof Worker !== "undefined" &&
    typeof OffscreenCanvas !== "undefined" &&
    typeof createImageBitmap === "function"
  );
}

function rejectWorkerJobs(worker, error) {
  for (const [id, job] of jobs) {
    if (job.worker !== worker) continue;
    jobs.delete(id);
    job.reject(error);
  }
}

function stopWorkers() {
  if (!workers) return;
  const current = workers;
  workers = null;
  current.forEach((worker) => {
    rejectWorkerJobs(worker, new Error("Photo preparation failed."));
    worker.terminate();
  });
}

function getWorkers() {
  if (!canUseWorker()) return null;
  if (!workers) {
    workers = Array.from({ length: COMPRESS_CONCURRENCY }, () => {
      const worker = new Worker(
        new URL("./selectionOptimize.worker.js", import.meta.url),
        { type: "module" }
      );
      worker.onmessage = (event) => {
        const job = jobs.get(event.data?.id);
        if (!job) return;
        jobs.delete(event.data.id);
        if (event.data.error) job.reject(new Error(event.data.error));
        else job.resolve(event.data);
      };
      worker.onerror = () => {
        stopWorkers();
      };
      return worker;
    });
  }
  return workers;
}

let mainThreadChain = Promise.resolve();

function optimizeOnMainThread(file) {
  const run = mainThreadChain.then(async () => {
    const { optimizeSelectionImage } = await import("./selectionOptimize");
    return optimizeSelectionImage(file);
  });
  mainThreadChain = run.catch(() => {});
  return run;
}

function optimizeInWorker(file, attempt = 0) {
  const pool = getWorkers();
  if (!pool) return optimizeOnMainThread(file);
  const id = ++nextJob;
  const worker = pool[workerCursor % pool.length];
  workerCursor += 1;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      if (!jobs.has(id)) return;
      jobs.delete(id);
      reject(new Error("Photo preparation timed out."));
    }, PREPARE_TIMEOUT_MS);
    jobs.set(id, {
      worker,
      resolve: (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      reject: (error) => {
        clearTimeout(timer);
        reject(error);
      },
    });
    try {
      worker.postMessage({ id, file });
    } catch (error) {
      jobs.delete(id);
      clearTimeout(timer);
      reject(error);
    }
  }).catch((error) => {
    const retryable = error?.message === "Photo preparation timed out." || error?.message === "Photo preparation failed.";
    if (error?.message === "Photo preparation timed out.") stopWorkers();
    if (retryable && attempt < 1 && canUseWorker()) return optimizeInWorker(file, attempt + 1);
    if (retryable) return optimizeOnMainThread(file);
    throw error;
  });
}

function photoLabel(file) {
  return file?.selectionRelativePath || file?.name || "Photo";
}

function withPhotoName(file, error, fallback) {
  const label = photoLabel(file);
  const message = error?.message || fallback;
  return new Error(message.includes(label) ? message : `${label}: ${message}`);
}

export async function prepareSelectionPhoto(file) {
  try {
    const optimized = await optimizeInWorker(file);
    const prepared = new File([optimized.blob], file.name, {
      type: optimized.blob.type || file.type || "image/jpeg",
      lastModified: file.lastModified,
    });
    prepared.selectionRelativePath =
      file.selectionRelativePath || selectionUploadPath(file);
    prepared.selectionCategory = file.selectionCategory || "";
    return prepared;
  } catch (error) {
    throw withPhotoName(file, error, "Could not prepare this photo.");
  }
}

export async function prepareAndUploadSelection(files, uploadOne, onProgress) {
  const uploaded = new Array(files.length);
  const ready = [];
  let compressCursor = 0;
  let compressed = 0;
  let finished = 0;
  let compressorsDone = 0;
  let failed = false;
  let failure = null;
  let epoch = 0;
  const waiters = [];
  let lastReport = 0;

  function notify() {
    epoch += 1;
    waiters.splice(0).forEach((resolve) => resolve());
  }

  function waitForChange() {
    const seen = epoch;
    return new Promise((resolve) => {
      if (epoch !== seen) resolve();
      else waiters.push(resolve);
    });
  }

  function report(force = false) {
    const now = Date.now();
    if (!force && finished !== files.length && now - lastReport < 200) return;
    lastReport = now;
    onProgress?.({
      phase: finished === files.length ? "save" : "upload",
      current: finished,
      total: files.length,
      prepared: compressed,
    });
  }

  async function compressWorker() {
    try {
      while (!failed && compressCursor < files.length) {
        while (!failed && ready.length >= MAX_READY) await waitForChange();
        if (failed || compressCursor >= files.length) return;
        const index = compressCursor;
        compressCursor += 1;
        const source = files[index];
        const file = await prepareSelectionPhoto(source);
        files[index] = null;
        if (failed) return;
        ready.push({ index, file });
        compressed += 1;
        report();
        notify();
      }
    } catch (error) {
      failed = true;
      failure = failure || error;
      notify();
      throw error;
    } finally {
      compressorsDone += 1;
      notify();
    }
  }

  async function uploadWorker(compressCount) {
    try {
      while (!failed && finished < files.length) {
        const item = ready.shift();
        if (!item) {
          if (compressorsDone >= compressCount) return;
          await waitForChange();
          continue;
        }
        notify();
        try {
          uploaded[item.index] = await uploadOne(item.file, item.index);
        } catch (error) {
          throw withPhotoName(item.file, error, "Photo upload failed.");
        }
        finished += 1;
        report();
      }
    } catch (error) {
      failed = true;
      failure = failure || error;
      notify();
      throw error;
    }
  }

  report(true);
  const compressCount = Math.min(COMPRESS_CONCURRENCY, files.length);
  const uploadCount = Math.min(UPLOAD_CONCURRENCY, files.length);
  await Promise.all([
    ...Array.from({ length: compressCount }, () => compressWorker()),
    ...Array.from({ length: uploadCount }, () => uploadWorker(compressCount)),
  ]);

  report(true);
  if (failed || uploaded.some((item) => !item)) {
    throw failure || new Error("Photo upload failed.");
  }
  return uploaded;
}
