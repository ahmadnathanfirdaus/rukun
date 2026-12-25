/** Like Icons in presentation/shared, for what only messages show. */
export const ChatIcons = {
  microphone: ["M12 15a3.5 3.5 0 0 0 3.5-3.5v-5a3.5 3.5 0 0 0-7 0v5A3.5 3.5 0 0 0 12 15z", "M5.5 11.5a6.5 6.5 0 0 0 13 0", "M12 18v3.5"],
  stop: "M7 7h10v10H7z",
  pause: ["M9 6v12", "M15 6v12"],
  play: "M8 5l11 7-11 7z",
  file: ["M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z", "M14 3v5h5"],
  download: ["M12 4v11", "M7 10.5l5 5 5-5", "M5 20h14"],
  hide: ["M4 5h16v4H4z", "M5.5 9v10h13V9", "M10 13h4"],
  video: ["M4 6h11v12H4z", "M15 10l5-3v10l-5-3"],
  soundOn: ["M4 9.5v5h3.5L12 19V5L7.5 9.5z", "M15.5 9a4 4 0 0 1 0 6", "M18 6.5a8 8 0 0 1 0 11"],
  soundOff: ["M4 9.5v5h3.5L12 19V5L7.5 9.5z", "M16 9.5l5 5", "M21 9.5l-5 5"],
} satisfies Record<string, string | string[]>;
