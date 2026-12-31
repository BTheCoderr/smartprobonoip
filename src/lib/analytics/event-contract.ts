/** Explicit allowlist for SmartProBonoIP analytics. No user-entered text. */
export const ANALYTICS_PRODUCT = "smartprobono_ip" as const;

export const IP_EVENTS = [
  "ip_learning_started",
  "ip_intake_started",
  "ip_intake_completed",
  "ip_packet_generated",
  "ip_packet_downloaded",
  "ip_partner_referral_clicked",
  "ip_safe_error",
] as const;

export type IPEvent = (typeof IP_EVENTS)[number];
const paths = ["patent", "trademark", "copyright", "trade_secret", "unsure"] as const;
const errors = ["network", "validation", "unavailable", "unknown"] as const;

export function safeEventProperties(input: unknown = {}) {
  const output: Record<string, string | number> = { product: ANALYTICS_PRODUCT };
  if (!input || typeof input !== "object") return output;
  const value = input as Record<string, unknown>;
  if (paths.some(path => path === value.ip_path)) output.ip_path = value.ip_path as string;
  if (typeof value.step === "number" && Number.isInteger(value.step) && value.step >= 1 && value.step <= 5) output.step = value.step;
  if (errors.some(error => error === value.error_category)) output.error_category = value.error_category as string;
  return output;
}
