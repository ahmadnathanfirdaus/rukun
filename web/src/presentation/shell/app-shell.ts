import { CompositionLocalProvider, DisposableEffect, lazyComposable, type Content } from "compose-typescript";
import { NavigationProgress, Scaffold, ScaffoldDefaults, SnackbarHost } from "compose-typescript/ui";
import { rememberPageVisibility } from "compose-typescript/device";
import type { Me } from "rukun-contract";
import { realtime } from "../../di/network.ts";
import { session } from "../../di/session.ts";
import { stringResource as commonString } from "../../resources/common/strings.ts";
import { stringResource } from "../../resources/shell/strings.ts";
import { ChatDock } from "../messages/seams.ts";
import { OfflineScreen } from "../notifications/offline-screen.ts";
import { LoadingTexts } from "../shared/loading-texts.ts";
import { BOTTOM_BAR_HEIGHT, HEADER_HEIGHT } from "../theme/theme.ts";
import { AppHeader, BottomTabs } from "./app-header.ts";
import { ConnectingScreen } from "./connection-screens.ts";
import { LocalMe, messages } from "./locals.ts";

/** Most visits start signed in, and then none of this is needed. */
const SignInScreen = lazyComposable(() => import("../auth/sign-in-screen.ts").then((m) => m.SignInScreen), { placeholder: () => ConnectingScreen() });

/** Decides what to show for the current session. Every page below it can rely on rememberMe(). */
export const AppShell = (page: Content) => {
  DisposableEffect(true, () => session.check());
  const me = session.me.value;
  const status = session.status.value;

  LoadingTexts(() => {
    if (me) return SignedInFrame(me, page);
    if (status === "signed_out") SignInScreen(session);
    else if (status === "unreachable") OfflineScreen(() => session.check());
    else ConnectingScreen();
    SnackbarHost(messages);
  });
};

const SignedInFrame = (me: Me, page: Content) => {
  CompositionLocalProvider([LocalMe.provides(me)], () => {
    NavigationProgress({ label: commonString("loading") });
    Scaffold({
      topBar: () => AppHeader(me), topBarHeight: HEADER_HEIGHT,
      bottomBar: BottomTabs, bottomBarHeight: BOTTOM_BAR_HEIGHT,
      sidePlacement: "belowTopBar", skipLinkLabel: stringResource("skip_to_content"), contentId: "main",
      snackbarHost: () => SnackbarHost(messages, { modifier: ScaffoldDefaults.snackbar }),
    }, page);
    ChatDock();
    VisibilityReport();
  });
};

/** The server only sends push notifications to people who are not looking at Rukun. */
const VisibilityReport = () => {
  const { isVisible } = rememberPageVisibility();
  const isConnected = realtime.isConnected.value;
  DisposableEffect(isVisible, isConnected, () => {
    if (isConnected) realtime.send({ type: "visibility", isVisible });
  });
};
