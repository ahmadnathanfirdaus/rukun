import { readOrientation, type ImageType } from "./image-info.ts";

/**
 * Removes what a picture says about its maker: GPS position, camera, time, and comments.
 * The pixels are copied untouched. Color profiles and the rotation set by phones stay, because they change how it looks.
 */
export const stripMetadata = (bytes: Uint8Array, type: ImageType): Uint8Array => {
  if (type === "jpeg") return stripJpeg(bytes);
  if (type === "png") return stripPng(bytes);
  if (type === "webp") return stripWebp(bytes);
  return bytes; // GIF has no place for camera data
};

const text = (bytes: Uint8Array, offset: number, length: number): string => String.fromCharCode(...bytes.subarray(offset, offset + length));
const viewOf = (bytes: Uint8Array) => new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

/** The smallest EXIF block that still carries the rotation. */
const orientationSegment = (orientation: number): Uint8Array => new Uint8Array([
  0xff, 0xe1, 0, 34, 0x45, 0x78, 0x69, 0x66, 0, 0, 0x4d, 0x4d, 0, 42, 0, 0, 0, 8, 0, 1,
  0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, orientation, 0, 0, 0, 0, 0, 0,
]);

const stripJpeg = (bytes: Uint8Array): Uint8Array => {
  const view = viewOf(bytes);
  const parts: Uint8Array[] = [bytes.subarray(0, 2)];
  let offset = 2;
  while (offset + 4 <= bytes.length) {
    const marker = bytes[offset + 1];
    if (bytes[offset] !== 0xff || marker === 0xd9) break;
    if (marker === 0xff) {
      offset++;
      continue;
    }
    const end = Math.min(offset + 2 + view.getUint16(offset + 2), bytes.length);
    const segment = bytes.subarray(offset, end);
    if (marker === 0xe1) {
      const orientation = readOrientation(view, offset + 4);
      if (orientation > 1) parts.push(orientationSegment(orientation));
    } else if (marker < 0xe1 || marker === 0xee || (marker === 0xe2 && text(bytes, offset + 4, 11) === "ICC_PROFILE")) {
      parts.push(segment); // tables, frames, scans, JFIF, Adobe color info, and the color profile
    }
    offset = end;
    if (marker !== 0xda) continue;
    // Compressed pixels follow a scan header and run until the next real marker.
    const start = offset;
    while (offset < bytes.length && !(bytes[offset] === 0xff && bytes[offset + 1] !== 0 && !(bytes[offset + 1] >= 0xd0 && bytes[offset + 1] <= 0xd7))) offset++;
    parts.push(bytes.subarray(start, offset));
  }
  // Phones append a second picture or a short video after the end marker, with metadata of its own.
  parts.push(new Uint8Array([0xff, 0xd9]));
  return Buffer.concat(parts);
};

const PNG_METADATA = new Set(["eXIf", "tEXt", "zTXt", "iTXt", "tIME"]);

const stripPng = (bytes: Uint8Array): Uint8Array => {
  const view = viewOf(bytes);
  const parts: Uint8Array[] = [bytes.subarray(0, 8)];
  for (let offset = 8; offset + 8 <= bytes.length; ) {
    const name = text(bytes, offset + 4, 4);
    const end = offset + 12 + view.getUint32(offset);
    if (!PNG_METADATA.has(name)) parts.push(bytes.subarray(offset, end));
    if (name === "IEND") break;
    offset = end;
  }
  return Buffer.concat(parts);
};

/** Bits in the extended header that announce EXIF and XMP chunks. */
const WEBP_METADATA_FLAGS = 0x08 | 0x04;

const stripWebp = (bytes: Uint8Array): Uint8Array => {
  const view = viewOf(bytes);
  const parts: Uint8Array[] = [bytes.slice(0, 12)];
  for (let offset = 12; offset + 8 <= bytes.length; ) {
    const name = text(bytes, offset, 4);
    const size = view.getUint32(offset + 4, true);
    const chunk = bytes.slice(offset, offset + 8 + size + (size % 2));
    if (name === "VP8X") chunk[8] &= ~WEBP_METADATA_FLAGS;
    if (name !== "EXIF" && name !== "XMP ") parts.push(chunk);
    offset += 8 + size + (size % 2);
  }
  const result = Buffer.concat(parts);
  result.writeUInt32LE(result.length - 8, 4);
  return result;
};
