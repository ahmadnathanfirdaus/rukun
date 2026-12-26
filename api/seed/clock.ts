import type { Random } from "../src/contexts/media/generated/random.ts";
import { TEXTS, type Language } from "./text/languages.ts";

export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;
const STEADY = 0.07;
/** Western Indonesia Time. The texts mention the morning or the evening, so their hours have to match a real clock. */
const WIB = 7 * HOUR;

export const hourOf = (time: number): number => new Date(time + WIB).getUTCHours();
export const dayName = (time: number, language: Language): string => TEXTS[language].dayNames[new Date(time + WIB).getUTCDay()];
export const partOfDay = (time: number, language: Language): string => {
  const { morning, noon, afternoon, night } = TEXTS[language].partsOfDay;
  const hour = hourOf(time);
  return hour >= 4 && hour < 11 ? morning : hour >= 11 && hour < 15 ? noon : hour >= 15 && hour < 18 ? afternoon : night;
};
/** The start of the local day, moved by a number of days and set to an hour. */
export const localTime = (time: number, days: number, hour: number): number => Math.floor((time + WIB) / DAY) * DAY - WIB + days * DAY + hour * HOUR;

/**
 * A moment in the past `span` milliseconds. A higher `skew` puts more of them close to now, up to a steady pace in the last hours.
 * Few people are awake at night, so most of those moments are drawn again.
 */
export const recently = (random: Random, now: number, span: number, skew: number): number => {
  for (let attempt = 0; ; attempt++) {
    const age = ((random.next() * (1 - STEADY) + STEADY) ** skew - STEADY ** skew) / (1 - STEADY ** skew);
    const time = Math.floor(now - MINUTE - age * (span - 2 * MINUTE));
    const hour = hourOf(time);
    if (attempt > 8 || (hour >= 6 && hour < 23) || random.chance(hour === 5 || hour === 23 ? 0.5 : 0.06)) return time;
  }
};
