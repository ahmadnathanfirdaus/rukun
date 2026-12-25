import type { Random } from "../random.ts";

/** Draws one object standing on the origin: x runs both ways from its middle, y is negative upwards, about 600 units large. */
export type Draw = (color: string, random: Random) => string;
