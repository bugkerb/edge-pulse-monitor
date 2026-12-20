const PRIVATE_HOST_PATTERNS = [
  /^localhost$/i,
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[01])\./,
  /^169\.254\./,
  /^0\./,
  /^\[?::1\]?$/i,
  /^\[?fe80:/i,
  /^\[?fc00:/i,
  /^\[?fd00:/i,
  /\.local$/i,
  /\.internal$/i
];

/**
 * Validate that a target URL is a public HTTP(S) URL safe to probe from the edge.
 * @param {string} rawUrl
 * @returns {URL}
 */
export function validatePublicHttpUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") {
    throw new Error("URL is required");
  }
  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error("Invalid URL format");
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Only http:// and https:// URLs are supported");
  }
  const host = parsed.hostname.toLowerCase();
  if (PRIVATE_HOST_PATTERNS.some((re) => re.test(host))) {
    throw new Error("Private or loopback addresses are blocked");
  }
  return parsed;
}

/**
 * Perform a single HTTP uptime & latency check.
 * @param {string} targetUrl
 * @param {object} [options]
 * @param {number} [options.expectedStatus=200]
 * @param {number} [options.timeoutMs=8000]
 * @param {typeof fetch} [options.fetchFn=fetch]
 * @param {() => number} [options.nowFn=Date.now]
 */
export async function checkEndpoint(targetUrl, options = {}) {
  const {
    expectedStatus = 200,
    timeoutMs = 8000,
    fetchFn = fetch,
    nowFn = Date.now
  } = options;

  const url = validatePublicHttpUrl(targetUrl);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const startedAt = nowFn();

  try {
    const response = await fetchFn(url.toString(), {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "User-Agent": "EdgePulse-Lite/1.0 (+https://github.com/bugkerb/edge-pulse-monitor)"
      }
    });
    const latencyMs = Math.max(0, nowFn() - startedAt);
    const ok = response.status === expectedStatus;
    return {
      url: url.toString(),
      finalUrl: response.url || url.toString(),
      ok,
      status: response.status,
      expectedStatus,
      latencyMs,
      checkedAt: new Date(nowFn()).toISOString(),
      error: ok ? null : `Unexpected status ${response.status} (expected ${expectedStatus})`
    };
  } catch (err) {
    const latencyMs = Math.max(0, nowFn() - startedAt);
    return {
      url: url.toString(),
      finalUrl: url.toString(),
      ok: false,
      status: 0,
      expectedStatus,
      latencyMs,
      checkedAt: new Date(nowFn()).toISOString(),
      error: err?.name === "AbortError" ? `Timeout after ${timeoutMs}ms` : (err?.message || "Request failed")
    };
  } finally {
    clearTimeout(timer);
  }
}
