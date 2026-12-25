import type { Content } from "./inspect.ts";
import type { FileSource } from "./file-source.ts";

/** Index of a long film is a few megabytes; anything far beyond that is not worth the memory. */
const MAX_INDEX_BYTES = 32 * 1024 * 1024;
const MAX_ERASED_CHUNKS = 100_000;
const MAX_TOP_LEVEL_BOXES = 200_000;
const MAX_DATA_BOXES = 1000;
const MAX_BLANKS = 10_000;

interface Box {
  type: string;
  start: number;
  /** Where the content begins, after the size and type. */
  body: number;
  end: number;
}

/** Reads the box at `start`. null when it does not fit into `limit`. */
const parseBox = (header: Buffer, start: number, limit: number): Box | null => {
  if (header.length < 8) return null;
  const type = header.toString("latin1", 4, 8);
  let size = header.readUInt32BE(0);
  let headerBytes = 8;
  if (size === 1) {
    if (header.length < 16) return null;
    size = Number(header.readBigUInt64BE(8));
    headerBytes = 16;
  } else if (size === 0) {
    size = limit - start; // Runs to the end.
  }
  return size >= headerBytes && start + size <= limit ? { type, start, body: start + headerBytes, end: start + size } : null;
};

const readTopLevel = async (file: FileSource): Promise<Box[] | null> => {
  const boxes: Box[] = [];
  for (let offset = 0; offset < file.size; ) {
    const box = parseBox(await file.read(offset, 16), offset, file.size);
    if (!box || boxes.length >= MAX_TOP_LEVEL_BOXES) return null;
    boxes.push(box);
    offset = box.end;
  }
  return boxes;
};

/** Boxes inside a part of the index. A broken one ends the list, as players do. */
const childrenOf = (index: Buffer, parent: Pick<Box, "body" | "end">): Box[] => {
  const boxes: Box[] = [];
  for (let offset = parent.body; offset + 8 <= parent.end; ) {
    const box = parseBox(index.subarray(offset, offset + 16), offset, parent.end);
    if (!box) break;
    boxes.push(box);
    offset = box.end;
  }
  return boxes;
};
const find = (index: Buffer, parent: Box | undefined, ...path: string[]): Box | undefined =>
  path.reduce<Box | undefined>((box, type) => box && childrenOf(index, box).find((b) => b.type === type), parent);

/** Turns a box into free space of the same size, so nothing else moves. */
const blank = (index: Buffer, box: Box): void => {
  index.write("free", box.start + 4, "latin1");
  index.fill(0, box.body, box.end);
};

/** Names, places, cameras, covers, and maker's notes live here. Playing needs none of them. */
const DESCRIPTIONS = new Set(["udta", "meta", "uuid", "free", "skip"]);
/** Other tracks carry data recorded along with the picture, such as the GPS track of action cameras. */
const PLAYABLE = new Set(["vide", "soun", "sbtl", "subt", "text", "clcp", "auxv", "tmcd"]);

interface Track {
  box: Box;
  handler: string;
}

/** Where the samples of a track lie in the file. null when its tables make no sense. */
const locateSamples = (index: Buffer, track: Box): { offset: number; length: number }[] | null => {
  const table = find(index, track, "mdia", "minf", "stbl");
  if (!table) return [];
  const boxes = childrenOf(index, table);
  const get = (type: string) => boxes.find((b) => b.type === type);
  const [sizes, groups, wide] = [get("stsz"), get("stsc"), get("co64")];
  const chunks = wide ?? get("stco");
  if (!sizes || !groups || !chunks) return null;

  const fixedSize = index.readUInt32BE(sizes.body + 4);
  const sampleCount = index.readUInt32BE(sizes.body + 8);
  const chunkCount = index.readUInt32BE(chunks.body + 4);
  const groupCount = index.readUInt32BE(groups.body + 4);
  if (chunkCount > MAX_ERASED_CHUNKS) return null;

  const ranges: { offset: number; length: number }[] = [];
  let sample = 0;
  let group = 0;
  for (let chunk = 0; chunk < chunkCount && sample < sampleCount; chunk++) {
    while (group + 1 < groupCount && index.readUInt32BE(groups.body + 8 + (group + 1) * 12) <= chunk + 1) group++;
    const perChunk = Math.min(groupCount ? index.readUInt32BE(groups.body + 8 + group * 12 + 4) : 0, sampleCount - sample);
    let length = fixedSize * perChunk;
    if (!fixedSize) for (let i = 0; i < perChunk; i++) length += index.readUInt32BE(sizes.body + 12 + (sample + i) * 4);
    sample += perChunk;
    const offset = wide ? Number(index.readBigUInt64BE(chunks.body + 8 + chunk * 8)) : index.readUInt32BE(chunks.body + 8 + chunk * 4);
    if (length) ranges.push({ offset, length });
  }
  return ranges;
};

