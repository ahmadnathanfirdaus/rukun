/** Fills "%s" and "%d" in a text from a JSON file, in order. */
export const formatText = (template: string, ...values: (string | number)[]): string => {
  let next = 0;
  return template.replace(/%[sd]/g, () => String(values[next++]));
};
