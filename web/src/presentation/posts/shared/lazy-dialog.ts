import {
  Alignment, Box, CompositionLocalProvider, Modifier, Row, compositionLocalOf, lazyComposable, remember, rememberDelayedVisible,
  type LazyComposable,
} from "compose-typescript";
import { CircularProgressIndicator, Colors, Text } from "compose-typescript/ui";
import { stringResource } from "../../../resources/common/strings.ts";
import { ActionButton, RoundButton } from "../../shared/buttons.ts";
import { Icons } from "../../shared/icons.ts";
import { Tones, Type } from "../../theme/theme.ts";

export interface LazyDialogProps {
  open: boolean;
  onClose: () => void;
  /** Someone may open it any moment. It is then downloaded and put on the page, still closed. */
  isExpected?: boolean;
}
const LocalDialog = compositionLocalOf<LazyDialogProps>(() => ({ open: false, onClose: () => {} }));

/**
 * A dialog whose code is downloaded when it is first opened. It stays on the page after that, so it can fade out.
 * Preload it with preloadOnIntent() on the button that opens it.
 */
export const lazyDialog = <P extends LazyDialogProps>(load: () => Promise<(p: P) => void>): LazyComposable<[P]> => {
  const Loaded = lazyComposable<[P]>(load, {
    placeholder: (p) => { if (p.open) Opening(); },
    error: (_, retry) => OpeningFailed(retry),
  });
  const LazyDialog = (p: P) => {
    const wanted = remember(() => ({ value: false }));
    if (p.open || p.isExpected) wanted.value = true;
    if (wanted.value) CompositionLocalProvider([LocalDialog.provides(p)], () => Loaded(p));
  };
  return Object.assign(LazyDialog, { preload: () => Loaded.preload() });
};

const onTop = Modifier.position("fixed").zIndex(1000);

const Opening = () => {
  if (!rememberDelayedVisible(true).value) return;
  Box({ modifier: onTop.css({ inset: "0", "pointer-events": "none" }), contentAlignment: Alignment.Center }, () => {
    Box({ modifier: Modifier.size(56).borderRadius("50%").background(Colors.surface).shadow(Tones.popup), contentAlignment: Alignment.Center }, () =>
      CircularProgressIndicator({ label: stringResource("loading"), size: 28 }));
  });
};

const OpeningFailed = (retry: () => void) => {
  const { open, onClose } = LocalDialog.current;
  if (!open) return;
  Row({
    modifier: onTop.css({ inset: "auto 12px calc(var(--k-bottom-bar-height, 0px) + 16px)", margin: "0 auto", gap: "8px" }).widthIn({ max: 440 }).padding(12)
      .borderRadius(8).background(Colors.surface).shadow(Tones.popup).attr("role", "alert"),
    verticalAlignment: Alignment.CenterVertically,
  }, () => {
    Text(stringResource("load_failed"), { style: Type.body, modifier: Modifier.weight(1) });
    ActionButton({ label: stringResource("retry"), onClick: retry });
    RoundButton({ label: stringResource("close"), icon: Icons.close, size: 36, onClick: onClose });
  });
};