/** Sets the moment of recording to "unknown". The two times follow the version and flags in all three headers. */
const eraseTimes = (index: Buffer, box: Box | undefined): void => {
  if (box) index.fill(0, box.body + 4, Math.min(box.body + (index[box.body] === 1 ? 20 : 12), box.end));
};

const readDuration = (index: Buffer, header: Box): number | undefined => {
  const long = index[header.body] === 1;
  const scale = index.readUInt32BE(header.body + (long ? 20 : 12));
  const units = long ? Number(index.readBigUInt64BE(header.body + 24)) : index.readUInt32BE(header.body + 16);
  const isUnknown = !units || !scale || (!long && units === 0xffffffff);
  return isUnknown ? undefined : Math.round((units / scale) * 1000);
};
/** As shown on screen: phones store upright videos lying down, with a rotation. */
const readDimensions = (index: Buffer, track: Box): { width?: number; height?: number } => {
  const header = find(index, track, "tkhd");
  if (!header) return {};
  const matrix = header.body + (index[header.body] === 1 ? 52 : 40);
  const [width, height] = [index.readUInt32BE(matrix + 36) >>> 16, index.readUInt32BE(matrix + 40) >>> 16];
  if (!width || !height) return {};
  const isSideways = index.readInt32BE(matrix) === 0 && index.readInt32BE(matrix + 4) !== 0;
  return isSideways ? { width: height, height: width } : { width, height };
};

/**
 * Checks an MP4, MOV, or M4A file and removes what it tells about its maker: place, time, camera, names, and data tracks.
 * Everything keeps its position, so picture and sound are untouched. Not covered: notes hidden inside the video stream itself.
 */
export const inspectMp4 = async (file: FileSource): Promise<Content | null> => {
  const boxes = await readTopLevel(file);
  const moov = boxes?.find((b) => b.type === "moov");
  if (!boxes || !moov || moov.end - moov.start > MAX_INDEX_BYTES) return null;
  // Positions inside `index` are relative to the box, which starts at 0 here.
  const index = Buffer.from(await file.read(moov.start, moov.end - moov.start));
  const root: Box = { type: "moov", start: 0, body: moov.body - moov.start, end: index.length };

  const inside = childrenOf(index, root);
  const tracks: Track[] = inside.filter((b) => b.type === "trak").map((box) => {
    const handler = find(index, box, "mdia", "hdlr");
    return { box, handler: handler ? index.toString("latin1", handler.body + 8, handler.body + 12) : "" };
  });
  const video = tracks.find((t) => t.handler === "vide");
  if (!video && !tracks.some((t) => t.handler === "soun")) return null;
  const movie = inside.find((b) => b.type === "mvhd");
  if (!movie) return null;

  const brand = boxes[0].type === "ftyp" ? (await file.read(boxes[0].body, 4)).toString("latin1") : "qt  ";
  const content: Content = {
    type: !video ? "m4a" : brand === "qt  " ? "mov" : "mp4",
    durationMs: readDuration(index, movie),
    ...(video && readDimensions(index, video.box)),
  };

  const dataTracks = tracks.filter((t) => !PLAYABLE.has(t.handler));
  // Fragments describe their samples elsewhere. Such a file with a data track is rare enough to turn away.
  if (dataTracks.length && inside.some((b) => b.type === "mvex")) return null;
  const mediaData = boxes.filter((b) => b.type === "mdat");
  const descriptions = boxes.filter((b) => DESCRIPTIONS.has(b.type));
  if ((dataTracks.length && mediaData.length > MAX_DATA_BOXES) || descriptions.length > MAX_BLANKS) return null;
  let budget = file.size;
  for (const { box } of dataTracks) {
    const samples = locateSamples(index, box);
    if (!samples) return null;
    for (const { offset, length } of samples) {
      budget -= length;
      if (budget < 0 || !mediaData.some((b) => offset >= b.body && offset + length <= b.end)) return null;
      await file.erase(offset, length);
    }
    blank(index, box);
  }

  eraseTimes(index, movie);
  for (const { box, handler } of tracks) {
    if (!PLAYABLE.has(handler)) continue;
    eraseTimes(index, find(index, box, "tkhd"));
    eraseTimes(index, find(index, box, "mdia", "mdhd"));
    for (const child of childrenOf(index, box)) if (DESCRIPTIONS.has(child.type)) blank(index, child);
  }
  for (const child of inside) if (DESCRIPTIONS.has(child.type)) blank(index, child);
  await file.write(moov.start, index);
  for (const box of descriptions) {
    await file.write(box.start + 4, Buffer.from("free", "latin1"));
    await file.erase(box.body, box.end - box.body);
  }
  return content;
};
