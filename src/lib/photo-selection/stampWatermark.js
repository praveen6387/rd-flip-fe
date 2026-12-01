function measure(ctx, canvas, logo, text) {
  const short = Math.min(canvas.width, canvas.height);
  const logoH = logo ? Math.round(short * 0.08) : 0;
  const logoW = logo ? Math.round(logoH * (logo.width / Math.max(1, logo.height))) : 0;
  const fontSize = Math.max(18, Math.round(short * 0.035));
  ctx.font = `700 ${fontSize}px Georgia, "Times New Roman", serif`;
  const textW = text ? ctx.measureText(text).width : 0;
  const gap = logo && text ? Math.round(fontSize * 0.35) : 0;
  return { logoH, logoW, fontSize, gap, width: Math.max(logoW, textW), height: logoH + gap + (text ? fontSize : 0) };
}

function drawMark(ctx, logo, text, size, x, y) {
  ctx.save();
  ctx.font = `700 ${size.fontSize}px Georgia, "Times New Roman", serif`;
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.shadowColor = "rgba(0,0,0,0.65)";
  ctx.shadowBlur = Math.max(6, size.fontSize * 0.18);
  const center = x + size.width / 2;
  let top = y;
  if (logo) {
    ctx.drawImage(logo, center - size.logoW / 2, top, size.logoW, size.logoH);
    top += size.logoH + size.gap;
  }
  if (text) ctx.fillText(text, center, top);
  ctx.restore();
}

function paint(ctx, canvas, logo, text, position) {
  const size = measure(ctx, canvas, logo, text);
  const margin = Math.round(Math.min(canvas.width, canvas.height) * 0.03);
  if (position === "diagonal") {
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((-25 * Math.PI) / 180);
    const span = Math.hypot(canvas.width, canvas.height);
    const stepX = Math.max(size.width * 1.8, 1);
    const stepY = Math.max(size.height * 2.6, 1);
    for (let y = -span; y < span; y += stepY) {
      for (let x = -span; x < span; x += stepX) drawMark(ctx, logo, text, size, x, y);
    }
    ctx.restore();
    return;
  }
  let x = margin;
  let y = margin;
  if (position === "bottom-right" || position === "top-right" || position === "center") x = position === "center" ? (canvas.width - size.width) / 2 : canvas.width - margin - size.width;
  if (position === "bottom-right" || position === "bottom-left" || position === "center") y = position === "center" ? (canvas.height - size.height) / 2 : canvas.height - margin - size.height;
  if (position === "top-left" || position === "top-right") y = margin;
  if (position === "bottom-left" || position === "top-left") x = margin;
  drawMark(ctx, logo, text, size, x, y);
}

async function loadLogo(watermark) {
  if (!watermark.logoUrl) return null;
  const response = await fetch("/studio-logo", { credentials: "same-origin" });
  if (!response.ok) throw new Error("Could not read the studio logo for the watermark.");
  return createImageBitmap(await response.blob());
}

export function watermarkVisible(watermark) {
  return Boolean(watermark?.enabled && (watermark.text || watermark.logoUrl));
}

export async function openWatermarkLogo(watermark) {
  if (!watermark?.logoUrl) return null;
  return loadLogo(watermark);
}

async function readMedia(url, failure) {
  const response = await fetch(`/selection-media?url=${encodeURIComponent(url)}`);
  if (!response.ok) throw new Error(failure);
  return response.blob();
}

async function orientFile(file, rotation) {
  const turn = ((Number(rotation) || 0) % 360 + 360) % 360;
  if (!turn) return file;
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    const swap = turn === 90 || turn === 270;
    canvas.width = swap ? bitmap.height : bitmap.width;
    canvas.height = swap ? bitmap.width : bitmap.height;
    const ctx = canvas.getContext("2d");
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((turn * Math.PI) / 180);
    ctx.drawImage(bitmap, -bitmap.width / 2, -bitmap.height / 2);
    const type = file.type === "image/png" || file.type === "image/webp" ? file.type : "image/jpeg";
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, type, 0.92));
    if (!blob) throw new Error("Could not prepare this photo.");
    return new File([blob], file.name, { type: blob.type, lastModified: Date.now() });
  } finally {
    bitmap.close();
  }
}

function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

export async function downloadViewedPhoto({ url, name, watermark, rotation = 0 }) {
  const blob = await readMedia(url, "Could not read this photo.");
  const filename = name || "photo.jpg";
  const file = new File([blob], filename, { type: blob.type || "image/jpeg" });
  const oriented = await orientFile(file, rotation);
  if (!watermarkVisible(watermark)) {
    saveBlob(oriented, filename);
    return;
  }
  let logo = null;
  try {
    if (watermark.logoUrl) {
      logo = await createImageBitmap(await readMedia(watermark.logoUrl, "Could not read the studio logo for the watermark."));
    }
    const stamped = await stampWatermark(oriented, watermark, logo);
    saveBlob(stamped, filename);
  } finally {
    logo?.close();
  }
}

export async function stampWatermark(file, watermark, logo = null) {
  if (!watermarkVisible(watermark)) return file;
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(bitmap, 0, 0);
    ctx.save();
    ctx.globalAlpha = Number(watermark.opacity) || 0.45;
    paint(ctx, canvas, logo, watermark.text || "", watermark.position || "bottom-right");
    ctx.restore();
    const type = file.type === "image/png" || file.type === "image/webp" ? file.type : "image/jpeg";
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, type, 0.92));
    if (!blob) throw new Error("Could not save the watermark onto this photo.");
    const stamped = new File([blob], file.name, { type: blob.type, lastModified: Date.now() });
    stamped.zipPath = file.zipPath;
    return stamped;
  } finally {
    bitmap.close();
  }
}
