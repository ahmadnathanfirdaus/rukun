import { CompositionLocalProvider, rememberLocale, type Content } from "compose-typescript";
import { LocalDateLabels, type DateLabels } from "compose-typescript/ui/date";
import { getString, stringResource } from "../../resources/dates/strings.ts";

/** Gives the date and time pickers inside it their words. Import it only in parts with a picker, because it brings their code. */
export const DateTexts = (content: Content) => {
  const locale = rememberLocale();
  const problem: DateLabels["problem"] = (kind, limit) => {
    if (kind === "too-early") return getString(locale, "problem_too_early", limit ?? "");
    if (kind === "too-late") return getString(locale, "problem_too_late", limit ?? "");
    return getString(locale, kind === "unparsable" ? "problem_unparsable" : "problem_unavailable");
  };
  CompositionLocalProvider([LocalDateLabels.provides({
    previousMonth: stringResource("previous_month"), nextMonth: stringResource("next_month"), chooseMonth: stringResource("choose_month"),
    year: stringResource("year"), month: stringResource("month"), week: stringResource("week"),
    rangeStart: stringResource("range_start"), rangeEnd: stringResource("range_end"),
    openCalendar: stringResource("open_calendar"), openClock: stringResource("open_clock"), confirm: stringResource("confirm"), cancel: stringResource("cancel"),
    hours: stringResource("hours"), minutes: stringResource("minutes"), dayPeriod: stringResource("day_period"),
    useKeyboard: stringResource("use_keyboard"), useDial: stringResource("use_dial"), date: stringResource("date"), time: stringResource("time"),
    problem,
  })], content);
};
