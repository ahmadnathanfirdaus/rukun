import type { Content } from "./inspect.ts";
import type { FileSource } from "./file-source.ts";

const ID = {
  header: 0x1a45dfa3, docType: 0x4282, segment: 0x18538067,
  info: 0x1549a966, timestampScale: 0x2ad7b1, duration: 0x4489,
  tracks: 0x1654ae6b, track: 0xae, trackType: 0x83, video: 0xe0, pixelWidth: 0xb0, pixelHeight: 0xba,
  cluster: 0x1f43b675, tags: 0x1254c367, attachments: 0x1941a469,
  filler: 0xec,
};
/** Place, camera, and time are written as tags; attachments can be pictures with their own metadata. */
const DESCRIPTIONS = new Set([ID.tags, ID.attachments, ID.filler]);
const TRACK = { video: 1, audio: 2, metadata: 33 };

/** Walking element by element must end at some point, also for a file made to be slow. */
const MAX_ELEMENTS = 2_000_000;
const MAX_BLANKS = 10_000;
/** Track descriptions are small; this leaves plenty of room for codec settings. */
const MAX_DESCRIPTION_BYTES = 4 * 1024 * 1024;

interface Element {
  id: number;
  start: number;
  body: number;
  /** null when the length was not known while recording. */
  end: number | null;
}

/** Numbers carry their own length: the leading zeros of the first byte tell how many bytes follow. */
const lengthOf = (first: number): number => Math.clz32(first) - 23;

const parseElement = (bytes: Buffer, start: number): Element | null => {
  if (!bytes.length) return null;
  const idBytes = lengthOf(bytes[0]);
  if (idBytes > 4 || bytes.length <= idBytes) return null;
  const sizeBytes = lengthOf(bytes[idBytes]);
  if (sizeBytes > 8 || bytes.length < idBytes + sizeBytes) return null;

  let size = bytes[idBytes] & (0xff >> sizeBytes);
  let isUnknown = size === 0xff >> sizeBytes;
  for (let i = 1; i < sizeBytes; i++) {
    size = size * 256 + bytes[idBytes + i];
    isUnknown &&= bytes[idBytes + i] === 0xff;
  }
  const body = start + idBytes + sizeBytes;
  return { id: bytes.readUIntBE(0, idBytes), start, body, end: isUnknown ? null : body + size };
};

/** Elements inside a small one that was read as a whole. */
const childrenOf = (bytes: Buffer): (Element & { data: Buffer })[] => {
  const elements: (Element & { data: Buffer })[] = [];
  for (let offset = 0; offset < bytes.length; ) {
    const element = parseElement(bytes.subarray(offset, offset + 12), offset);
    if (!element || element.end === null || element.end > bytes.length) break;
    elements.push({ ...element, data: bytes.subarray(element.body, element.end) });
    offset = element.end;
  }
  return elements;
};
const readNumber = (data: Buffer | undefined): number => (data && data.length > 0 && data.length <= 6 ? data.readUIntBE(0, data.length) : 0);
const readFloat = (data: Buffer | undefined): number => (data?.length === 4 ? data.readFloatBE(0) : data?.length === 8 ? data.readDoubleBE(0) : 0);

/** Replaces an element by filler of the same length. */
const blank = async (file: FileSource, { start, end }: { start: number; end: number }): Promise<void> => {
  const length = end - start;
  // Filler needs two bytes at least, and so does every other element.
  const sizeBytes = length >= 9 ? 8 : 1;
  const head = Buffer.alloc(1 + sizeBytes);
  head[0] = ID.filler;
  if (sizeBytes === 1) head[1] = 0x80 | (length - 2);
  else head.writeBigUInt64BE((1n << 56n) | BigInt(length - 9), 1);
  await file.write(start, head);
  await file.erase(start + head.length, length - head.length);
};

/** Checks a WebM or Matroska file and removes its tags and attachments. Everything keeps its position. */
export const inspectMatroska = async (file: FileSource): Promise<Content | null> => {
  const header = parseElement(await file.read(0, 12), 0);
  if (header?.id !== ID.header || header.end === null || header.end > 4096) return null;
  const docType = childrenOf(await file.read(header.body, header.end - header.body)).find((e) => e.id === ID.docType)?.data.toString("latin1").replace(/\0+$/, "");
  const segment = parseElement(await file.read(header.end, 12), header.end);
  if ((docType !== "webm" && docType !== "matroska") || segment?.id !== ID.segment) return null;
  const end = segment.end ?? file.size;
  if (end > file.size) return null; // cut off

  let durationMs: number | undefined;
  let tracks: ReturnType<typeof childrenOf> | null = null;
  let count = 0;
  let blanks = 0;
  for (let offset = segment.body; offset < end; ) {
    const element = parseElement(await file.read(offset, 12), offset);
    if (!element || ++count > MAX_ELEMENTS) return null;
    if (element.end === null) {
      if (element.id !== ID.cluster) return null;
      // Recorders do not know how long a cluster gets. Step inside; its parts are walked like everything else.
      offset = element.body;
      continue;
    }
    if (element.end > end) return null;

    if (element.id === ID.info || element.id === ID.tracks) {
      if (element.end - element.body > MAX_DESCRIPTION_BYTES) return null;
      const children = childrenOf(await file.read(element.body, element.end - element.body));
      if (element.id === ID.tracks) tracks ??= children.filter((e) => e.id === ID.track);
      else {
        const scale = readNumber(children.find((e) => e.id === ID.timestampScale)?.data) || 1_000_000;
        const units = readFloat(children.find((e) => e.id === ID.duration)?.data);
        if (units > 0) durationMs = Math.round((units * scale) / 1_000_000);
      }
    } else if (DESCRIPTIONS.has(element.id)) {
      if (++blanks > MAX_BLANKS) return null;
      await blank(file, { start: element.start, end: element.end });
    }
    offset = element.end;
  }

  const described = (tracks ?? []).map((t) => {
    const children = childrenOf(t.data);
    return { type: readNumber(children.find((e) => e.id === ID.trackType)?.data), video: children.find((e) => e.id === ID.video)?.data };
  });
  const video = described.find((t) => t.type === TRACK.video);
  if (!video && !described.some((t) => t.type === TRACK.audio)) return null;
  if (described.some((t) => t.type === TRACK.metadata)) return null;
  if (!video) return { type: docType === "webm" ? "weba" : "mka", durationMs };

  const picture = video.video ? childrenOf(video.video) : [];
  const [width, height] = [ID.pixelWidth, ID.pixelHeight].map((id) => readNumber(picture.find((e) => e.id === id)?.data));
  return { type: docType === "webm" ? "webm" : "mkv", durationMs, ...(width && height && { width, height }) };
};
