const RATE = 16_000;
const SECONDS = 0.32;
const VOLUME = 0.35;
/** Two short notes, the second a fifth higher. */
const NOTES = [{ hertz: 660, from: 0 }, { hertz: 990, from: 0.1 }];

const sampleAt = (time: number): number => NOTES.reduce((sum, { hertz, from }) => {
  const age = time - from;
  // Starts within a few milliseconds instead of at once, which would click, and then dies away.
  return age < 0 ? sum : sum + Math.sin(2 * Math.PI * hertz * age) * Math.min(1, age / 0.005) * Math.exp(-age * 14);
}, 0);

/** The sound for a new message as an address, so no file has to be loaded or licensed. */
export const createMessageSound = (): string => {
  const count = Math.round(RATE * SECONDS);
  const wav = new DataView(new ArrayBuffer(44 + count * 2));
  const word = (at: number, text: string) => [...text].forEach((c, i) => wav.setUint8(at + i, c.charCodeAt(0)));
  word(0, "RIFF");
  wav.setUint32(4, 36 + count * 2, true);
  word(8, "WAVEfmt ");
  wav.setUint32(16, 16, true);
  wav.setUint16(20, 1, true); // PCM
  wav.setUint16(22, 1, true); // one channel
  wav.setUint32(24, RATE, true);
  wav.setUint32(28, RATE * 2, true);
  wav.setUint16(32, 2, true);
  wav.setUint16(34, 16, true);
  word(36, "data");
  wav.setUint32(40, count * 2, true);
  for (let i = 0; i < count; i++) wav.setInt16(44 + i * 2, Math.max(-1, Math.min(1, sampleAt(i / RATE) * VOLUME)) * 32_767, true);
  const bytes = Array.from(new Uint8Array(wav.buffer), (byte) => String.fromCharCode(byte)).join("");
  return `data:audio/wav;base64,${btoa(bytes)}`;
};
