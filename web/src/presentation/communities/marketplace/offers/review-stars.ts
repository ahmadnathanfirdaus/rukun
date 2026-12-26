import { Arrangement, Column, Modifier } from "compose-typescript";
import { Rating, Text } from "compose-typescript/ui";
import type { Review } from "rukun-contract";
import { stringResource } from "../../../../resources/communities/offers/strings.ts";
import { Type } from "../../../theme/theme.ts";

/** What the buyer thought of the sale. */
export const ReviewStars = ({ stars, text }: Review) => {
  Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(6) }, () => {
    Rating({ label: stringResource("review_given"), value: stars, size: 20, valueText: (value, max) => stringResource("stars_of", value, max) });
    if (text) Text(`“${text}”`, { as: "p", style: Type.body });
  });
};
