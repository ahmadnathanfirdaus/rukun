interface Job<Choice, Shown> {
  wanted: Choice;
  /** What the server last agreed to. */
  confirmed: Shown;
}
interface Config<Choice, Shown> {
  request: (id: number, choice: Choice) => Promise<Shown>;
  show: (id: number, shown: Shown) => void;
  onFailure: () => void;
}

/**
 * Shows a choice right away and sends it in the background, one request at a time per item.
 * Quick taps only send the last choice, so an old answer can never win. A failure goes back to the last confirmed state.
 */
export class OptimisticUpdates<Choice, Shown> {
  private readonly jobs = new Map<number, Job<Choice, Shown>>();

  constructor(private readonly config: Config<Choice, Shown>) {}

  isPending(id: number): boolean {
    return this.jobs.has(id);
  }

  choose(id: number, choice: Choice, before: Shown, after: Shown): void {
    this.config.show(id, after);
    const running = this.jobs.get(id);
    if (running) {
      running.wanted = choice;
      return;
    }
    const job = { wanted: choice, confirmed: before };
    this.jobs.set(id, job);
    void this.run(id, job);
  }

  private async run(id: number, job: Job<Choice, Shown>): Promise<void> {
    let failed = false;
    try {
      let sent: Choice;
      do {
        sent = job.wanted;
        job.confirmed = await this.config.request(id, sent);
      } while (!Object.is(sent, job.wanted));
    } catch {
      failed = true;
    }
    this.jobs.delete(id);
    this.config.show(id, job.confirmed);
    if (failed) this.config.onFailure();
  }
}
