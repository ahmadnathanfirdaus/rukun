import {
  Alignment, Arrangement, Column, Element, Form, Grid, Link, Modifier, lazyComposable, mutableStateOf, remember, rememberDelayedVisible,
  rememberLocale, rememberViewModel,
} from "compose-typescript";
import { Button, Colors, HorizontalDivider, SecureTextField, Text, TextField } from "compose-typescript/ui";
import { deviceSettings } from "../../di/device.ts";
import { stringResource as common } from "../../resources/common/strings.ts";
import { LOCALES } from "../../resources/locales.ts";
import { stringResource } from "../../resources/auth/strings.ts";
import { ActionButton } from "../shared/buttons.ts";
import { Card } from "../shared/card.ts";
import { Icons } from "../shared/icons.ts";
import { LogoMark } from "../shell/logo.ts";
import { Type } from "../theme/theme.ts";
import { ProblemText } from "./auth-texts.ts";
import { SignInViewModel, type Authenticator } from "./auth-view-models.ts";

/** Brings the calendar along, so it is a download of its own that starts just before the click. */
const RegisterDialog = lazyComposable(() => import("./register-dialog.ts").then((m) => m.RegisterDialog), { error: (_, retry) => RegisterFailed(retry) });

const RegisterFailed = (retry: () => void) => {
  Column({ modifier: Modifier.fillMaxWidth().attr("role", "alert"), horizontalAlignment: Alignment.CenterHorizontally, verticalArrangement: Arrangement.spacedBy(10) }, () => {
    Text(common("load_failed"), { as: "p", style: Type.body });
    ActionButton({ label: common("retry"), onClick: retry });
  });
};

export const SignInScreen = (auth: Authenticator) => {
  const registering = remember(() => mutableStateOf(false));
  const isWaiting = remember(() => mutableStateOf(false));
  const register = async () => {
    isWaiting.value = true;
    await RegisterDialog.preload();
    isWaiting.value = false;
    registering.value = true;
  };

  Column({
    as: "main",
    modifier: Modifier.fillMaxScreen().padding({ horizontal: 16, vertical: 40 }),
    horizontalAlignment: Alignment.CenterHorizontally,
    verticalArrangement: Arrangement.Center,
  }, () => {
    Grid({ columns: { base: 1, lg: "1.2fr 1fr" }, gap: "32px 72px", modifier: Modifier.widthIn({ max: 980 }).css({ "align-items": "center" }) }, () => {
      Welcome();
      Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(20), horizontalAlignment: Alignment.CenterHorizontally }, () => {
        SignInCard(auth, isWaiting.value, () => void register());
        // Here, because this is where people look when the download fails.
        const seen = remember(() => ({ wasOpen: false }));
        seen.wasOpen ||= registering.value;
        if (seen.wasOpen) RegisterDialog(auth, registering.value, () => { registering.value = false; });
        LanguageLink();
      });
    });
  });
};

const Welcome = () => {
  Column({ verticalArrangement: Arrangement.spacedBy(16) }, () => {
    LogoMark(64);
    Text("Rukun", { as: "h1", fontSize: "clamp(2.5rem, 6vw, 3.5rem)", fontWeight: 800, color: Colors.primary });
    Text(stringResource("tagline"), { as: "p", fontSize: "clamp(1.25rem, 2.4vw, 1.625rem)", modifier: Modifier.widthIn({ max: "24ch" }).css({ "line-height": "1.3" }) });
  });
};

const preloadRegister = Modifier.on("pointerenter", RegisterDialog.preload).on("focusin", RegisterDialog.preload);

const SignInCard = (auth: Authenticator, isOpeningRegister: boolean, onRegister: () => void) => {
  const vm = rememberViewModel(() => new SignInViewModel(auth));
  const { form, isBusy } = vm;
  const enteringDemo = vm.isEnteringDemo.value;
  const askingDevice = vm.isAskingDevice.value;
  const isSlow = rememberDelayedVisible(isOpeningRegister).value;

  Card(() => {
    Form({ state: form, label: stringResource("sign_in"), modifier: Modifier.fillMaxWidth() }, () => {
      Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(14) }, () => {
        TextField({
          label: stringResource("email"), type: "email", autocomplete: "username", maxLength: 254, required: true, ...form.field("email"),
        });
        SecureTextField({
          label: stringResource("password"), showLabel: stringResource("password_show"), autocomplete: "current-password", maxLength: 200, required: true,
          ...form.field("password"),
        });
        ProblemText(vm.problem);
        Button({
          type: "submit", enabled: !enteringDemo && !askingDevice, loading: form.isSubmitting, loadingLabel: stringResource("sign_in_busy"),
          modifier: Modifier.fillMaxWidth().css({ "font-size": "1.0625rem" }),
        }, () => Text(stringResource("sign_in")));
      });
    });
    HorizontalDivider({ modifier: Modifier.margin({ vertical: 4 }) });
    Element("div", { modifier: Modifier.fillMaxWidth().css({ display: "grid", gap: "10px" }) }, () => {
      ActionButton({ label: stringResource("passkey"), icon: Icons.lock, enabled: !isBusy || askingDevice, loading: askingDevice, onClick: () => vm.enterWithPasskey() });
      ActionButton({ label: stringResource("demo"), tone: "soft", enabled: !isBusy || enteringDemo, loading: enteringDemo, onClick: () => vm.enterDemo() });
      ActionButton({ label: stringResource("create_account"), loading: isSlow, onClick: onRegister, modifier: preloadRegister });
    });
  }, Modifier.widthIn({ max: 420 }).padding(20));
};

const LanguageLink = () => {
  const other = LOCALES.find((l) => l !== rememberLocale())!;
  Link({ href: "/", locale: other, onClick: () => deviceSettings.change({ language: other }) }, () => Text(stringResource("other_language"), { style: Type.small }));
};
