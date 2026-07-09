/**
 * Basic SSRF guardrails for a worker that fetches arbitrary user-supplied
 * URLs. This blocks the obvious cases (loopback/private IP literals,
 * non-http(s) schemes, cloud metadata endpoints) but can't fully prevent
 * DNS-rebinding style attacks since Workers `fetch` doesn't expose a
 * pre-resolution hook — documented as a known limitation, mitigated by
 * this being a stateless, unauthenticated, read-only fetch-and-parse with
 * no ability to return anything but a normalized recipe shape.
 */
const BLOCKED_HOSTNAMES = new Set(["localhost", "0.0.0.0", "metadata.google.internal"]);

const PRIVATE_IPV4_RANGES: RegExp[] = [
  /^127\./, // loopback
  /^10\./, // RFC1918
  /^172\.(1[6-9]|2\d|3[0-1])\./, // RFC1918
  /^192\.168\./, // RFC1918
  /^169\.254\./, // link-local / cloud metadata (169.254.169.254)
  /^100\.(6[4-9]|[7-9]\d|1[0-1]\d|12[0-7])\./, // carrier-grade NAT
];

export function assertSafeRecipeUrl(rawUrl: string): URL {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new Error("Not a valid URL");
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("Only http(s) URLs are allowed");
  }

  const hostname = url.hostname.toLowerCase();
  if (BLOCKED_HOSTNAMES.has(hostname)) {
    throw new Error("This host is not allowed");
  }
  if (hostname === "::1" || hostname.startsWith("fc") || hostname.startsWith("fd")) {
    throw new Error("This host is not allowed");
  }
  if (PRIVATE_IPV4_RANGES.some((re) => re.test(hostname))) {
    throw new Error("This host is not allowed");
  }

  return url;
}
