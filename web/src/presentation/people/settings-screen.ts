import {
  Announcement, Arrangement, Column, Form, Icon, LocalRouter, Modifier, key, lazyComposable, rememberColorMode, rememberLocale, setColorMode,
  type ColorMode, type Content,
} from "compose-typescript";
import { Button, Colors, ListItem, SecureTextField, SegmentedButton, SingleChoiceSegmentedButtonRow, SkeletonText, Text } from "compose-typescript/ui";
import type { Language } from "rukun-contract";
import type { FieldErrors } from "../../domain/people/people.ts";
import { deviceSettings } from "../../di/device.ts";
import { LANGUAGES } from "../../resources/locales.ts";
import { stringResource } from "../../resources/people/settings/strings.ts";
import { Avatar } from "../shared/avatar.ts";
import { ActionButton } from "../shared/buttons.ts";
import { Card } from "../shared/card.ts";
import { CenterColumn } from "../shared/columns.ts";
import { Icons } from "../shared/icons.ts";
import { ReadingSettings } from "../settings/reading-settings.ts";
import { ErrorNotice } from "../shared/states.ts";
import { rememberMe } from "../shell/locals.ts";
import { Type } from "../theme/theme.ts";
import type { ChangePasswordViewModel } from "./change-password-view-model.ts";
import { PasskeySettings } from "./passkey-settings.ts";
import type { PasskeysViewModel } from "./passkeys-view-model.ts";

/** Brings the picker for times along, so it comes after the rest of the page. */
const AlertFields = lazyComposable(async () => {
  const [{ AlertSettingsFields }, { alerts }] = await Promise.all([import("../settings/alert-settings.ts"), import("../../di/alerts.ts")]);
  return () => AlertSettingsFields({ alerts });
}, { placeholder: () => SkeletonText({ lines: 5 }), error: (_, retry) => ErrorNotice(retry) });

export const SettingsScreen = (password: ChangePasswordViewModel, passkeys: PasskeysViewModel, onSignOut: () => void) => {
  CenterColumn(() => {
    Text(stringResource("settings_title"), { as: "h1", style: Type.page });
    Section(stringResource("settings_account"), () => {
      const me = rememberMe();
      ListItem({
        as: "div", href: `/${me.username}`, modifier: flush, supporting: stringResource("signed_in_as", me.email), leading: () => Avatar(me),
      }, () => Text(me.name, { style: Type.strong }));
      PasswordFields(password);
    });
    Section(stringResource("passkeys"), () => PasskeySettings(passkeys));
    Section(stringResource("settings_appearance"), () => AppearanceChoice());
    Section(stringResource("settings_reading"), () => ReadingSettings({ settings: deviceSettings }));
    Section(stringResource("settings_language"), () => LanguageChoice());
    Section(stringResource("settings_alerts"), () => AlertFields());
    Section(stringResource("settings_device"), () => {
      ListItem({
        as: "div", href: "/settings/permissions", modifier: flush, supporting: stringResource("permissions_hint"),
        leading: () => Icon(Icons.lock, { size: 24, modifier: Modifier.color(Colors.muted) }), trailing: () => Icon(Icons.chevronRight),
      }, () => Text(stringResource("permissions_title"), { style: Type.strong }));
    });
    Section(stringResource("settings_session"), () => {
      Text(stringResource("sign_out_body"), { as: "p", style: Type.body, color: Colors.muted });
      ActionButton({ label: stringResource("sign_out"), icon: Icons.logout, onClick: onSignOut });
    });
  }, 680);
};

/** The padding of a row lies over that of the card, so its text lines up with the title. */
const flush = Modifier.margin({ horizontal: -16 }).width("calc(100% + 32px)");

const Section = (title: string, content: Content) => {
  Card(() => {
    Text(title, { as: "h2", style: Type.section });
    content();
  });
};

const passwordError = (field: "current" | "next" | "repeated", code: FieldErrors[string] | undefined): string | null => {
  if (!code) return null;
  if (code === "required") return stringResource("error_required");
  if (field === "current") return stringResource("error_current_password");
  if (field === "repeated") return stringResource("error_repeated_password");
  return stringResource(code === "too_short" ? "error_too_short" : code === "too_long" ? "error_too_long" : "error_invalid");
};

const PasswordFields = (vm: ChangePasswordViewModel) => {
  const form = vm.form.value;
  const errors = vm.errors.value;
  const notice = vm.notice.value;
  Form({ onSubmit: () => vm.submit(), label: stringResource("change_password"), modifier: Modifier.fillMaxWidth() }, () => {
    Column({ modifier: Modifier.fillMaxWidth().widthIn({ max: 420 }), verticalArrangement: Arrangement.spacedBy(12) }, () => {
      Text(stringResource("change_password"), { as: "h3", style: Type.title });
      SecureTextField({
        revealLabel: stringResource("password_show"), label: stringResource("password_current"), autocomplete: "current-password", maxLength: 200, required: true,
        value: form.current, onValueChange: (current) => vm.edit({ current }), error: passwordError("current", errors.current),
      });
      SecureTextField({
        revealLabel: stringResource("password_show"), label: stringResource("password_next"), autocomplete: "new-password", maxLength: 200, required: true,
        supportingText: stringResource("password_hint"),
        value: form.next, onValueChange: (next) => vm.edit({ next }), error: passwordError("next", errors.next),
      });
      SecureTextField({
        revealLabel: stringResource("password_show"), label: stringResource("password_repeated"), autocomplete: "new-password", maxLength: 200, required: true,
        value: form.repeated, onValueChange: (repeated) => vm.edit({ repeated }), error: passwordError("repeated", errors.repeated),
      });
      const isDone = notice === "password_changed";
      // Good news is only heard in a part that was there before.
      Announcement(isDone ? stringResource(notice) : "");
      if (notice) {
        Text(stringResource(notice), { as: "p", style: Type.body, color: isDone ? Colors.success : Colors.error, modifier: isDone ? undefined : Modifier.attr("role", "alert") });
      }
      Button({ type: "submit", loading: vm.busy.value, loadingLabel: stringResource("saving") }, () => Text(stringResource("change_password")));
    });
  });
};

const MODES = ["system", "light", "dark"] as const satisfies ColorMode[];

const AppearanceChoice = () => {
  const mode = rememberColorMode();
  SingleChoiceSegmentedButtonRow({ label: stringResource("appearance_label"), modifier: Modifier.fillMaxWidth().widthIn({ max: 420 }) }, () => {
    for (const option of MODES) {
      // Without the check mark, so the words still fit on a small phone.
      key(option, () => SegmentedButton({ selected: option === mode, onClick: () => setColorMode(option), icon: () => {}, modifier: Modifier.padding({ horizontal: 6 }) }, () => {
        Text(stringResource(`appearance_${option}`), { fontSize: Type.body.fontSize, lineHeight: 1.2, textAlign: "center" });
      }));
    }
  });
};

/** Shows this page again in the other language, and remembers it for the next visit. */
const LanguageChoice = () => {
  const router = LocalRouter.current;
  const current = rememberLocale();
  const choose = (language: Language) => {
    deviceSettings.change({ language });
    router.navigate(router.href("/settings", language));
  };
  SingleChoiceSegmentedButtonRow({ label: stringResource("settings_language"), modifier: Modifier.fillMaxWidth().widthIn({ max: 420 }) }, () => {
    for (const { locale, name } of LANGUAGES) {
      key(locale, () => SegmentedButton({ selected: locale === current, onClick: () => choose(locale), icon: () => {} }, () =>
        Text(name, { style: Type.body, modifier: Modifier.attr("lang", locale) })));
    }
  });
};
