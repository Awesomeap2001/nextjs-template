/** Pixel rect react-easy-crop reports via `onCropComplete`. */
export interface CropArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Could not load image"));
    image.src = src;
  });
}

/** Bounding-box size of a rectangle rotated by `rotation` degrees. */
function rotatedSize(width: number, height: number, rotation: number) {
  const rad = (rotation * Math.PI) / 180;
  return {
    width: Math.abs(Math.cos(rad) * width) + Math.abs(Math.sin(rad) * height),
    height: Math.abs(Math.sin(rad) * width) + Math.abs(Math.cos(rad) * height),
  };
}

/**
 * Cut `area` (reported by react-easy-crop against the rotated image) out of
 * the image at `src` and return it as a File ready for upload. Encodes to
 * JPEG — universally supported by `canvas.toBlob` — since the server
 * re-encodes to WebP anyway.
 */
export async function cropImageToFile(
  src: string,
  area: CropArea,
  rotation = 0,
  fileName = "image.jpg",
): Promise<File> {
  const image = await loadImage(src);

  // Draw the full image rotated onto a bounding-box canvas, so `area` (which
  // react-easy-crop computes in rotated-image space) maps 1:1.
  const bounds = rotatedSize(image.width, image.height, rotation);
  const rotatedCanvas = document.createElement("canvas");
  rotatedCanvas.width = Math.round(bounds.width);
  rotatedCanvas.height = Math.round(bounds.height);
  const rotatedCtx = rotatedCanvas.getContext("2d");
  if (!rotatedCtx) throw new Error("Could not crop image");
  rotatedCtx.translate(rotatedCanvas.width / 2, rotatedCanvas.height / 2);
  rotatedCtx.rotate((rotation * Math.PI) / 180);
  rotatedCtx.translate(-image.width / 2, -image.height / 2);
  rotatedCtx.drawImage(image, 0, 0);

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(area.width);
  canvas.height = Math.round(area.height);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not crop image");
  ctx.drawImage(
    rotatedCanvas,
    area.x,
    area.y,
    area.width,
    area.height,
    0,
    0,
    canvas.width,
    canvas.height,
  );

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", 0.92),
  );
  if (!blob) throw new Error("Could not crop image");
  return new File([blob], fileName, { type: blob.type });
}
