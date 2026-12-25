import type { Job, ViewModelScope } from "compose-typescript";

const PAUSE_MS = 400;
const pause = () => new Promise<void>((done) => setTimeout(done, PAUSE_MS));

/** Waits until someone stops typing, so not every letter becomes a search. */
export class TypingPause {
  private job: Job | null = null;

  constructor(private readonly scope: ViewModelScope, private readonly action: () => void) {}

  restart(): void {
    this.cancel();
    this.job = this.scope.launch(async (signal) => {
      await pause();
      if (!signal.aborted) this.action();
    });
  }
  cancel(): void {
    this.job?.cancel();
    this.job = null;
  }
}
