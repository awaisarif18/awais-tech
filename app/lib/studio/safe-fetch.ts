import "server-only";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

/* For requests to addresses people type: never let them reach the server's own network. */

export class UnsafeAddressError extends Error {}

export function privateAddress(address: string): boolean {
  if (isIP(address) === 6) {
    const lower = address.toLowerCase();
    const mapped = lower.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/)?.[1];
    if (mapped) return privateAddress(mapped);
    // "::" covers localhost and IPv4 addresses written in hex; 64:ff9b and 2002 wrap IPv4 ones too.
    return lower.startsWith("::") || /^(fc|fd|fe[89a-f]|ff)/.test(lower) || /^(64:ff9b|2002|2001:db8|100):/.test(lower);
  }
  const [a, b] = address.split(".").map(Number);
  return a === 0 || a === 10 || a === 127 || a >= 224 ||
    (a === 100 && b >= 64 && b <= 127) || // carrier-grade NAT, which Tailscale uses
    (a === 169 && b === 254) || // link-local, including the cloud metadata service
    (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 192 && b === 0) || (a === 198 && (b === 18 || b === 19));
}

/** The address to connect to. Connect to exactly this one, so DNS can't change after the check. */
export async function safeLookup(host: string) {
  const hostname = host.replace(/^\[|\]$/g, "");
  if (isIP(hostname)) {
    if (privateAddress(hostname)) throw new UnsafeAddressError("blocked address");
    return { address: hostname, family: isIP(hostname) };
  }
  const results = await lookup(hostname, { all: true });
  if (!results.length || results.some((result) => privateAddress(result.address))) throw new UnsafeAddressError("blocked address");
  return results[0];
}

/** The `lookup` option for http(s).request that always answers with an address already checked. */
export function fixedLookup(resolved: { address: string; family: number }) {
  return ((_host: string, options: { all?: boolean }, callback: (...args: unknown[]) => void) => {
    if (options.all) callback(null, [resolved]);
    else callback(null, resolved.address, resolved.family);
  }) as never;
}
