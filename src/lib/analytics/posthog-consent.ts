export const consentCookie = "__Host-spb-ip-metrics";

export function consentId(value?: string) {
  return value && /^yes-[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(value)
    ? value.slice(4) : null;
}
