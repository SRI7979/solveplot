export const SOLVER_OFFLINE_MESSAGE =
  "You’re offline. Your question is still here. Reconnect, then choose Try again.";

/** Keep useful server errors, but translate browser-specific connection failures. */
export function solverRequestError(cause: unknown, online: boolean): string {
  if (!online) return SOLVER_OFFLINE_MESSAGE;
  if (cause instanceof TypeError && /fetch|network|load failed|connection|terminated/i.test(cause.message)) {
    return "The connection was interrupted. Your question is still here. Check your connection, then choose Try again.";
  }
  return cause instanceof Error
    ? cause.message
    : "Could not connect to the solver. Your question is still here. Please try again.";
}
