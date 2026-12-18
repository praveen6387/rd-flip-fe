import { authenticatedFetch, getAccessToken } from "@/lib/api/client/auth";

async function request(path, options = {}, publicRequest = false) {
  const response = await (publicRequest ? fetch : authenticatedFetch)(path, options);
  const result = await response.json().catch(() => null);
  if (!response.ok || result?.status === "fail") {
    const error = new Error(result?.message || "Could not load photo selection.");
    error.status = response.status;
    throw error;
  }
  return result.data;
}
const root = "/api/photo-selection/";
const json = (body) => ({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
export async function getAlbum(id) { return (await request(`${root}${id}/`)).album; }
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

async function uploadSelectionFile(id, file) {
  const originalRelativePath = file.selectionRelativePath || file.name;
  let lastError = null;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const signed = await request(`/selection-upload/${id}/sign`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: file.name,
          originalRelativePath,
          contentType: file.type,
          size: file.size,
        }),
        signal: AbortSignal.timeout(30000),
      });
      const put = await fetchWithTimeout(signed.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": signed.contentType || file.type },
        body: file,
      }, 90000);
      if (!put.ok) throw new Error("Direct upload failed");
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
        : error;
    }
  }
  const body = new FormData();
  body.append("photo", file, file.name);
  body.append("originalRelativePath", originalRelativePath);
  try {
    return await request(`/selection-upload/${id}`, { method: "POST", body, signal: AbortSignal.timeout(90000) });
  } catch {
    throw lastError || new Error("Photo upload failed.");
  }
}

export async function uploadSelectionPhoto(id, file) {
  return uploadSelectionFile(id, file);
}

export async function saveSelectionPhotos(id, photos, publish = false) {
  await request(`${root}${id}/`, json({ photos, publish }));
}

export async function removeSelectionUploads(id, keys) {
  if (!keys.length) return;
  await request(`/selection-upload/${id}`, {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ keys }),
  }).catch(() => {});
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
