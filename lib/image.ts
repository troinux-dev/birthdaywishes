/**
 * Shrinks a photo in the browser before upload: max 2560px on the long edge, WebP (or JPEG
 * where WebP encoding isn't available). Keeps EXIF rotation. GIFs and SVGs are left alone,
 * and so is anything already small. Throws a friendly error for formats the browser can't read
 * (e.g. HEIC in Chrome).
 */
const MAX_EDGE = 2560;
const SKIP_BELOW_BYTES = 600 * 1024;

export async function prepareImage(file: File): Promise<File> {
  if (/^image\/(gif|svg\+xml)$/.test(file.type)) return file;

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    if (/heic|heif/i.test(file.type) || /\.hei[cf]$/i.test(file.name)) {
      throw new Error("HEIC photos aren’t supported by this browser. Export it as JPEG, or upload from Safari.");
    }
    throw new Error("This image couldn’t be read. Try a JPEG or PNG.");
  }

  const { width, height } = bitmap;
  const scale = Math.min(1, MAX_EDGE / Math.max(width, height));
  const isWebFriendly = /^image\/(jpeg|png|webp)$/.test(file.type);
  if (scale === 1 && file.size < SKIP_BELOW_BYTES && isWebFriendly) {
    bitmap.close();
    return file;
  }

  const w = Math.round(width * scale);
  const h = Math.round(height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();

  const toBlob = (type: string, q: number) =>
    new Promise<Blob | null>((res) => canvas.toBlob(res, type, q));
  let blob = await toBlob("image/webp", 0.85);
  if (!blob || blob.type !== "image/webp") blob = await toBlob("image/jpeg", 0.86);
  if (!blob) return file;

  // Never upload something bigger than the original if it was already web-friendly.
  if (isWebFriendly && blob.size >= file.size && scale === 1) return file;

  const ext = blob.type === "image/webp" ? "webp" : "jpg";
  const name = file.name.replace(/\.[^.]+$/, "") + "." + ext;
  return new File([blob], name, { type: blob.type, lastModified: file.lastModified });
}
