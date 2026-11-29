import "server-only";

import { posthogLoggerProvider } from "../../instrumentation";

const logger = posthogLoggerProvider.getLogger("solveplot.posthog");

type SolverLogAttributes = {
  outcome?: string;
  cached?: boolean;
  input_kind?: "image" | "text";
  model_calls?: number;
  stage?: string;
  reason?: string;
  duration_ms: number;
};

/** Emits only purpose-built application outcome logs to the PostHog OTel exporter. */
export function logSolverRequest(attributes: SolverLogAttributes) {
  logger.emit({
    body: attributes.outcome === "failed" ? "Solver request failed" : "Solver request completed",
    severityText: attributes.outcome === "failed" ? "ERROR" : "INFO",
    attributes: { route: "/api/solve", ...attributes },
  });
}

/** Emits only purpose-built application outcome logs to the PostHog OTel exporter. */
export function logTutorRequest(attributes: Omit<SolverLogAttributes, "input_kind" | "cached" | "model_calls">) {
  logger.emit({
    body: attributes.outcome === "failed" ? "Tutor request failed" : "Tutor request completed",
    severityText: attributes.outcome === "failed" ? "ERROR" : "INFO",
    attributes: { route: "/api/tutor", ...attributes },
  });
}

/** Route handlers schedule this after the response so delivery never delays it. */
export async function flushPostHogLogs() {
  try {
    await posthogLoggerProvider.forceFlush();
  } catch {
    // Log delivery must not interrupt the request that produced it.
  }
}
