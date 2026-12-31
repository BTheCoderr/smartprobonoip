import type { AnalyticsEventName } from "./events";
import { safeEventProperties, type IPEvent } from "./event-contract";

const mapping: Partial<Record<AnalyticsEventName, IPEvent>> = {
  learn_started: "ip_learning_started",
  intake_started: "ip_intake_started",
  intake_completed: "ip_intake_completed",
  packet_generated: "ip_packet_generated",
  pdf_downloaded: "ip_packet_downloaded",
  partner_external_link_clicked: "ip_partner_referral_clicked",
  intake_validation_error: "ip_safe_error",
  coach_error: "ip_safe_error",
};

export function toPostHogEvent(name: AnalyticsEventName) {
  if (!Object.prototype.hasOwnProperty.call(mapping, name)) return null;
  const event = mapping[name];
  if (!event) return null;
  // Deliberately do not accept the existing analytics context or metadata.
  return { event, properties: safeEventProperties() };
}
