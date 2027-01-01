import assert from "node:assert/strict";
import { test } from "node:test";
import { deliver } from "./posthog-delivery";
import { ANALYTICS_EVENTS } from "./events";

const settings = {
  enabled: "true", key: "test", secret: "x".repeat(32),
  choice: "yes-00000000-0000-4000-8000-000000000001", preview: true,
};

test("fail closed without permission, configuration or an allowed milestone", async () => {
  let calls = 0;
  const send = async () => { calls++; return new Response(); };
  for (const choice of [undefined, "acknowledged", "true", "yes-invalid", ""]) {
    assert.equal(await deliver("intake_started", { ...settings, choice }, send), "skipped");
  }
  assert.equal(await deliver("packet_generated", { ...settings, enabled: "false" }, send), "skipped");
  assert.equal(await deliver("packet_generated", { ...settings, secret: "" }, send), "unconfigured");
  assert.equal(await deliver("packet_generated", { ...settings, key: "" }, send), "unconfigured");
  assert.equal(await deliver("coach_message_sent", settings, send), "skipped");
  assert.equal(calls, 0);
});

test("only approved events leave the server and share a scoped pseudonym", async () => {
  const bodies: string[] = [];
  for (const name of ANALYTICS_EVENTS) {
    await deliver(name, settings, async (_, init) => {
      bodies.push(String(init?.body));
      return new Response();
    });
  }
  assert.equal(bodies.length, 8);
  const ids = new Set<string>();
  for (const body of bodies) {
    assert.ok(!body.includes(settings.choice.slice(4)));
    const { event, properties } = JSON.parse(body);
    assert.match(event, /^ip_/);
    assert.match(properties.distinct_id, /^smartprobono_ip:[0-9a-f]{64}$/);
    ids.add(properties.distinct_id);
    assert.deepEqual(properties, {
      product: "smartprobono_ip", environment: "preview", distinct_id: properties.distinct_id,
      $process_person_profile: false, $geoip_disable: true,
    });
  }
  assert.equal(ids.size, 1);
});

test("HTTP and network errors are distinguishable without logging response data", async () => {
  for (const status of [200, 403, 429, 500]) {
    const outcome = await deliver("packet_generated", settings, async () => new Response("private", { status }));
    assert.equal(outcome, status === 200 ? "accepted" : "http_" + status);
  }
  assert.equal(await deliver("packet_generated", settings, async () => { throw Error("private"); }), "network_failure");
});
