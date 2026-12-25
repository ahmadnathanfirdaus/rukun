import { mutableStateOf, type State } from "compose-typescript";

const HOVER_MS = 450, LEAVE_MS = 350, HOLD_MS = 450;

/** When the row of reactions is open: after resting the mouse, holding a finger, or focusing with the keyboard. */
export class PickerState {
  private readonly shown = mutableStateOf(false);
  private timer: ReturnType<typeof setTimeout> | undefined;
  private held = false;

  get isOpen(): State<boolean> { return this.shown; }

  open(): void {
    clearTimeout(this.timer);
    this.shown.value = true;
  }
  close(): void {
    clearTimeout(this.timer);
    this.shown.value = false;
  }
  hover(): void {
    this.later(HOVER_MS, () => this.open());
  }
  leave(): void {
    this.later(LEAVE_MS, () => this.close());
  }
  press(): void {
    this.held = false;
    this.later(HOLD_MS, () => {
      this.held = true;
      this.open();
    });
  }
  release(): void {
    if (!this.held) clearTimeout(this.timer);
  }
  /** The click that ends a long press must not also count as a like. */
  takeHold(): boolean {
    const { held } = this;
    this.held = false;
    return held;
  }

  private later(millis: number, action: () => void): void {
    clearTimeout(this.timer);
    this.timer = setTimeout(action, millis);
  }
}
