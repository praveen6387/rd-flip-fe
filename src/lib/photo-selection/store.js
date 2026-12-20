import { authenticatedFetch, getAccessToken } from "@/lib/api/client/auth";

function readableRequestError(error, fallback) {
  if (error?.name === "AbortError" || error?.name === "TimeoutError") return error;
  if (error?.name === "TypeError" || error?.message === "Failed to fetch") {
    return new Error("Could not reach the server. Check the connection and try again.");
  }
  return error instanceof Error ? error : new Error(fallback);
}

async function request(path, options = {}, publicRequest = false) {
  let response;
  try {
    response = await (publicRequest ? fetch : authenticatedFetch)(path, options);
  } catch (error) {
    throw readableRequestError(error, "Could not reach the server. Check the connection and try again.");
  }
  const result = await response.json().catch(() => null);
  if (!response.ok || result?.status === "fail") {
    const message = result?.message || result?.details || (
      response.status === 401
        ? "Please sign in again."
        : response.status >= 500
          ? "The server could not complete this request."
          : "Could not complete this request."
    );
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }
  return result.data;
}
const root = "/api/photo-selection/";
const json = (body) => ({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
export async function getAlbum(id) { return (await request(`${root}${id}/`)).album; }
export async function getAlbumSummary(id) { return (await request(`${root}${id}/?view=summary`)).album; }
export async function publishAlbum(id) { return (await request(`${root}${id}/`, json({ action: "publish" }))).album; }
export async function createDraft(values) { return (await request(root, json({ ...values, photos: [] }))).album; }
export async function saveDraft(id, values) { return (await request(`${root}${id}/`, json({ action: "save", ...values }))).album; }
const UPLOAD_CONCURRENCY = 6;

async function runPool(items, worker) {
  const results = new Array(items.length);
  let cursor = 0;
  let failed = false;

  async function run() {
    while (!failed && cursor < items.length) {
      const index = cursor;
      cursor += 1;
      try {
        results[index] = await worker(items[index], index);
      } catch (error) {
        failed = true;
        throw error;
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(UPLOAD_CONCURRENCY, items.length) }, () => run()));
  return results;
}

function fetchWithTimeout(url, options, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(url, { ...options, signal: controller.signal }).finally(() => clearTimeout(timer));
}

function selectionContentType(file) {
  const type = String(file?.type || "").toLowerCase();
  if (type === "image/jpg" || type === "image/jpeg") return "image/jpeg";
  if (type === "image/png" || type === "image/webp") return type;
  if (/\.png$/i.test(file?.name || "")) return "image/png";
  if (/\.webp$/i.test(file?.name || "")) return "image/webp";
  return "image/jpeg";
}

const signWaiters = new Map();
let signTimer = 0;

function signSelectionFile(id, file) {
  const originalRelativePath = file.selectionRelativePath || file.name;
  return new Promise((resolve, reject) => {
    const queue = signWaiters.get(id) || [];
    queue.push({
      resolve,
      reject,
      item: {
        name: file.name,
        originalRelativePath,
        contentType: selectionContentType(file),
        size: file.size,
      },
    });
    signWaiters.set(id, queue);
    if (queue.length >= 15) flushSigns(id);
    else if (!signTimer) signTimer = setTimeout(() => {
      signTimer = 0;
      [...signWaiters.keys()].forEach(flushSigns);
    }, 20);
  });
}

async function flushSigns(id) {
  const queue = signWaiters.get(id) || [];
  if (!queue.length) return;
  signWaiters.set(id, []);
  const batch = queue.splice(0, 20);
  if (queue.length) signWaiters.set(id, queue);
  try {
    const signed = await request(`/selection-upload/${id}/sign`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ files: batch.map((entry) => entry.item) }),
      signal: AbortSignal.timeout(30000),
    });
    const files = signed.files || [];
    batch.forEach((entry, index) => {
      if (files[index]?.uploadUrl) entry.resolve(files[index]);
      else entry.reject(new Error("Could not prepare the photo upload."));
    });
  } catch (error) {
    batch.forEach((entry) => entry.reject(error));
  }
  if ((signWaiters.get(id) || []).length) flushSigns(id);
}

async function uploadSelectionFile(id, file) {
  const originalRelativePath = file.selectionRelativePath || file.name;
  const contentType = selectionContentType(file);
  let lastError = null;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const signed = await signSelectionFile(id, file);
      const put = await fetchWithTimeout(signed.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": signed.contentType || contentType },
        body: file,
      }, 90000);
      if (!put.ok) throw new Error(`Direct upload failed (${put.status}).`);
      return {
        name: signed.name,
        originalRelativePath: signed.originalRelativePath,
        uploadProof: signed.uploadProof,
        uploadExpires: signed.uploadExpires,
        objectKey: signed.objectKey,
        imageUrl: signed.imageUrl,
      };
    } catch (error) {
      lastError = error?.name === "AbortError" || error?.name === "TimeoutError"
        ? new Error("Photo upload timed out.")
        : readableRequestError(error, "Photo upload failed.");
    }
  }
  const body = new FormData();
  body.append("photo", file, file.name);
  body.append("originalRelativePath", originalRelativePath);
  try {
    return await request(`/selection-upload/${id}`, { method: "POST", body, signal: AbortSignal.timeout(90000) });
  } catch (fallbackError) {
    throw readableRequestError(fallbackError?.message ? fallbackError : lastError, "Photo upload failed.");
  }
}

