import { ViewModel, mutableStateOf, type Job, type State } from "compose-typescript";
import type { PersonCard } from "rukun-contract";
import { cleanCode, codeInAddress } from "../../../domain/people/friend-code.ts";
import type { PeopleRepository } from "../../../domain/people/people.ts";

export type Lookup =
  | { status: "idle" | "looking" | "unknown" | "too_many" | "failed" | "not_ours" }
  | { status: "found"; person: PersonCard };

/** The viewer's own code, and finding somebody by theirs. */
export class FriendCodeViewModel extends ViewModel {
  /** null while it is on its way. */
  readonly own = mutableStateOf<string | null>(null);
  readonly hasFailed = mutableStateOf(false);
  readonly isRenewing = mutableStateOf(false);
  readonly typed = mutableStateOf("");
  private readonly result = mutableStateOf<Lookup>({ status: "idle" });
  private search: Job | null = null;

  constructor(private readonly people: Pick<PeopleRepository, "friendCode" | "renewFriendCode" | "findByCode">, private readonly origin: string) {
    super();
    this.load();
  }

  get lookup(): State<Lookup> { return this.result; }

  load(): void {
    this.hasFailed.value = false;
    this.viewModelScope.launch(async (signal) => {
      try {
        const code = await this.people.friendCode(signal);
        if (!signal.aborted) this.own.value = code;
      } catch {
        if (!signal.aborted) this.hasFailed.value = true;
      }
    });
  }
  /** Resolves to false when the old one still counts. */
  async renew(): Promise<boolean> {
    this.isRenewing.value = true;
    try {
      this.own.value = await this.people.renewFriendCode();
      return true;
    } catch {
      return false;
    } finally {
      this.isRenewing.value = false;
    }
  }

  type(text: string): void {
    this.typed.value = text;
    this.search?.cancel();
    this.result.value = { status: "idle" };
  }
  /** What the camera saw, or what the address of this page says. */
  take(scanned: string): void {
    const code = codeInAddress(scanned, this.origin) ?? cleanCode(scanned);
    if (!code) {
      this.type("");
      this.result.value = { status: "not_ours" };
      return;
    }
    this.typed.value = code;
    this.find(code);
  }
  find(text: string): void {
    const code = cleanCode(text);
    if (!code) return void (this.result.value = { status: "unknown" });
    this.search?.cancel();
    this.result.value = { status: "looking" };
    this.search = this.viewModelScope.launch(async (signal) => {
      try {
        const found = await this.people.findByCode(code, signal);
        if (!signal.aborted) this.result.value = found.outcome === "found" ? { status: "found", person: found.person } : { status: found.outcome };
      } catch {
        if (!signal.aborted) this.result.value = { status: "failed" };
      }
    });
  }
}
