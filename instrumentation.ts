import { OTLPLogExporter } from "@opentelemetry/exporter-logs-otlp-http";
import { resourceFromAttributes } from "@opentelemetry/resources";
import { BatchLogRecordProcessor, LoggerProvider } from "@opentelemetry/sdk-logs";

const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
const host = process.env.NEXT_PUBLIC_POSTHOG_HOST;
const configured = Boolean(token && host);

if (!configured && process.env.NODE_ENV !== "production") {
  const missingVariable = token
    ? "NEXT_PUBLIC_POSTHOG_HOST"
    : "NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN";
  console.warn(
    `${missingVariable} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${missingVariable} is configured`,
  );
}

/**
 * This provider is intentionally used only by src/lib/posthog-logs.ts. It does
 * not attach to the app's existing console or telemetry loggers, so only log
 * records added for PostHog leave this process.
 */
export const posthogLoggerProvider = new LoggerProvider({
  resource: resourceFromAttributes({ "service.name": "solveplot" }),
  processors: configured
    ? [
        new BatchLogRecordProcessor({
          exporter: new OTLPLogExporter({
            url: `${host}/i/v1/logs`,
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          }),
        }),
      ]
    : [],
});

export function register() {
  // Next.js 16 enables this hook automatically. The provider is deliberately
  // not installed as a global provider; dedicated application logs use it directly.
  if (process.env.NEXT_RUNTIME === "nodejs") void posthogLoggerProvider;
}
