// Retry rate limits (429), server errors (5xx) and dropped or timed-out connections (no HTTP status,
// a transient network error code). Anything else is a real bug or a bad request, so it throws at once.
const TRANSIENT_CODES = new Set([
  "ECONNRESET",
  "ECONNREFUSED",
  "ETIMEDOUT",
  "EPIPE",
  "EAI_AGAIN",
  "UND_ERR_SOCKET",
  "UND_ERR_CONNECT_TIMEOUT",
  "UND_ERR_HEADERS_TIMEOUT",
  "UND_ERR_BODY_TIMEOUT",
]);

// fetch() wraps the socket error: TypeError("fetch failed") with the code on .cause
export function isTransientNetworkError(e: unknown): boolean {
  for (let cur = e, depth = 0; cur && depth < 4; cur = (cur as { cause?: unknown }).cause, depth++) {
    const code = (cur as { code?: unknown }).code;
    if (typeof code === "string" && TRANSIENT_CODES.has(code)) return true;
    if ((cur as { name?: unknown }).name === "TimeoutError") return true; // AbortSignal.timeout()
  }
  return false;
}

export async function withRetry<T>(
  fn: () => Promise<T>,
  tries = 4,
  sleep: (ms: number) => Promise<void> = (ms) => new Promise((r) => setTimeout(r, ms)),
): Promise<T> {
  for (let i = 1; ; i++) {
    try {
      return await fn();
    } catch (e) {
      const status = (e as { status?: number }).status ?? 0;
      const retryable = status === 429 || status >= 500 || (status === 0 && isTransientNetworkError(e));
      if (i >= tries || !retryable) throw e;
      await sleep(1000 * 2 ** i);
    }
  }
}
