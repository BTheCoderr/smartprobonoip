import { test } from "node:test";
import assert from "node:assert/strict";
import { safeEventProperties } from "./event-contract";

test("only approved analytics properties survive", () => {
  assert.deepEqual(safeEventProperties({
    product: "wrong", ip_path: "patent", step: 2,
    email: "private@example.com", invention: "private", token: "secret",
    url: "https://example.com/?token=secret",
  }), { product: "smartprobono_ip", ip_path: "patent", step: 2 });
});

test("invalid values and missing inputs are discarded", () => {
  for (const input of [null, undefined, "secret", { step: 99, ip_path: "private", error_category: "raw exception" }]) {
    assert.deepEqual(safeEventProperties(input), { product: "smartprobono_ip" });
  }
});
