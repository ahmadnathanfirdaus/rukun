import { computeWaveform } from "compose-typescript/audio";
import type { FileDetails } from "./file-tools.ts";
import { WAVEFORM_BARS } from "./waveform-bars.ts";

export const readAudio = async (file: File, signal: AbortSignal): Promise<FileDetails> => ({
  waveform: await computeWaveform(file, { bars: WAVEFORM_BARS, signal }),
});
