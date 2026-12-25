import { flushSync, mutableStateOf, type ElementRef } from "compose-typescript";

export interface SearchFieldProps {
  /** Text of the search page while it is open, otherwise "". */
  current: string;
  onOpen: (path: string) => void;
}
/** The whole search, with suggestions and history. */
export type SearchFieldView = (box: SearchBoxState, p: SearchFieldProps) => void;

/** From here on the field lies in the header. Below it is a button, and the search covers the screen. */
export const isWide = (): boolean => matchMedia("(min-width:64rem)").matches;

/**
 * What was typed, and whether the search is open. It is kept outside the field, because the search is only downloaded
 * once someone goes to it. Until then a simple field stands in for it, which can be typed in at once.
 */
export class SearchBoxState {
  readonly text;
  readonly expanded = mutableStateOf(false);
  readonly field = mutableStateOf<SearchFieldView | null>(null);
  readonly hasStandIn = mutableStateOf(true);
  readonly opener: ElementRef = { current: null };
  /** Around the field, whichever it is. */
  readonly frame: ElementRef = { current: null };
  readonly standIn: ElementRef<HTMLInputElement> = { current: null };
  /** An input method is in the middle of a word. */
  isComposing = false;
  /** Searched for before the history was there to remember it. */
  missed: string | null = null;
  private loading: Promise<void> | null = null;

  constructor(text: string, private readonly loadField: () => Promise<SearchFieldView>) {
    this.text = mutableStateOf(text);
  }

  /** Never fails: searching works with the simple field too, and the next time someone goes there it is tried again. */
  readonly load = (): void => {
    this.loading ??= this.loadField().then((field) => this.takeOver(field), () => { this.loading = null; });
  };

  readonly open = (): void => {
    this.expanded.value = true;
    flushSync(); // phones only show the keyboard when focus moves within the tap itself
    this.frame.current?.querySelector("input")?.focus();
  };
  readonly setExpanded = (expanded: boolean): void => {
    this.expanded.value = expanded;
    if (expanded) return;
    flushSync();
    // The field is hidden again on narrow screens. On wide ones the button is hidden, and then this does nothing.
    const { activeElement } = document;
    if (!activeElement || activeElement === document.body || this.frame.current?.contains(activeElement)) this.opener.current?.focus();
  };

  /** Puts the search in the place of the simple field, with the text, the caret, and the focus. */
  private takeOver(field: SearchFieldView): void {
    const from = this.standIn.current;
    if (this.isComposing && from?.isConnected) {
      // Moving the focus now would end the word halfway.
      from.addEventListener("compositionend", () => setTimeout(() => this.takeOver(field)), { once: true });
      return;
    }
    const hadFocus = from !== null && document.activeElement === from;
    // Someone who has left the header does not want a list to open there.
    if (!hadFocus && isWide()) this.expanded.value = false;
    // Both are there for a moment, so the focus goes straight from one to the other and a phone keeps its keyboard.
    this.field.value = field;
    flushSync();
    const to = [...(this.frame.current?.querySelectorAll("input") ?? [])].at(-1);
    if (hadFocus && to) {
      to.focus({ preventScroll: true });
      to.setSelectionRange(from.selectionStart, from.selectionEnd);
    }
    this.hasStandIn.value = false;
    flushSync();
  }
}
