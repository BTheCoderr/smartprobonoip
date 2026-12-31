import "server-only";
import { createHmac } from "node:crypto";
import type { AnalyticsEventName } from "./events";
import { toPostHogEvent } from "./posthog-event-map";

/** Explicit deployment opt-in. No browser SDK, URLs, raw IDs or metadata. */
export async function capturePostHogEvent(name: AnalyticsEventName, anonymousId?: string | null): Promise<void> {
  if (process.env.POSTHOG_ANALYTICS_ENABLED !== "true") return;
  const key = process.env.POSTHOG_PROJECT_TOKEN;
  const salt = process.env.POSTHOG_ID_SECRET;
  if (!key || !salt) {
    if (process.env.NODE_ENV !== "production") console.warn("POSTHOG_PROJECT_TOKEN or POSTHOG_ID_SECRET variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once configured");
    return;
  }
  const mapped = toPostHogEvent(name);
  if (!mapped || !anonymousId || anonymousId.length > 128) return;
  try {
    const distinctId = "smartprobono_ip:" + createHmac("sha256", salt).update(anonymousId).digest("hex");
    await fetch("https://us.i.posthog.com/capture/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: key,
        event: mapped.event,
        properties: { ...mapped.properties, distinct_id: distinctId, $process_person_profile: false, $geoip_disable: true },
      }),
      signal: AbortSignal.timeout(750),
      redirect: "error",
      cache: "no-store",
    });
  } catch {
    // Analytics must never block the core flow.
  }
}
