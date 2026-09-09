export function mutationErrorMessage(
  err: unknown,
  fallback: string,
  timeoutMessage: string
): string {
  if (err instanceof Error) {
    if (err.message === "REQUEST_TIMEOUT") return timeoutMessage;
    return err.message;
  }
  return fallback;
}
