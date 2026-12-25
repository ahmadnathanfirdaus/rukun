/** Leaves room for the buttons above, also on a wide and low screen. */
export const viewerVideoWidth = (ratio: number): string => `min(100vw, calc((100dvh - 144px) * ${ratio.toFixed(4)}))`;
