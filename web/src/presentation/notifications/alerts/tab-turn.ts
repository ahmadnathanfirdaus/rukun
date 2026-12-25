/** Long enough for the other tabs to say that someone is looking at one of them. */
const ANSWER_MS = 400;
/** Browsers slow down the timers of background tabs, so another tab may be a few seconds late. */
const HOLD_MS = 10_000;
const REMEMBERED = 50;

const wait = (millis: number) => new Promise<void>((done) => setTimeout(done, millis));

/**
 * Every open tab hears about the same message, but only one may announce it, and none when a tab in front of the person
 * already shows it.
 */
export class TabTurn {
  private readonly declined = new Set<string>();
  private channel: BroadcastChannel | null = null;

  constructor(private readonly name: string) {}

  /** Listen for as long as this tab announces things. */
  readonly join = (): (() => void) => {
    if (typeof BroadcastChannel === "undefined") return () => {};
    const channel = (this.channel = new BroadcastChannel(this.name));
    channel.onmessage = ({ data }: MessageEvent<unknown>) => {
      if (typeof data === "string") this.remember(data);
    };
    return () => {
      channel.close();
      this.channel = null;
    };
  };

  /** This tab takes care of it, so the others stay quiet. */
  decline(id: string): void {
    this.remember(id);
    this.channel?.postMessage(id);
  }
  /** true for the one tab that may announce it. */
  async claim(id: string): Promise<boolean> {
    await wait(ANSWER_MS);
    if (this.declined.has(id)) return false;
    // Without locks every tab gets a turn. The notifications then share a tag, so the system still shows only one.
    if (!navigator.locks) return true;
    return new Promise((resolve) => {
      navigator.locks.request(`${this.name}:${id}`, { ifAvailable: true }, async (lock) => {
        resolve(lock !== null);
        if (lock) await wait(HOLD_MS);
      }).catch(() => resolve(true));
    });
  }

  private remember(id: string): void {
    this.declined.add(id);
    if (this.declined.size > REMEMBERED) this.declined.delete(this.declined.values().next().value!);
  }
}