export async function uploadSelectionPhoto(id, file) {
  return uploadSelectionFile(id, file);
}

export async function saveSelectionPhotos(id, photos, publish = false) {
  let lastError = null;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    try {
      const saved = await request(`${root}${id}/`, { ...json({ photos, publish }), signal: AbortSignal.timeout(45000) });
      if (Array.isArray(saved.savedKeys)) {
        const savedKeys = new Set(saved.savedKeys);
        if (photos.some((photo) => photo.objectKey && !savedKeys.has(photo.objectKey))) {
          throw new Error("Some photos were not saved. Try again.");
        }
      }
      return saved;
    } catch (error) {
      lastError = error?.name === "AbortError" || error?.name === "TimeoutError"
        ? new Error("Saving photos timed out.")
        : error;
      if (error?.status && error.status < 500) throw lastError;
    }
  }
  throw lastError || new Error("Could not save photos.");
}

export async function removeSelectionUploads(id, keys) {
  const unique = [...new Set(keys.filter(Boolean))];
  for (let index = 0; index < unique.length; index += 50) {
    await request(`/selection-upload/${id}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ keys: unique.slice(index, index + 50) }),
    }).catch(() => {});
  }
}

export async function createAlbum({ files, onProgress, ...values }) {
  if (!files?.length) throw new Error("Upload at least one photo.");
  await request("/selection-storage", { cache: "no-store" });
  const albumId = crypto.randomUUID();
  const uploaded = [];
  let done = 0;
  onProgress?.({ phase: "upload", current: 0, total: files.length });
  try {
    await runPool(files, async (file) => {
      const saved = await uploadSelectionFile(albumId, file);
      saved.category = file.selectionCategory || "";
      uploaded.push(saved);
      done += 1;
      onProgress?.({ phase: "upload", current: done, total: files.length });
    });
    onProgress?.({ phase: "save", current: files.length, total: files.length });
    return (await request(root, json({ ...values, id: albumId, photos: uploaded }))).album;
  } catch (error) {
    const keys = uploaded.map((item) => item.objectKey).filter(Boolean);
    if (keys.length) {
      await request(`/selection-upload/${albumId}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ keys }),
      }).catch(() => {});
    }
    throw error;
  }
}
export async function addPhotos(id, files, onProgress, publish = false) {
  const uploaded = [];
  let done = 0;
  onProgress?.({ phase: "upload", current: 0, total: files.length });
  try {
    await runPool(files, async (file) => {
      const saved = await uploadSelectionFile(id, file);
      saved.category = file.selectionCategory || "";
      uploaded.push(saved);
      done += 1;
      onProgress?.({ phase: "upload", current: done, total: files.length });
    });
    onProgress?.({ phase: "save", current: files.length, total: files.length });
    await request(`${root}${id}/`, json({ photos: uploaded, publish }));
  } catch (error) {
    const keys = uploaded.map((item) => item.objectKey).filter(Boolean);
    if (keys.length) {
      await request(`/selection-upload/${id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ keys }),
      }).catch(() => {});
    }
    throw error;
  }
}
export async function rotatePhoto(albumId, id) { return (await request(`${root}${albumId}/photos/${id}/`, json({ action: "rotate" }))).photo; }
export async function removePhoto(albumId, id) { await request(`${root}${albumId}/photos/${id}/`, { method: "DELETE" }); }
export async function deleteSelectionCategory(albumId, category) {
  return (await request(`${root}${albumId}/categories/`, {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ category: category || "" }),
  })).album;
}
export async function deleteAlbum(id) { await request(`${root}${id}/`, { method: "DELETE" }); }
function withSelectionAccess(options, access = {}) {
  const headers = { ...(options.headers || {}) };
  if (access.code) headers["X-Selection-Code"] = access.code;
  if (access.studio) {
    const token = getAccessToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  return { ...options, headers };
}
export async function getPublicAlbum(token, access = {}) {
  return (await request(`${root}public/${token}/`, withSelectionAccess({ cache: "no-store" }, access), true)).album;
}
export async function getPublicSelectionPreview(token) {
  return request(`${root}public/${token}/preview/`, { cache: "no-store" }, true);
}
export async function togglePublicPhoto(token, photoId, selected, access = {}) {
  return request(`${root}public/${token}/photos/${photoId}/`, withSelectionAccess(json({ selected }), access), true);
}
export async function updatePublicPhoto(token, photoId, details, access = {}) {
  return request(`${root}public/${token}/photos/${photoId}/`, withSelectionAccess(json(details), access), true);
}
export async function confirmPublicSelection(token, details, access = {}) {
  return (await request(`${root}public/${token}/confirm/`, withSelectionAccess(json(details), access), true)).album;
}
export async function syncPublicSelection(token, access = {}) {
  return request(`${root}public/${token}/sync/`, withSelectionAccess({ cache: "no-store" }, access), true);
}
export async function requestSelectionReopen(token, access = {}) {
  return (await request(`${root}public/${token}/reopen-request/`, withSelectionAccess(json({}), access), true)).album;
}
export async function extendSelectionDeadline(id, selectionDeadline) {
  return (await request(`${root}${id}/`, json({ action: "extendDeadline", selectionDeadline }))).album;
}
export async function reopenAlbum(id) {
  return (await request(`${root}${id}/`, json({ action: "reopen" }))).album;
}
