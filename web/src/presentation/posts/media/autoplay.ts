const matches = (query: string): boolean => typeof matchMedia === "function" && matchMedia(query).matches;

/** Whether a video may start by itself. When it may not, its player is only downloaded after a click. */
export const mayAutoplay = (): boolean => {
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
  return !connection?.saveData && !matches("(prefers-reduced-motion: reduce)") && !matches("(prefers-reduced-data: reduce)");
};
