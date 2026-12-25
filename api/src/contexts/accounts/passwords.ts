export const hashPassword = (password: string): Promise<string> => Bun.password.hash(password, "argon2id");

/** Matches no password. Checked when an email is unknown, so that answer takes as long as a wrong password. */
const decoyHash = hashPassword(crypto.randomUUID());

export const verifyPassword = async (password: string, hash: string | null): Promise<boolean> => {
  const matches = await Bun.password.verify(password, hash ?? (await decoyHash));
  return matches && hash !== null;
};
