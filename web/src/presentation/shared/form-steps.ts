import {
  Arrangement, Column, DisposableEffect, Modifier, Row, flushSync, mutableStateOf, rememberElementRef, rememberSaveable, type FormState,
} from "compose-typescript";
import { Button, Stepper, Text } from "compose-typescript/ui";
import { stringResource } from "../../resources/fields/strings.ts";

export interface FormStep {
  id: string;
  label: string;
  /** Names of the fields that are asked for here. */
  fields: readonly string[];
  optional?: boolean;
  content: () => void;
}
export interface FormStepsProps {
  /** What the steps are for. */
  label: string;
  form: FormState<any, any>;
  steps: readonly FormStep[];
  submitLabel: string;
  submittingLabel: string;
  /** false holds the last button back, e.g. while photos are on their way. */
  canSubmit?: boolean;
}

/** A long form in parts. Going on checks the fields of this part; going back is always possible. Inside of Form({ state }). */
export const FormSteps = ({ label, form, steps, submitLabel, submittingLabel, canSubmit = true }: FormStepsProps) => {
  const at = rememberSaveable(() => mutableStateOf(0));
  const body = rememberElementRef();
  const { errors } = form;
  const hasError = (step: FormStep) => step.fields.some((field) => errors[field]);
  const isLast = at.value === steps.length - 1;

  const go = (index: number) => {
    at.value = index;
    flushSync();
    body.current?.querySelector<HTMLElement>("input, textarea, select, button")?.focus();
  };
  const next = () => {
    for (const field of steps[at.value]!.fields) form.leave(field);
    flushSync();
    const wrong = body.current?.querySelector<HTMLElement>("[aria-invalid=true]");
    if (steps[at.value]!.fields.some((field) => form.errors[field])) wrong?.focus();
    else go(at.value + 1);
  };

  // What the server refuses can be on a page that is not open anymore.
  const wrongBefore = isLast && !hasError(steps[at.value]!) ? steps.findIndex(hasError) : -1;
  DisposableEffect(wrongBefore, () => { if (wrongBefore >= 0) go(wrongBefore); });
  /** Enter would send a form that is not complete yet. */
  const onKeyDown = (e: KeyboardEvent) => {
    const field = e.target as HTMLElement;
    if (e.key !== "Enter" || e.defaultPrevented || e.isComposing || isLast || field.localName !== "input" || field.role === "combobox") return;
    e.preventDefault();
    next();
  };

  Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(16) }, () => {
    Stepper({
      label, current: at.value, onStepClick: go,
      steps: steps.map((step) => ({ id: step.id, label: step.label, optional: step.optional, ...(hasError(step) && { status: "error" as const }) })),
    });
    Column({ modifier: Modifier.fillMaxWidth().ref(body).on("keydown", onKeyDown), verticalArrangement: Arrangement.spacedBy(16) }, () => steps[at.value]!.content());
    Row({ modifier: Modifier.fillMaxWidth(), horizontalArrangement: Arrangement.spacedBy(8) }, () => {
      if (at.value > 0) Button({ variant: "text", onClick: () => go(at.value - 1) }, () => Text(stringResource("back")));
      // Two buttons and not one that changes: a second press on "Continue" must not send the form.
      if (isLast) Button({ type: "submit", enabled: canSubmit, loading: form.isSubmitting, loadingLabel: submittingLabel, modifier: Modifier.weight(1) }, () => Text(submitLabel));
      else Button({ onClick: next, modifier: Modifier.weight(1) }, () => Text(stringResource("next")));
    });
  });
};
