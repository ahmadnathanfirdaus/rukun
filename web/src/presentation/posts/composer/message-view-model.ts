import { ViewModel, mutableStateOf } from "compose-typescript";
import type { Audience } from "rukun-contract";

/** Text and audience in a small dialog, used to edit a post and to share one. */
export class MessageViewModel extends ViewModel {
  readonly text;
  readonly audience;
  readonly status = mutableStateOf<"editing" | "sending" | "failed">("editing");

  constructor(
    initial: { text: string; audience: Audience },
    private readonly submitMessage: (message: { text: string; audience: Audience }) => Promise<void>,
    private readonly onDone: () => void,
    private readonly rules: { required: boolean; limit: number },
  ) {
    super();
    this.text = mutableStateOf(initial.text);
    this.audience = mutableStateOf(initial.audience);
  }

  get isTooLong(): boolean {
    return this.text.value.trim().length > this.rules.limit;
  }
  get canSubmit(): boolean {
    return this.status.value !== "sending" && !this.isTooLong && (!this.rules.required || this.text.value.trim() !== "");
  }

  async submit(): Promise<void> {
    if (!this.canSubmit) return;
    this.status.value = "sending";
    try {
      await this.submitMessage({ text: this.text.value.trim(), audience: this.audience.value });
      this.onDone();
    } catch {
      this.status.value = "failed";
    }
  }
}
