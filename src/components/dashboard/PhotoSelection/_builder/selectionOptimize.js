const LONG_EDGE = 1920;
const MAX_BYTES = 400 * 1024;
const EDGES = [1920, 1600, 1280, 1024];
const QUALITIES = [0.8, 0.7, 0.6, 0.5];

function toJpeg(canvas, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (result) resolve(result);
        else reject(new Error("Could not compress this image."));
      },
      "image/jpeg",
      quality
    );
  });
}

function paint(bitmap, width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { alpha: false });
  if (!context) throw new Error("Could not optimize this image.");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, width, height);
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "medium";
  context.drawImage(bitmap, 0, 0, width, height);
  return canvas;
}

export async function optimizeSelectionImage(file) {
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
        const blob = await toJpeg(canvas, quality);
        if (blob.size <= MAX_BYTES) return { blob, width, height };
      }
    }
  } finally {
    bitmap.close();
  }

  throw new Error("Could not reduce this photo to 400 KB.");
}
