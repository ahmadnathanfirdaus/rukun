import { CompositionLocalProvider, type Content } from "compose-typescript";
import { LocalLoadingLabels } from "compose-typescript/ui";
import { getString } from "../src/resources/common/strings.ts";
import { renderSignedIn as render } from "./support.ts";

export { settle, summary } from "./support.ts";

const text = (key: "loading" | "load_failed" | "retry" | "empty") => getString("en", key);
const LABELS = { loading: text("loading"), failed: text("load_failed"), retry: text("retry"), empty: text("empty") };

/** Like the app shell, which gives every list its words. */
export const renderSignedIn = (content: Content, url?: string) =>
  render(() => CompositionLocalProvider([LocalLoadingLabels.provides(LABELS)], content), url);

export const buttonIn = (container: ParentNode, label: string) =>
  [...container.querySelectorAll("button")].find((b) => (b.getAttribute("aria-label") ?? b.textContent) === label)!;

/** Code that is downloaded later on, already here, so a test only has to wait for the parts themselves. */
export const loadParts = () => Promise.all([
  import("../src/presentation/communities/home-seams.ts"),
  import("../src/presentation/communities/events/create-event-dialog.ts"),
  import("../src/presentation/communities/events/calendar/event-calendar.ts"),
  import("../src/presentation/communities/groups/create-group-dialog.ts"),
  import("../src/presentation/communities/marketplace/own/own-listings-page.ts"),
  import("../src/presentation/communities/marketplace/photo-order.ts"),
  import("../src/presentation/communities/marketplace/photo-viewer.ts"),
]);

/** Types into a field, or chooses an option. */
export const type = (field: HTMLInputElement | HTMLSelectElement, value: string) => {
  field.value = value;
  field.dispatchEvent(new Event(field.localName === "select" ? "change" : "input", { bubbles: true }));
};
