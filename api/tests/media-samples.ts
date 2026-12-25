/** Small files of every kind, built by hand so that tests can put things into them that no encoder would. */
type Part = string | number[] | Uint8Array;
export const bytes = (...parts: Part[]): Uint8Array<ArrayBuffer> =>
  new Uint8Array(Buffer.concat(parts.map((p) => (typeof p === "string" ? Buffer.from(p, "latin1") : Uint8Array.from(p)))));
const u32 = (...values: number[]): number[] => values.flatMap((n) => [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]);
const zeros = (n: number): number[] => Array<number>(n).fill(0);

export const PLACE = "+37.7749-122.4194/";
export const png = (width = 1920, height = 1080) =>
  bytes([0x89], "PNG\r\n", [0x1a, 0x0a, 0, 0, 0, 13], "IHDR", u32(width, height), [8, 6, 0, 0, 0], zeros(4), zeros(4), "IEND", zeros(4));

export const box = (type: string, ...parts: Part[]) => {
  const body = bytes(...parts);
  return bytes(u32(body.length + 8), type, body);
};
const MATRIX = [0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000];
const SIDEWAYS = [0, 0x10000, 0, -0x10000, 0, 0, 0, 0, 0x40000000];
/** 0x5a marks a moment of recording that should disappear. */
const WHEN = Array<number>(8).fill(0x5a);

interface TrackOptions {
  handler?: string;
  isSideways?: boolean;
  tables?: Part[];
}
const track = ({ handler = "vide", isSideways = false, tables = [] }: TrackOptions) =>
  box("trak",
    box("tkhd", zeros(4), WHEN, u32(1, 0, 3000), zeros(16), u32(...(isSideways ? SIDEWAYS : MATRIX)), u32(320 << 16, 240 << 16)),
    box("mdia",
      box("mdhd", zeros(4), WHEN, u32(1000, 3000), zeros(4)),
      box("hdlr", zeros(8), handler, zeros(12), "name\0"),
      box("minf", box("stbl", ...tables))),
    box("udta", box("loci", PLACE)));

interface Mp4Options {
  brand?: string;
  tracks?: TrackOptions[];
  mdat?: Part;
  extra?: Uint8Array[];
}
/** `extra` goes into the index. The media data comes right after `ftyp`, so its content starts at byte 24. */
export const mp4 = ({ brand = "isom", tracks = [{}, { handler: "soun" }], mdat = "pixels and sound", extra = [] }: Mp4Options = {}) => {
  const movie = box("mvhd", zeros(4), WHEN, u32(1000, 3000), zeros(80));
  const place = box("udta", box("\xa9xyz", PLACE), box("meta", "camera"));
  return bytes(box("ftyp", brand, zeros(4)), box("mdat", mdat), box("moov", movie, ...tracks.map(track), place, ...extra), box("uuid", PLACE), box("free", PLACE));
};
/** Tables that place `size` bytes of a track at `offset`. */
export const samplesAt = (offset: number, size: number, count = 1): Part[] => [
  box("stsz", u32(0, size, count)), box("stsc", u32(0, 1, 1, count, 1)), box("stco", u32(0, 1, offset)),
];

/** An element of WebM. The length always takes two bytes. */
export const element = (id: number[], ...parts: Part[]) => {
  const body = bytes(...parts);
  return bytes(id, [0x40 | (body.length >> 8), body.length & 255], body);
};
interface WebmOptions {
  /** 1 is picture, 2 is sound. */
  tracks?: number[];
  docType?: string;
  /** As written by a recorder, which does not know any length in advance. */
  isLive?: boolean;
  after?: Uint8Array[];
}
export const webm = ({ tracks = [1, 2], docType = "webm", isLive = false, after = [] }: WebmOptions = {}) => {
  const header = element([0x1a, 0x45, 0xdf, 0xa3], element([0x42, 0x82], docType));
  const info = element([0x15, 0x49, 0xa9, 0x66], element([0x2a, 0xd7, 0xb1], [0x0f, 0x42, 0x40]), element([0x44, 0x89], [0x45, 0x3b, 0x80, 0]));
  const size = element([0xe0], element([0xb0], [1, 0x40]), element([0xba], [0, 0xf0]));
  const described = element([0x16, 0x54, 0xae, 0x6b], ...tracks.map((t) => element([0xae], element([0x83], [t]), ...(t === 1 ? [size] : []))));
  const block = element([0xa3], "pixels and sound");
  const tags = element([0x12, 0x54, 0xc3, 0x67], "LOCATION", PLACE);
  const cluster = [0x1f, 0x43, 0xb6, 0x75];
  const parts = [info, described, isLive ? bytes(cluster, [0x01], Array<number>(7).fill(0xff), block, block) : element(cluster, block), tags, ...after];
  return bytes(header, isLive ? bytes([0x18, 0x53, 0x80, 0x67, 0x01], Array<number>(7).fill(0xff), ...parts) : element([0x18, 0x53, 0x80, 0x67], ...parts));
};

export const wav = () => {
  const data = zeros(16000);
  const header = Buffer.alloc(44);
  header.write("RIFF", 0, "latin1");
  header.writeUInt32LE(36 + data.length, 4);
  header.write("WAVEfmt ", 8, "latin1");
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(8000, 24);
  header.writeUInt32LE(16000, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36, "latin1");
  header.writeUInt32LE(data.length, 40);
  return bytes(header, data);
};
/** 128 kbps at 44.1 kHz: 417 bytes per frame. */
const mp3Frame = bytes([0xff, 0xfb, 0x90, 0], zeros(413));
export const mp3 = () => bytes("ID3", [4, 0, 0, 0, 0, 0, 5], "title", mp3Frame, mp3Frame);
export const aac = () => {
  const frame = bytes([0xff, 0xf1, 0x50, 0x80, 0x02, 0x1f, 0xfc], zeros(9)); // 16 bytes
  return bytes(frame, frame);
};
const oggPage = (flags: number, content: Part) => {
  const body = bytes(content);
  return bytes("OggS", [0, flags], zeros(20), [1, body.length], body);
};
export const ogg = (stream = "OpusHead") => bytes(oggPage(2, `${stream}123456`), oggPage(0, "OpusTags"));

export const pdf = (text = "tagihan") => bytes(`%PDF-1.7\n${text}\n%%EOF\n`);
/** An archive that only lists its files; nobody unpacks them here. */
export const zip = (...names: string[]) => {
  const local = bytes("PK\x03\x04", zeros(26));
  const entries = bytes(...names.map((name) => bytes("PK\x01\x02", zeros(24), [name.length, 0], zeros(16), name)));
  return bytes(local, entries, "PK\x05\x06", zeros(8), [...u32(entries.length)].reverse(), [...u32(local.length)].reverse(), [0, 0]);
};
