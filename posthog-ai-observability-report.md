# PostHog AI Observability setup

## Status

**Wired and build-verified; awaiting runtime ingestion verification.** The project already had the supported OpenAI wrapper instrumentation in place, so no application source, dependency, or environment changes were necessary. I added the required AI Observability run record at `.posthog-wizard-cache/.posthog-ai.json`.

## Integration

- **Variant:** OpenAI (Node), selected because `package.json` declares the `openai` Node SDK and the application makes direct OpenAI Responses API calls.
- **Packages:** `@posthog/ai` and `posthog-node` are already declared in `package.json`; no install or version change was needed.
- **Wrapper:** `src/lib/posthog-openai.ts` constructs `@posthog/ai/openai` with the existing server-side PostHog client, while retaining the standard OpenAI client when PostHog or OpenAI configuration is unavailable.
- **LLM call sites:** Solver calls in `src/lib/solve-pipeline.ts` and tutor calls in `src/lib/tutor.ts` use the wrapper's `responses.create` method.
- **Session:** No durable conversation/thread field is available at these call sites, so `$ai_session_id` is scoped to the process run (`desmo-process-${process.pid}`), as prescribed for an app without a conversation identifier.
- **Trace:** Each solve or tutor request creates a UUID diagnostic ID and passes it as `posthogTraceId`. Multiple model calls made during the same request therefore share one trace.
- **Person:** Authenticated account IDs are passed as `posthogDistinctId`; no user identity is invented for anonymous traffic.
- **Tools:** The OpenAI requests do not register a `tools` argument or dispatch tool calls, so no `$ai_span` tool captures are required.
- **Delivery:** The existing server PostHog client is configured for short-lived handlers and is flushed in each handler's `finally` path.

## Configuration

`NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN`, `NEXT_PUBLIC_POSTHOG_HOST`, and `OPENAI_API_KEY` are already configured in the project's environment files. The application continues to read them only from environment variables; no credentials were written to source.

## Verify in PostHog

1. Sign in and submit a problem through the Solve experience, which sends `POST /api/solve` and can make several model calls in one request.
2. In PostHog, open **AI Observability → Traces** and inspect the newest trace.
3. Confirm that all solver generations from that request share the same trace ID and are attributed to the signed-in account.
4. Submit a second request in the same running server process to confirm both traces are grouped under the process-scoped AI session.
5. Open the Tutor experience to trigger `POST /api/tutor` and confirm its single model generation has a distinct trace with the same authenticated-person attribution.

## Verification result

- `npm run build` completed successfully, including production compilation and TypeScript validation.
- `npm run typecheck` completed successfully after the build regenerated the Next.js type artifacts.
- Runtime ingestion remains to be confirmed by triggering the Solve or Tutor path above and inspecting the resulting AI Observability trace. No model request was made during setup.

## Privacy mode

Privacy mode is **off** through the existing `privacyMode: false` setting in `src/lib/posthog-server.ts`. As a result, the SDK can capture AI prompt input and completion output for wrapped OpenAI requests, together with model, token, latency, and cost metadata.

Enable `privacyMode: true` in that PostHog client before sending prompts or completions that must not be stored in PostHog. A request can instead opt in selectively with `posthogPrivacyMode: true` at the OpenAI call site. Privacy mode excludes SDK-captured `$ai_input` and `$ai_output_choices`; it does not remove arbitrary custom properties, manually captured payloads, or events already stored. See [AI Observability privacy mode](https://posthog.com/docs/ai-observability/privacy-mode).
