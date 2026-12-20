const LONG_EDGE = 1920;
const MAX_SOURCE_BYTES = 80 * 1024 * 1024;
const MAX_BYTES = 400 * 1024;
const EDGES = [1920, 1600, 1280, 1024, 800];
const QUALITIES = [0.8, 0.68, 0.55, 0.42, 0.32];

function paint(bitmap, width, height) {
  const canvas = new OffscreenCanvas(width, height);
  const context = canvas.getContext("2d", { alpha: false });
  if (!context) throw new Error("Could not optimize this image.");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, width, height);
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "medium";
  context.drawImage(bitmap, 0, 0, width, height);
  return canvas;
}

async function optimize(file) {
  if (file.size > MAX_SOURCE_BYTES) {
    throw new Error("Each photo must be 80 MB or smaller.");
  }
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("Could not read this photo.");
  }
  const sourceW = bitmap.width;
  const sourceH = bitmap.height;
  const isJpeg =
    file.type === "image/jpeg" ||
    file.type === "image/jpg" ||
    /\.jpe?g$/i.test(file.name || "");

  if (
    isJpeg &&
    file.size <= MAX_BYTES &&
    Math.max(sourceW, sourceH) <= LONG_EDGE
  ) {
    bitmap.close();
    return { blob: file, width: sourceW, height: sourceH };
  }

  let smallest = null;
  try {
    for (const edge of EDGES) {
      const scale = Math.min(1, edge / Math.max(sourceW, sourceH));
      const width = Math.max(1, Math.round(sourceW * scale));
      const height = Math.max(1, Math.round(sourceH * scale));
      const canvas = paint(bitmap, width, height);
      for (const quality of QUALITIES) {
        const blob = await canvas.convertToBlob({
          type: "image/jpeg",
          quality,
        });
        if (!smallest || blob.size < smallest.blob.size) {
          smallest = { blob, width, height };
        }
        if (blob.size <= MAX_BYTES) return { blob, width, height };
      }
    }
  } finally {
    bitmap.close();
  }

  if (smallest) return smallest;
  throw new Error("Could not compress this image.");
}

self.onmessage = async (event) => {
  const { id, file } = event.data || {};
  try {
    const result = await optimize(file);
    self.postMessage({ id, blob: result.blob, width: result.width, height: result.height });
  } catch (error) {
    self.postMessage({ id, error: error?.message || "Could not compress this image." });
  }
};
