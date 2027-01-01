import "server-only";
import { cookies, headers } from "next/headers";
import { after } from "next/server";
import type { AnalyticsEventName } from "./events";
import { consentCookie, consentId } from "./posthog-consent";
import { deliver } from "./posthog-delivery";

export async function capturePostHogEvent(name: AnalyticsEventName): Promise<void> {
  const enabled = process.env.POSTHOG_ANALYTICS_ENABLED;
  if (enabled !== "true" && enabled !== "preview") return;
  try {
    const choice = (await cookies()).get(consentCookie)?.value;
    if (!consentId(choice)) return;
    const h = await headers();
    if (h.get("sec-gpc") === "1" || h.get("dnt") === "1") return;
    after(async () => {
      const result = await deliver(name, {
        enabled: "true", choice,
        key: process.env.POSTHOG_PROJECT_TOKEN,
        secret: process.env.POSTHOG_ID_SECRET,
        preview: enabled === "preview",
      });
      if (result !== "skipped" && result !== "accepted") {
        console.warn("IP analytics delivery failed", result);
      }
    });
  } catch {
    // Outside a supported request scope, skip collection.
  }
}
