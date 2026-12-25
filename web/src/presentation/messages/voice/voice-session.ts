import { mutableStateOf } from "compose-typescript";
import type { DeviceErrorKind } from "compose-typescript/permissions";

/** Dragged this far to the left, a held recording is thrown away. In px. */
export const CANCEL_DISTANCE = 100;

/**
 * One voice message, from pressing the button until it is sent or thrown away. The recorder itself is downloaded when
 * the first one starts, so this is what the button talks to.
 */
export class VoiceSession {
  /** "held" for as long as the button is, "open" with buttons for everything. */
  private readonly phase = mutableStateOf<"idle" | "held" | "open">("idle");
  private readonly failure = mutableStateOf<DeviceErrorKind | null>(null);
  private readonly moved = mutableStateOf(0);
  private wasAllowed = false;
  /** Set by the recorder: ends what was said while holding, and gives true when that is being sent. */
  private finishHeld: ((maySend: boolean) => boolean) | null = null;

  get isActive(): boolean { return this.phase.value !== "idle"; }
  get isHeld(): boolean { return this.phase.value === "held"; }
  /** Why there was no recording. */
  get problem(): DeviceErrorKind | null { return this.failure.value; }
  /** How far the held button was dragged to the left, in px. */
  get slide(): number { return this.moved.value; }

  /** `isAllowed`: the browser does not have to ask for the microphone any more. */
  start(isHeld: boolean, isAllowed: boolean): void {
    if (this.isActive) return;
    this.failure.value = null;
    this.moved.value = 0;
    this.wasAllowed = isAllowed;
    this.phase.value = isHeld ? "held" : "open";
  }
  /** Follows the finger. Far enough to the left ends it. */
  move(x: number): void {
    if (!this.isHeld) return;
    this.moved.value = Math.max(0, Math.round(-x));
    if (this.moved.value >= CANCEL_DISTANCE) this.end();
  }
  /**
   * Letting go sends the message. Not when the browser had to ask first: the person was busy with that question, and
   * can listen before anything is sent.
   */
  release(): void {
    if (this.isHeld && !this.finishHeld?.(this.wasAllowed)) this.keepOpen();
  }
  /** Goes on without the finger. */
  readonly keepOpen = (): void => {
    if (this.isHeld) this.phase.value = "open";
  };
  readonly end = (): void => { this.phase.value = "idle"; };
  fail(kind: DeviceErrorKind): void {
    this.failure.value = kind;
    this.end();
  }
  readonly dismissProblem = (): void => { this.failure.value = null; };

  connect(finishHeld: (maySend: boolean) => boolean): () => void {
    this.finishHeld = finishHeld;
    return () => {
      if (this.finishHeld === finishHeld) this.finishHeld = null;
    };
  }
}
