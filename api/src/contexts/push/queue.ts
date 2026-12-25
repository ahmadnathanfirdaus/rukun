export type Task = () => Promise<void>;

/**
 * Runs tasks after the current request, a few at a time. Nothing waits for them, and one that fails is only logged.
 * When too many are waiting, new ones are dropped: a late push message is worth less than a server that stays up.
 */
export const createQueue = ({ concurrency = 8, capacity = 5000 } = {}) => {
  const waiting: Task[] = [];
  let running = 0;

  const next = (): void => {
    if (running >= concurrency) return;
    const task = waiting.shift();
    if (!task) return;
    running++;
    void task().catch((error) => console.error("Could not send a push message:", error instanceof Error ? error.message : error)).finally(() => {
      running--;
      next();
    });
    next();
  };
  return (task: Task): void => {
    if (waiting.length >= capacity) return;
    waiting.push(task);
    setTimeout(next);
  };
};
export type Queue = ReturnType<typeof createQueue>;
