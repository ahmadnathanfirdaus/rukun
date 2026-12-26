import type { QrScannerLabels } from "compose-typescript/ui/qr";
import { stringResource } from "../../../resources/people/code/scanner/strings.ts";

/** Every word of the scanner, in the language of the page. */
export const rememberScannerLabels = (): QrScannerLabels => ({
  scanner: stringResource("scanner"), picture: stringResource("picture"), intro: stringResource("intro"), start: stringResource("start"), retry: stringResource("retry"),
  starting: stringResource("starting"), aim: stringResource("aim"), hint: stringResource("hint"), found: stringResource("found"), paused: stringResource("paused"),
  resume: stringResource("resume"), light: stringResource("light"), otherCamera: stringResource("other_camera"), cameras: stringResource("cameras"), zoom: stringResource("zoom"),
  chooseImage: stringResource("choose_image"), readingImage: stringResource("reading_image"), noCodeInImage: stringResource("no_code_in_image"),
  imageNotReadable: stringResource("image_not_readable"), close: stringResource("close"),
  error: {
    denied: stringResource("error_denied"), "not-found": stringResource("error_not_found"), "in-use": stringResource("error_in_use"), insecure: stringResource("error_insecure"),
    unsupported: stringResource("error_unsupported"), timeout: stringResource("error_not_started"), unknown: stringResource("error_not_started"),
  },
});
