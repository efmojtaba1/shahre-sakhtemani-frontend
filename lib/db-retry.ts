const RETRYABLE_PRISMA_CODES = new Set([
  "P1001",
  "P1002",
  "P1017",
  "P2024",
]);

export function isRetryableDbError(error: unknown): boolean {
  if (typeof error === "object" && error !== null) {
    const record = error as { code?: string; errorCode?: string };
    const code = record.code ?? record.errorCode;
    if (code && RETRYABLE_PRISMA_CODES.has(code)) return true;
  }

  if (error instanceof Error) {
    const msg = error.message.toLowerCase();
    return (
      msg.includes("can't reach database server") ||
      msg.includes("connection timed out") ||
      msg.includes("econnrefused") ||
      msg.includes("enotfound")
    );
  }

  return false;
}

export async function withDbRetry<T>(fn: () => Promise<T>): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      if (!isRetryableDbError(error) || attempt === 1) throw error;
      await new Promise((resolve) => setTimeout(resolve, 400));
    }
  }
  throw lastError;
}
