import test from "node:test";
import assert from "node:assert/strict";
import { checkEndpoint, validatePublicHttpUrl } from "../src/monitor.js";
import worker from "../src/index.js";

test("validatePublicHttpUrl rejects non-http and private addresses", () => {
  assert.throws(() => validatePublicHttpUrl(""), /required/i);
  assert.throws(() => validatePublicHttpUrl("ftp://example.com"), /Only http/);
  assert.throws(() => validatePublicHttpUrl("http://localhost:3000"), /Private/);
  assert.throws(() => validatePublicHttpUrl("http://169.254.169.254/latest"), /Private/);
  assert.throws(() => validatePublicHttpUrl("http://192.168.1.1"), /Private/);
  const ok = validatePublicHttpUrl("https://example.com/health");
  assert.equal(ok.hostname, "example.com");
});

test("checkEndpoint returns ok=true when status matches expectedStatus", async () => {
  let tick = 1000;
  const mockFetch = async (url) => {
    tick += 42;
    return new Response("ok", { status: 200 });
  };

  const result = await checkEndpoint("https://example.com", {
    expectedStatus: 200,
    fetchFn: mockFetch,
    nowFn: () => tick
  });

  assert.equal(result.ok, true);
  assert.equal(result.status, 200);
  assert.equal(result.latencyMs, 42);
  assert.equal(result.error, null);
});

test("checkEndpoint flags status mismatch and network errors", async () => {
  const res503 = await checkEndpoint("https://example.com", {
    expectedStatus: 200,
    fetchFn: async () => new Response("down", { status: 503 })
  });
  assert.equal(res503.ok, false);
  assert.equal(res503.status, 503);
  assert.match(res503.error, /503/);

  const resErr = await checkEndpoint("https://example.com", {
    fetchFn: async () => {
      throw new Error("DNS failure");
    }
  });
  assert.equal(resErr.ok, false);
  assert.equal(resErr.status, 0);
  assert.match(resErr.error, /DNS failure/);
});

test("worker fetch handles /health and /check", async () => {
  const healthRes = await worker.fetch(new Request("https://worker.local/health"), {
    MONITOR_URL: "https://example.com"
  });
  assert.equal(healthRes.status, 200);
  const healthJson = await healthRes.json();
  assert.equal(healthJson.status, "ok");

  const badRes = await worker.fetch(
    new Request("https://worker.local/check?url=http://127.0.0.1"),
    {}
  );
  assert.equal(badRes.status, 400);
});
