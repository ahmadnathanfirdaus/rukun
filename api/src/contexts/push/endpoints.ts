const MAX_LENGTH = 2000;

const matches = (host: string, pattern: string): boolean =>
  pattern.startsWith("*.") ? host.endsWith(pattern.slice(1)) && host.length > pattern.length - 1 : host === pattern;

/**
 * The address in its usual spelling, or null. Subscriptions come from browsers, so anyone can send any address.
 * Only known push services are allowed; otherwise the server could be told to knock on doors inside its own network.
 */
export const parseEndpoint = (value: unknown, hosts: readonly string[]): string | null => {
  if (typeof value !== "string" || value.length > MAX_LENGTH || !URL.canParse(value)) return null;
  const url = new URL(value);
  if (url.protocol !== "https:" || url.port || url.username || url.password || url.hash) return null;
  return hosts.some((pattern) => matches(url.hostname, pattern)) ? url.href : null;
};
