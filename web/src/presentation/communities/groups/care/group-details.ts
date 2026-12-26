import { Arrangement, Box, Column, Form, Modifier, Row, key, rememberFormState, rememberUnsavedChangesBlocker, Rules } from "compose-typescript";
import { Button, ChipGroup, FilterChip, Text, TextArea, TextField } from "compose-typescript/ui";
import type { Group, GroupAccent } from "rukun-contract";
import { GROUP_ACCENTS } from "../../../../domain/communities/groups/group-care.ts";
import { GROUP_LIMITS } from "../../../../domain/communities/groups/group.ts";
import { MIN_NAME } from "../../../../domain/communities/save-result.ts";
import { stringResource } from "../../../../resources/communities/group-care/strings.ts";
import { stringResource as sharedString } from "../../../../resources/communities/strings.ts";
import { ActionButton } from "../../../shared/buttons.ts";
import { errorsFrom } from "../../../shared/domain-rules.ts";
import { Card } from "../../../shared/card.ts";
import { ACCENT_COLORS, GroupTheme } from "../../../theme/group-theme.ts";
import { Type } from "../../../theme/theme.ts";
import { narrowCard } from "../../bands.ts";
import { sayProblem } from "../../field-error.ts";
import { DiscardQuestion, FormProblem } from "../../form-dialog.ts";
import { rememberNotify } from "../../notices.ts";
import type { Details, GroupCareViewModel } from "./group-care-view-model.ts";

/** Name, description, and the color of the group. Leaving with changes asks first. */
export const GroupDetails = (vm: GroupCareViewModel, group: Group) => {
  const notify = rememberNotify();
  const [required, short, long] = [sharedString("error_required"), sharedString("error_too_short"), sharedString("error_too_long")];
  const failed = sharedString("notice_not_saved");
  const form = rememberFormState<Details>({
    initial: { name: group.name, description: group.description, accent: group.accent },
    rules: {
      name: [Rules.required(required), Rules.length({ min: MIN_NAME }, short), Rules.length({ max: GROUP_LIMITS.name }, long)],
      description: Rules.length({ max: GROUP_LIMITS.description }, long),
    },
    onSubmit: async (values) => {
      const problem = await vm.saveDetails(values);
      if (problem === "unavailable") return { errors: { "": failed } };
      if (problem) return { errors: errorsFrom(problem, sayProblem) };
      notify("group_saved");
      return undefined;
    },
  });
  const blocker = rememberUnsavedChangesBlocker(form);

  Card(() => {
    Form({ state: form, label: stringResource("tab_details"), modifier: Modifier.fillMaxWidth() }, () => {
      Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(16) }, () => {
        TextField({ label: stringResource("details_name"), required: true, maxLength: GROUP_LIMITS.name, autocomplete: "off", ...form.field("name") });
        TextArea({ label: stringResource("details_description"), rows: 5, maxLength: GROUP_LIMITS.description, ...form.field("description") });
        AccentChoice(form.values.accent, (accent) => form.set("accent", accent));
        FormProblem(form);
        Row({ wrap: true, horizontalArrangement: Arrangement.spacedBy(8) }, () => {
          Button({ type: "submit", enabled: form.isChanged, loading: form.isSubmitting, loadingLabel: sharedString("saving") }, () => Text(stringResource("details_save")));
          if (form.isChanged) Button({ variant: "text", onClick: () => form.reset() }, () => Text(stringResource("details_reset")));
        });
      });
    });
  }, narrowCard);
  DiscardQuestion(blocker.pending !== null, blocker.stay, blocker.proceed);
};

const AccentChoice = (value: GroupAccent | null, onChange: (accent: GroupAccent | null) => void) => {
  Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(8) }, () => {
    Text(stringResource("details_accent"), { style: Type.strong, modifier: Modifier.attr("aria-hidden", "true") });
    ChipGroup({ label: stringResource("details_accent") }, () => {
      FilterChip({ label: stringResource("accent_none"), selected: value === null, onClick: () => onChange(null) });
      for (const accent of GROUP_ACCENTS) {
        key(accent, () => FilterChip({ label: stringResource(`accent_${accent}`), selected: value === accent, onClick: () => onChange(accent), leadingIcon: () => Swatch(accent) }));
      }
    });
    // The page keeps its old color until this is saved, so what is chosen has to show itself here.
    GroupTheme(value, () => Row({ wrap: true, horizontalArrangement: Arrangement.spacedBy(8), modifier: Modifier.attr("aria-hidden", "true").css({ "pointer-events": "none" }) }, () => {
      ActionButton({ label: stringResource("accent_sample"), tone: "primary", onClick: () => {}, modifier: Modifier.attr("tabindex", -1) });
      ActionButton({ label: stringResource("accent_sample_soft"), tone: "soft", onClick: () => {}, modifier: Modifier.attr("tabindex", -1) });
    }));
  });
};

const Swatch = (accent: GroupAccent) => {
  const { light, dark } = ACCENT_COLORS[accent];
  Box({ modifier: Modifier.size(14).borderRadius("50%").background(`light-dark(${light}, ${dark})`) });
};
