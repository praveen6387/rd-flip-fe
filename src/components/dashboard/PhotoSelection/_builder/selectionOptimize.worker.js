const LONG_EDGE = 1920;
const MAX_BYTES = 400 * 1024;
const EDGES = [1920, 1600, 1280, 1024];
const QUALITIES = [0.8, 0.7, 0.6, 0.5];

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
  const bitmap = await createImageBitmap(file);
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
        if (blob.size <= MAX_BYTES) return { blob, width, height };
      }
    }
  } finally {
    bitmap.close();
  }

  throw new Error("Could not reduce this photo to 400 KB.");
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
