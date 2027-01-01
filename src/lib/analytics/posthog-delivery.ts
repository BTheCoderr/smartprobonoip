import { createHmac } from "node:crypto";
import type { AnalyticsEventName } from "./events";
import { toPostHogEvent } from "./posthog-event-map";
import { consentId } from "./posthog-consent";

type Settings = {
  enabled?: string;
  key?: string;
  secret?: string;
  choice?: string;
  preview?: boolean;
};

export async function deliver(name: AnalyticsEventName, settings: Settings, send = fetch) {
  const id = consentId(settings.choice);
  const mapped = toPostHogEvent(name);
  if (settings.enabled !== "true" || !id || !mapped) return "skipped";
  const { key, secret } = settings;
  if (!key?.trim() || !secret || secret.trim().length < 32) return "unconfigured";

  try {
    const distinctId = "smartprobono_ip:" + createHmac("sha256", secret).update(id).digest("hex");
    const response = await send("https://us.i.posthog.com/capture/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: key,
        event: mapped.event,
        properties: {
          ...mapped.properties,
          environment: settings.preview ? "preview" : "production",
          distinct_id: distinctId,
          $process_person_profile: false,
          $geoip_disable: true,
        },
      }),
      signal: AbortSignal.timeout(750),
      redirect: "error",
      cache: "no-store",
    });
    return response.ok ? "accepted" : "http_" + response.status;
  } catch {
    return "network_failure";
  }
}
