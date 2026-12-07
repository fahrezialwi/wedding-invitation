// Bantuan menggambar untuk Photobooth (canvas).

export function loadImg(src) {
  return new Promise((resolve, reject) => {
    const im = new Image();
    im.onload = () => resolve(im);
    im.onerror = () => reject(new Error("Gambar belum dapat dibuka."));
    im.src = src;
  });
}

export function cssImage(name) {
  const text = getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();
  return text.replace(/^url\(["']?/, "").replace(/["']?\)$/, "");
}

export function drawCover(ctx, img, x, y, w, h) {
  const sw = img.videoWidth || img.naturalWidth,
    sh = img.videoHeight || img.naturalHeight;
  const scale = Math.max(w / sw, h / sh);
  const dw = sw * scale,
    dh = sh * scale;
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}
