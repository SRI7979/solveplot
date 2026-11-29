import "server-only";

import { PostHog } from "posthog-node";

let client: PostHog | null = null;

export function getPostHogClient() {
  const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
  const host = process.env.NEXT_PUBLIC_POSTHOG_HOST;

  if (!token || !host) {
    if (process.env.NODE_ENV !== "production") {
      const missingVariable = token
        ? "NEXT_PUBLIC_POSTHOG_HOST"
        : "NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN";
      console.warn(
        `${missingVariable} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${missingVariable} is configured`,
      );
    }
    return null;
  }

  client ??= new PostHog(token, {
    host,
    privacyMode: false,
    enableExceptionAutocapture: true,
    flushAt: 1,
    flushInterval: 0,
    requestTimeout: 2_000,
    fetchRetryCount: 0,
  });
  return client;
}

export async function flushPostHog() {
  try {
    await getPostHogClient()?.flush().catch(() => {});
  } catch {
    // Analytics delivery must not interrupt the request that produced it.
  }
}

export async function captureAccountCreated(distinctId: string) {
  try {
    const posthog = getPostHogClient();
    if (!posthog) return;

    posthog.capture({
      distinctId,
      event: "account_created",
      properties: { signup_method: "email" },
    });
    await posthog.flush().catch(() => {});
  } catch {
    // Analytics must not interrupt account creation.
  }
}
