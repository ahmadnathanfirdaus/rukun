import { Arrangement, Column, Modifier, mutableStateOf, remember } from "compose-typescript";
import { AlertDialog, Colors, Text } from "compose-typescript/ui";
import { rememberLocation } from "compose-typescript/device";
import { rememberPermissionState } from "compose-typescript/permissions";
import { nearestCity } from "../../../domain/places/cities.ts";
import { stringResource as commonString } from "../../../resources/common/strings.ts";
import { stringResource } from "../../../resources/communities/sell/strings.ts";
import { ActionButton } from "../../shared/buttons.ts";
import { CityChoice } from "../../shared/city-choice.ts";
import { Icons } from "../../shared/icons.ts";
import { Type } from "../../theme/theme.ts";

/** The nearest city is precise enough for an item, so a rough and slightly old position will do. */
const ROUGHLY = { maxAgeMillis: 10 * 60_000 };

export interface CityFieldProps {
  value: string;
  onValueChange: (city: string) => void;
  error?: string | null;
  onBlur?: () => void;
}
export const CityField = (p: CityFieldProps) => {
  Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(8) }, () => {
    CityChoice({ ...p, label: stringResource("sell_city"), required: true });
    LocationButton(p.onValueChange);
  });
};

type Problem = "city_location_denied" | "city_location_failed" | "city_none_near";

/** Finds the city on this device. The position itself goes nowhere: only the name of the city ends up in the form. */
const LocationButton = (onFound: (city: string) => void) => {
  const permission = rememberPermissionState("geolocation");
  const position = rememberLocation(ROUGHLY);
  const isExplaining = remember(() => mutableStateOf(false));
  const problem = remember(() => mutableStateOf<Problem | null>(null));
  if (!position.isSupported) return;

  const locate = async () => {
    isExplaining.value = false;
    problem.value = null;
    const place = await position.locate();
    if (!place) {
      problem.value = position.error?.kind === "denied" ? "city_location_denied" : "city_location_failed";
      return;
    }
    const city = nearestCity(place);
    if (city) onFound(city);
    else problem.value = "city_none_near";
  };
  ActionButton({
    label: stringResource("city_use_location"), icon: Icons.pin, loading: position.isLocating,
    onClick: () => {
      if (permission.isGranted) void locate();
      else isExplaining.value = true;
    },
  });
  Text(problem.value ? stringResource(problem.value) : "", { as: "p", style: Type.small, color: Colors.muted, modifier: Modifier.attr("role", "status") });
  AlertDialog({
    open: isExplaining.value, title: stringResource("city_location_title"), text: stringResource("city_location_body"),
    confirmLabel: stringResource("city_use_location"), dismissLabel: commonString("cancel"),
    onConfirm: () => void locate(), onDismissRequest: () => { isExplaining.value = false; },
  });
};
