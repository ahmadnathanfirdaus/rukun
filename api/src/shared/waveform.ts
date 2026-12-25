export const MAX_WAVEFORM_BARS = 64;

/** Nobody sees more than a hundred steps in a bar a few pixels high, so one byte per bar is plenty. */
const STEPS = 100;

export const isWaveform = (value: unknown): value is number[] =>
  Array.isArray(value) && value.every((level) => typeof level === "number" && level >= 0 && level <= 1);

export const packWaveform = (levels: readonly number[]): Uint8Array => Uint8Array.from(levels, (level) => Math.round(level * STEPS));
export const unpackWaveform = (bytes: Uint8Array): number[] => Array.from(bytes, (byte) => byte / STEPS);
