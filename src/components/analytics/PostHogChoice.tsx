"use client";

import { useState, useSyncExternalStore } from "react";
import { consentCookie, consentId } from "@/lib/analytics/posthog-consent";

function readChoice() {
  try {
    const entry = document.cookie.split("; ").find(item => item.startsWith(consentCookie + "="));
    return Boolean(consentId(entry?.slice(consentCookie.length + 1)));
  } catch {
    return false;
  }
}

function subscribe(refresh: () => void) {
  window.addEventListener("focus", refresh);
  window.addEventListener("metrics-choice", refresh);
  return () => {
    window.removeEventListener("focus", refresh);
    window.removeEventListener("metrics-choice", refresh);
  };
}

export function PostHogChoice() {
  const enabled = useSyncExternalStore(subscribe, readChoice, () => false);
  const [error, setError] = useState(false);

  function change(allow: boolean) {
    try {
      const value = allow ? "yes-" + crypto.randomUUID() : "";
      document.cookie = consentCookie + "=" + value + "; Path=/; Secure; SameSite=Lax; Max-Age=" + (allow ? 2592000 : 0);
      setError(readChoice() !== allow);
    } catch {
      setError(true);
    }
    window.dispatchEvent(new Event("metrics-choice"));
  }

  return (
    <details className="mt-4 max-w-xl text-sm text-navy-100">
      <summary className="cursor-pointer">Optional PostHog analytics · {enabled ? "On" : "Off"}</summary>
      <p className="my-2">
        Help us improve lessons, intake, packets and referrals. If enabled on this site,
        we share milestones and error categories with PostHog using a random cookie
        for 30 days. We exclude your answers, documents and page addresses.
        Turn this off here anytime. Google Analytics is separate.
      </p>
      <label className="flex items-center gap-2">
        <input type="checkbox" checked={enabled} onChange={e => change(e.target.checked)} />
        Allow optional PostHog analytics
      </label>
      {error && <p role="alert">Could not save your choice. Check your cookie settings.</p>}
    </details>
  );
}
