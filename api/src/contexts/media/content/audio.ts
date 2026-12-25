import type { Content } from "./inspect.ts";
import type { FileSource } from "./file-source.ts";

const OGG_AUDIO = ["OpusHead", "\x01vorbis", "\x7fFLAC", "Speex   "];

/** An Ogg file lists its streams first. Each must be sound; the video formats of Ogg no longer play anywhere. */
export const inspectOgg = async (file: FileSource): Promise<Content | null> => {
  let offset = 0;
  for (let streams = 0; streams < 16; streams++) {
    const page = await file.read(offset, 27 + 255);
    if (page.toString("latin1", 0, 4) !== "OggS" || page.length < 28) return null;
    const isFirstOfStream = (page[5] & 2) !== 0;
    if (!isFirstOfStream) return streams > 0 ? { type: "ogg" } : null;
    const segments = page.subarray(27, 27 + page[26]);
    const start = offset + 27 + segments.length;
    const length = segments.reduce((sum, n) => sum + n, 0);
    const name = (await file.read(start, 8)).toString("latin1");
    if (!OGG_AUDIO.some((n) => name.startsWith(n))) return null;
    offset = start + length;
  }
  return null;
};

const WAV_CODECS = new Set([1, 3, 6, 7, 0xfffe]);

export const inspectWav = async (file: FileSource): Promise<Content | null> => {
  let bytesPerSecond = 0;
  for (let offset = 12, chunks = 0; offset + 8 <= file.size && chunks < 1000; chunks++) {
    const header = await file.read(offset, 24);
    const name = header.toString("latin1", 0, 4);
    const size = header.readUInt32LE(4);
    if (name === "fmt ") {
      if (header.length < 24 || !WAV_CODECS.has(header.readUInt16LE(8))) return null;
      bytesPerSecond = header.readUInt32LE(16);
    }
    if (name === "data") {
      const length = Math.min(size, file.size - offset - 8);
      return bytesPerSecond ? { type: "wav", durationMs: Math.round((length / bytesPerSecond) * 1000) } : null;
    }
    offset += 8 + size + (size % 2);
  }
  return null;
};

const KBPS = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320];
const KBPS_LOW_RATE = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];
const SAMPLE_RATES = [44100, 48000, 32000];

/** Length in bytes of the MP3 frame that starts here, or 0 when none does. */
const mp3Frame = (b: Buffer): number => {
  if (b.length < 4 || b[0] !== 0xff || (b[1] & 0xe6) !== 0xe2) return 0;
  const version = (b[1] >> 3) & 3; // 3 is MPEG 1, 2 is MPEG 2, 0 is MPEG 2.5
  const [rate, sampleRate] = [b[2] >> 4, (b[2] >> 2) & 3];
  if (version === 1 || rate === 0 || rate === 15 || sampleRate === 3) return 0;
  const isFull = version === 3;
  const hertz = SAMPLE_RATES[sampleRate] / (isFull ? 1 : version === 2 ? 2 : 4);
  return Math.floor(((isFull ? 144 : 72) * (isFull ? KBPS : KBPS_LOW_RATE)[rate] * 1000) / hertz) + ((b[2] >> 1) & 1);
};
/** The same for a raw AAC frame. */
const aacFrame = (b: Buffer): number => {
  if (b.length < 7 || b[0] !== 0xff || (b[1] & 0xf6) !== 0xf0 || ((b[2] >> 2) & 15) > 12) return 0;
  const length = ((b[3] & 3) << 11) | (b[4] << 3) | (b[5] >> 5);
  return length > 7 ? length : 0;
};

/** Raw streams have no signature. Two frames in a row, each where the one before says, cannot be a coincidence. */
export const inspectFrames = async (file: FileSource): Promise<Content | null> => {
  const head = await file.read(0, 10);
  let start = 0;
  if (head.toString("latin1", 0, 3) === "ID3" && head.length === 10) {
    // The length leaves the highest bit of each byte unused.
    start = 10 + head.subarray(6).reduce((sum, n) => sum * 128 + (n & 127), 0) + (head[5] & 0x10 ? 10 : 0);
  }
  if ((await file.read(start, 4)).toString("latin1") === "fLaC") return inspectFlac(file, start);
  for (const [type, frame] of [["mp3", mp3Frame], ["aac", aacFrame]] as const) {
    const length = frame(await file.read(start, 8));
    if (length && frame(await file.read(start + length, 8))) return { type };
  }
  return null;
};

const inspectFlac = async (file: FileSource, start: number): Promise<Content | null> => {
  const info = await file.read(start + 4, 38);
  return info.length === 38 && (info[0] & 127) === 0 && info.readUIntBE(1, 3) === 34 ? { type: "flac" } : null;
};
