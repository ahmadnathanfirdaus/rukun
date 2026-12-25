/** Shorter than this is a click. */
const HOLD_MS = 300;
const AFTER_MS = 50;

export interface HoldActions {
  click: () => void;
  /** The button is held. */
  start: () => void;
  /** px from where it was pressed: negative to the left. */
  move: (x: number) => void;
  /** The button is let go now. */
  release: () => void;
  /** The browser took the finger away, or it was never heard where it went. Nobody meant anything by it. */
  interrupt: () => void;
}
/** Tells holding a button from clicking it, and follows where a held one is dragged. */
export class HoldGesture {
  private listening: AbortController | null = null;
  private wasHeld = false;

  constructor(private readonly actions: HoldActions) {}

  readonly onPointerDown = (down: PointerEvent): void => {
    if (down.button !== 0) return;
    this.stop();
    this.wasHeld = false;
    const { signal } = (this.listening = new AbortController());
    const timer = setTimeout(() => {
      this.wasHeld = true;
      this.actions.start();
    }, HOLD_MS);
    signal.addEventListener("abort", () => clearTimeout(timer));
    const end = (action: () => void) => {
      this.stop();
      if (!this.wasHeld) return;
      action();
      // The click that may follow is part of holding, but not one that comes later from the keyboard.
      setTimeout(() => { this.wasHeld = false; }, AFTER_MS);
    };
    const isSame = (e: PointerEvent) => e.pointerId === down.pointerId;
    window.addEventListener("pointermove", (e) => {
      if (!isSame(e)) return;
      // Let go while the browser showed a question of its own, which keeps such things to itself.
      if (e.pointerType === "mouse" && e.buttons === 0) return end(this.actions.interrupt);
      if (this.wasHeld) this.actions.move(e.clientX - down.clientX);
    }, { signal });
    window.addEventListener("pointerup", (e) => { if (isSame(e)) end(this.actions.release); }, { signal });
    window.addEventListener("pointercancel", (e) => { if (isSame(e)) end(this.actions.interrupt); }, { signal });
    // A second press without the end of the first one: that end got lost as well.
    setTimeout(() => {
      if (!signal.aborted) window.addEventListener("pointerdown", () => end(this.actions.interrupt), { signal, capture: true });
    });
  };
  /** Also sent after holding, when the button is still there, and by the keyboard. */
  readonly onClick = (): void => {
    if (!this.wasHeld) this.actions.click();
  };
  readonly stop = (): void => {
    this.listening?.abort();
    this.listening = null;
  };
}
