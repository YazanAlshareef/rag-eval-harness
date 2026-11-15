// Retry on rate limits (429) and server errors (5xx); anything else is a real bug, so it throws at once.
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
      if (i >= tries || (status !== 429 && status < 500)) throw e;
      await sleep(1000 * 2 ** i);
    }
  }
}
