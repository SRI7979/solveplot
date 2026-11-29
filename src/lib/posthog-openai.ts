import "server-only";

import { OpenAI as PostHogOpenAI } from "@posthog/ai/openai";
import OpenAI from "openai";

import { getPostHogClient } from "@/lib/posthog-server";

/**
 * Keeps production OpenAI requests observable without making PostHog
 * configuration a prerequisite for the solver or tutor.
 */
type OpenAIOptions = {
  apiKey?: string;
  timeout?: number;
  maxRetries?: number;
};

export function createPostHogOpenAI(options: OpenAIOptions): OpenAI {
  const posthog = getPostHogClient();
  if (!posthog || !options.apiKey) return new OpenAI(options);
  return new PostHogOpenAI({ ...options, apiKey: options.apiKey, posthog }) as unknown as OpenAI;
}
