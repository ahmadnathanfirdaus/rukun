/** Without 0, 1, I, L, and O, which look alike when somebody reads a code out or copies it by hand. */
const LETTERS = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
export const CODE_LENGTH = 8;

export const createFriendCode = (): string => {
  let code = "";
  while (code.length < CODE_LENGTH) {
    // Bytes that would make the first letters likelier are drawn again.
    for (const byte of crypto.getRandomValues(new Uint8Array(CODE_LENGTH))) {
      if (byte < 256 - (256 % LETTERS.length) && code.length < CODE_LENGTH) code += LETTERS[byte % LETTERS.length];
    }
  }
  return code;
};

/** As stored, or null when this cannot be a code. People may type spaces, dashes, and small letters. */
export const parseFriendCode = (text: string): string | null => {
  const code = text.slice(0, 40).replace(/[\s-]/g, "").toUpperCase();
  return code.length === CODE_LENGTH && [...code].every((letter) => LETTERS.includes(letter)) ? code : null;
};
