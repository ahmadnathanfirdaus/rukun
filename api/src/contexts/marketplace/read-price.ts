import type { createReader } from "../../shared/validation.ts";

const MAX_PRICE = 100_000_000_000;

/** Whole rupiah; 0 means free. */
export const readPrice = (input: ReturnType<typeof createReader>): number => {
  const price = input.raw("price");
  if (price == null) input.fail("price", "required");
  else if (!Number.isInteger(price) || (price as number) < 0 || (price as number) > MAX_PRICE) input.fail("price", "invalid");
  return price as number;
};
