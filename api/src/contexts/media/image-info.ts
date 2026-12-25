export type ImageType = "jpeg" | "png" | "webp" | "gif";
export interface ImageInfo {
  type: ImageType;
  /** As shown on screen, so after any rotation stored in the file. */
  width: number;
  height: number;
}
type Size = Pick<ImageInfo, "width" | "height">;

const ascii = (view: DataView, offset: number, length: number): string =>
  String.fromCharCode(...new Uint8Array(view.buffer, view.byteOffset + offset, length));

const readPng = (view: DataView): Size | null =>
  ascii(view, 12, 4) === "IHDR" ? { width: view.getUint32(16), height: view.getUint32(20) } : null;

const readGif = (view: DataView): Size => ({ width: view.getUint16(6, true), height: view.getUint16(8, true) });

/** WebP has three layouts: lossy, lossless, and extended (animation, transparency, metadata). */
const readWebp = (view: DataView): Size | null => {
  const uint24 = (offset: number) => view.getUint16(offset, true) | (view.getUint8(offset + 2) << 16);
  switch (ascii(view, 12, 4)) {
    case "VP8 ":
      if (view.getUint8(23) !== 0x9d || view.getUint8(24) !== 0x01 || view.getUint8(25) !== 0x2a) return null;
      return { width: view.getUint16(26, true) & 0x3fff, height: view.getUint16(28, true) & 0x3fff };
    case "VP8L": {
      if (view.getUint8(20) !== 0x2f) return null;
      const bits = view.getUint32(21, true);
      return { width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1 };
    }
    case "VP8X":
      return { width: uint24(24) + 1, height: uint24(27) + 1 };
    default:
      return null;
  }
};

/** EXIF orientation from 1 to 8 for a JPEG metadata segment; 1 when it has none or is broken. */
export const readOrientation = (view: DataView, segment: number): number => {
  try {
    if (ascii(view, segment, 6) !== "Exif\0\0") return 1;
    const tiff = segment + 6;
    const little = view.getUint16(tiff) === 0x4949;
    const directory = tiff + view.getUint32(tiff + 4, little);
    const count = view.getUint16(directory, little);
    for (let i = 0; i < count; i++) {
      const entry = directory + 2 + i * 12;
      if (view.getUint16(entry, little) !== 0x0112) continue;
      const orientation = view.getUint16(entry + 8, little);
      return orientation >= 1 && orientation <= 8 ? orientation : 1;
    }
  } catch {
    // Broken metadata only costs the rotation, not the picture.
  }
  return 1;
};

const readJpeg = (view: DataView): Size | null => {
  let sideways = false;
  for (let offset = 2; ;) {
    if (view.getUint8(offset) !== 0xff) return null;
    const marker = view.getUint8(offset + 1);
    if (marker === 0xff) {
      offset++; // Padding between segments.
      continue;
    }
    const length = view.getUint16(offset + 2);
    if (length < 2) return null;
    // Orientations 5 to 8 lie on their side. Phones store upright photos this way.
    if (marker === 0xe1) sideways ||= readOrientation(view, offset + 4) >= 5;
    // Start of frame; C4, C8 and CC share the range but mean something else.
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      const size = { width: view.getUint16(offset + 7), height: view.getUint16(offset + 5) };
      return sideways ? { width: size.height, height: size.width } : size;
    }
    // Image data starts here, so the frame header is missing.
    if (marker === 0xda || marker === 0xd9) return null;
    offset += 2 + length;
  }
};

const detect = (view: DataView): { type: ImageType; read: (view: DataView) => Size | null } | null => {
  if (view.getUint32(0) === 0x89504e47 && view.getUint32(4) === 0x0d0a1a0a) return { type: "png", read: readPng };
  if (view.getUint16(0) === 0xffd8 && view.getUint8(2) === 0xff) return { type: "jpeg", read: readJpeg };
  if (["GIF87a", "GIF89a"].includes(ascii(view, 0, 6))) return { type: "gif", read: readGif };
  if (ascii(view, 0, 4) === "RIFF" && ascii(view, 8, 4) === "WEBP") return { type: "webp", read: readWebp };
  return null;
};

/** Looks only at the bytes, never at the file name or declared type. null when it is not a usable picture. */
export const readImageInfo = (bytes: Uint8Array): ImageInfo | null => {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  try {
    const format = detect(view);
    const size = format?.read(view);
    return format && size && size.width > 0 && size.height > 0 ? { type: format.type, ...size } : null;
  } catch (error) {
    // Reading past the end means the file is cut off.
    if (error instanceof RangeError) return null;
    throw error;
  }
};
