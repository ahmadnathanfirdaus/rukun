import { Modifier } from "compose-typescript";
import { Colors } from "compose-typescript/ui";

const WIDTH = 1100;
const inset = (least: number) => ({ "padding-inline": `max(${least}px, calc((100% - ${WIDTH}px) / 2))` });

/** Bands run across the whole page while what is in them stays in one centered column. */
export const contentBand = Modifier.fillMaxWidth().css(inset(8)).css({ "padding-block": "16px" });
export const headerBand = Modifier.fillMaxWidth().background(Colors.surface).css(inset(16));
/** Touches the screen edges on phones. */
export const coverBand = Modifier.fillMaxWidth().background(Colors.surface).css(inset(0));
export const tabBand = Modifier.fillMaxWidth().background(Colors.surface).css(inset(4));

/** For a Card that would be hard to read across the whole band. */
export const narrowCard = Modifier.css({ "max-width": "680px", "margin-inline": "auto" });
