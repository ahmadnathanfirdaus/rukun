const IPV4 = /^(?:::ffff:)?(\d+(?:\.\d+){3})(?::\d+)?$/i;

/**
 * What limits per visitor count by. An IPv6 connection comes with 2^64 addresses of its own, so there it is the network
 * (/64); otherwise every request could use a new address. IPv4 addresses stay as they are, however they are written.
 */
export const clientKey = (address: string): string => {
  const ipv4 = IPV4.exec(address)?.[1];
  if (ipv4 || !address.includes(":")) return ipv4 ?? address;
  const [start, end] = address.split("%")[0].split("::").map((part) => (part ? part.split(":") : []));
  const missing = end ? Math.max(0, 8 - start.length - end.length) : 0;
  const groups = [...start, ...Array<string>(missing).fill("0"), ...(end ?? [])];
  return `${groups.slice(0, 4).map((group) => parseInt(group, 16).toString(16)).join(":")}::/64`;
};
