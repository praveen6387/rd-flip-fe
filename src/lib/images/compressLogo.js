const MAX_BYTES = 100 * 1024;
const START_EDGE = 512;
const MIN_EDGE = 64;

function encode(canvas, type, quality) {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

function paint(bitmap, edge) {
  const scale = Math.min(1, edge / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  context.drawImage(bitmap, 0, 0, width, height);
  return canvas;
}

export async function compressLogo(file) {
  if (file.size <= MAX_BYTES) return file;
  const bitmap = await createImageBitmap(file);
  try {
    let edge = Math.min(START_EDGE, Math.max(bitmap.width, bitmap.height));
    let quality = 0.8;
    let best = null;
    while (edge >= MIN_EDGE) {
      const canvas = paint(bitmap, edge);
      const blob = await encode(canvas, "image/webp", quality);
      if (!blob) break;
      best = blob;
      if (blob.size <= MAX_BYTES) break;
      if (quality > 0.45) quality = Math.round((quality - 0.1) * 100) / 100;
      else {
        edge = Math.round(edge * 0.75);
        quality = 0.8;
      }
    }
    if (!best || best.size > MAX_BYTES) throw new Error("Could not reduce this logo to 100 KB.");
    const name = (file.name || "logo").replace(/\.\w+$/, "") + ".webp";
    return new File([best], name, { type: "image/webp", lastModified: Date.now() });
  } finally {
    bitmap.close();
  }
}
