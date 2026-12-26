import { Alignment, Arrangement, Element, Icon, Modifier, Row, key, rememberLocale } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import type { Profile } from "rukun-contract";
import { stringResource as interestString } from "../../resources/people/interests/strings.ts";
import { stringResource } from "../../resources/people/strings.ts";
import { Icons } from "../shared/icons.ts";
import { Type } from "../theme/theme.ts";

type DetailId = "interests" | "work" | "education" | "city" | "hometown" | "birthday" | "joined";
interface Detail {
  id: DetailId;
  icon: string | string[];
  /** Name of the field, for the About tab. */
  label: string;
  value: string | null;
}

/** ISO dates without a time are read as UTC, so they have to be written in UTC as well. */
const formatBirthday = (date: string, locale: string) =>
  new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(date));
const formatMonth = (iso: string, locale: string) => new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }).format(new Date(iso));

const rememberDetails = (p: Profile): Detail[] => {
  const locale = rememberLocale();
  return [
    { id: "work", icon: Icons.work, label: stringResource("field_work"), value: p.work },
    { id: "education", icon: Icons.school, label: stringResource("field_education"), value: p.education },
    { id: "city", icon: Icons.home, label: stringResource("field_city"), value: p.city },
    { id: "hometown", icon: Icons.pin, label: stringResource("field_hometown"), value: p.hometown },
    { id: "interests", icon: Icons.star, label: interestString("interests"), value: p.interests.map((interest) => interestString(`interest_${interest}`)).join(", ") || null },
    { id: "birthday", icon: Icons.heart, label: stringResource("field_birthday"), value: p.birthday && formatBirthday(p.birthday, locale) },
    { id: "joined", icon: Icons.calendar, label: stringResource("field_joined"), value: formatMonth(p.joinedAt, locale) },
  ];
};

/** One line per fact, for the intro card. Birthday is left to the About tab. */
export const IntroDetails = (profile: Profile) => {
  const filled = rememberDetails(profile).filter((d) => d.value && d.id !== "birthday");
  Element("ul", { modifier: Modifier.fillMaxWidth().css({ display: "grid", gap: "14px" }) }, () => {
    for (const d of filled) {
      key(d.id, () => Row({ as: "li", verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(12) }, () => {
        Icon(d.icon, { size: 20, modifier: Modifier.color(Colors.muted) });
        Text(stringResource(`intro_${d.id as Exclude<DetailId, "birthday">}`, d.value!), { style: Type.body });
      }));
    }
  });
};

/** Every field with its name. Empty ones are only shown to the owner. */
export const AboutDetails = (profile: Profile, isSelf: boolean) => {
  const details = rememberDetails(profile).filter((d) => d.value || isSelf);
  Element("dl", { modifier: Modifier.fillMaxWidth().css({ display: "grid", gap: "20px" }).md((m) => m.css({ "grid-template-columns": "1fr 1fr" })) }, () => {
    for (const d of details) {
      // Only one element may stand between a list of terms and its terms, so the icon belongs to the name of the field.
      key(d.id, () => Element("div", { modifier: Modifier.position("relative").css({ "padding-inline-start": "36px" }) }, () => {
        Element("dt", {}, () => {
          Icon(d.icon, { size: 24, modifier: Modifier.color(Colors.muted).position("absolute").css({ "inset-inline-start": "0", top: "calc(50% - 12px)" }) });
          Text(d.label, { style: Type.small, color: Colors.muted });
        });
        Text(d.value ?? stringResource("not_filled"), { as: "dd", style: Type.body, color: d.value ? undefined : Colors.muted });
      }));
    }
  });
};
