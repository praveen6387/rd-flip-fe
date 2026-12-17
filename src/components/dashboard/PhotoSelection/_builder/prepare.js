import { sourceRelativePath } from "@/lib/photo-selection/folder";

const COMPRESS_CONCURRENCY = 3;
const UPLOAD_CONCURRENCY = 6;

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
        workers = null;
      };
      return worker;
    });
  }
  return workers;
}

async function optimizeOnMainThread(file) {
  const { optimizeSelectionImage } = await import("./selectionOptimize");
  return optimizeSelectionImage(file);
}

function optimizeInWorker(file) {
  const pool = getWorkers();
  if (!pool) return optimizeOnMainThread(file);
  const id = ++nextJob;
  const worker = pool[workerCursor % pool.length];
  workerCursor += 1;
  return new Promise((resolve, reject) => {
    jobs.set(id, { resolve, reject });
    worker.postMessage({ id, file });
  }).catch(() => optimizeOnMainThread(file));
}

export async function prepareSelectionPhoto(file) {
  const optimized = await optimizeInWorker(file);
  const prepared = new File([optimized.blob], file.name, {
    type: optimized.blob.type || file.type,
    lastModified: file.lastModified,
  });
  prepared.selectionRelativePath =
    file.selectionRelativePath || sourceRelativePath(file);
  prepared.selectionCategory = file.selectionCategory || "";
  return prepared;
}

export async function prepareAndUploadSelection(files, uploadOne, onProgress) {
  const uploaded = new Array(files.length);
  const ready = [];
  let compressCursor = 0;
  let compressed = 0;
  let finished = 0;
  let compressorsDone = 0;
  let failed = false;
  const waiters = [];

  function notify() {
    waiters.splice(0).forEach((resolve) => resolve());
  }

  function wait(compressCount) {
    if (ready.length || failed || compressorsDone >= compressCount) {
      return Promise.resolve();
    }
    return new Promise((resolve) => waiters.push(resolve));
  }

  function report() {
    onProgress?.({
      phase: finished === files.length ? "save" : "upload",
      current: finished,
      total: files.length,
      prepared: compressed,
    });
  }

  async function compressWorker() {
    while (!failed && compressCursor < files.length) {
      const index = compressCursor;
      compressCursor += 1;
      try {
        const file = await prepareSelectionPhoto(files[index]);
        if (failed) return;
        ready.push({ index, file });
        compressed += 1;
        report();
        notify();
      } catch (error) {
        failed = true;
        notify();
        throw error;
      }
    }
    compressorsDone += 1;
    notify();
  }

  async function uploadWorker(compressCount) {
    while (!failed && finished < files.length) {
      const item = ready.shift();
      if (!item) {
        if (compressorsDone >= compressCount && !ready.length) return;
        await wait(compressCount);
        continue;
      }
      try {
        uploaded[item.index] = await uploadOne(item.file, item.index);
        finished += 1;
        report();
      } catch (error) {
        failed = true;
        notify();
        throw error;
      }
    }
  }

  report();
  const compressCount = Math.min(COMPRESS_CONCURRENCY, files.length);
  const uploadCount = Math.min(UPLOAD_CONCURRENCY, files.length);
  await Promise.all([
    ...Array.from({ length: compressCount }, () => compressWorker()),
    ...Array.from({ length: uploadCount }, () => uploadWorker(compressCount)),
  ]);

  if (uploaded.some((item) => !item)) {
    throw new Error("Photo upload failed.");
  }
  return uploaded;
}
