/**
 * Image compression utility — resizes and compresses images client-side
 * before sending to the edge function. This prevents payload-too-large
 * errors and dramatically speeds up upload times.
 */

const MAX_DIMENSION = 1600;
const JPEG_QUALITY = 0.85;
const MAX_FILE_SIZE_MB = 15;

export class ImageTooLargeError extends Error {
  constructor(sizeMB: number) {
    super(
      `Image is too large (${sizeMB.toFixed(1)}MB). Please use a photo under ${MAX_FILE_SIZE_MB}MB.`
    );
    this.name = "ImageTooLargeError";
  }
}

/**
 * Load an image from an object URL or data URL into an HTMLImageElement
 */
function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Failed to load image for compression"));
    img.src = src;
  });
}

/**
 * Resize and compress an HTMLImageElement onto an offscreen canvas.
 * Returns the raw base64 string without data URI prefix.
 */
function compressImageElement(img: HTMLImageElement): string {
  let { width, height } = img;
  if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
    const scale = MAX_DIMENSION / Math.max(width, height);
    width = Math.round(width * scale);
    height = Math.round(height * scale);
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas context unavailable");
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, width, height);
  const dataUrl = canvas.toDataURL("image/jpeg", JPEG_QUALITY);
  return dataUrl.split(",")[1] || "";
}

/**
 * Compress an image file to a reasonable size for API transmission.
 * Returns a base64 string (without the data URI prefix).
 */
export async function compressImage(file: File): Promise<string> {
  // Reject absurdly large files before processing
  const sizeMB = file.size / (1024 * 1024);
  if (sizeMB > MAX_FILE_SIZE_MB) {
    throw new ImageTooLargeError(sizeMB);
  }

  // Try createImageBitmap first for speed & auto EXIF orientation
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      let { width, height } = bitmap;
      if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
        const scale = MAX_DIMENSION / Math.max(width, height);
        width = Math.round(width * scale);
        height = Math.round(height * scale);
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(bitmap, 0, 0, width, height);
        bitmap.close();
        const dataUrl = canvas.toDataURL("image/jpeg", JPEG_QUALITY);
        return dataUrl.split(",")[1];
      }
      bitmap.close();
    } catch {
      // Fall through to FileReader fallback
    }
  }

  // Fallback: FileReader + HTMLImageElement (never uses fetch())
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const dataUrl = reader.result as string;
        const img = await loadImage(dataUrl);
        const base64 = compressImageElement(img);
        resolve(base64);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(new Error("Failed to read image file"));
    reader.readAsDataURL(file);
  });
}

/**
 * Compress a data URL (e.g. from camera capture) to a smaller base64 string.
 * Completely local — does NOT use fetch() to avoid browser "Failed to fetch" errors.
 */
export async function compressDataUrl(dataUrl: string): Promise<string> {
  if (!dataUrl || !dataUrl.includes(",")) {
    return dataUrl ? dataUrl.replace(/^data:image\/[a-zA-Z]+;base64,/, "") : "";
  }

  try {
    const img = await loadImage(dataUrl);
    return compressImageElement(img);
  } catch (err) {
    // Fallback: extract base64 directly from data URL without compression
    console.warn("Direct image compression failed, using original base64:", err);
    const commaIndex = dataUrl.indexOf(",");
    return commaIndex >= 0 ? dataUrl.slice(commaIndex + 1) : dataUrl;
  }
}
