import { SearchableSelect } from "compose-typescript/ui";
import { CITY_NAMES } from "../../domain/places/cities.ts";

export interface CityChoiceProps {
  label: string;
  /** Empty for none. */
  value: string;
  onValueChange: (city: string) => void;
  name?: string;
  required?: boolean;
  error?: string | null;
  onBlur?: () => void;
  placeholder?: string;
}
/** One of the cities Rukun knows. Somebody who wrote another place earlier keeps it. */
export const CityChoice = ({ value, onValueChange, required, ...p }: CityChoiceProps) => {
  const names = value && !CITY_NAMES.includes(value) ? [value, ...CITY_NAMES] : CITY_NAMES;
  SearchableSelect({ ...p, required, clearable: !required, value: value || null, onValueChange: (city) => onValueChange(city ?? ""), options: names.map((name) => ({ id: name, label: name })) });
};
