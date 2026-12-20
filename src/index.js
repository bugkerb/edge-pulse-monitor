import { checkEndpoint } from "./monitor.js";

function json(data, status = 200) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*"
    }
  });
}

export default {
  async fetch(request, env) {
    const reqUrl = new URL(request.url);

    if (reqUrl.pathname === "/health" || reqUrl.pathname === "/") {
      return json({
        service: "edge-pulse-monitor",
        tier: "lite-mit",
        status: "ok",
        configuredUrl: env.MONITOR_URL || "https://example.com"
      });
    }

    if (reqUrl.pathname === "/check") {
      const target = reqUrl.searchParams.get("url") || env.MONITOR_URL;
      const expectedStatus = Number(reqUrl.searchParams.get("expected") || env.EXPECTED_STATUS || 200);
      const timeoutMs = Number(env.TIMEOUT_MS || 8000);
      try {
        const result = await checkEndpoint(target, { expectedStatus, timeoutMs });
        return json(result, result.ok ? 200 : 502);
      } catch (err) {
        return json({ ok: false, error: err.message }, 400);
      }
    }

    return json({ error: "Not found" }, 404);
  },

  async scheduled(_event, env, ctx) {
    const target = env.MONITOR_URL || "https://example.com";
    const expectedStatus = Number(env.EXPECTED_STATUS || 200);
    const timeoutMs = Number(env.TIMEOUT_MS || 8000);

    ctx.waitUntil(
      checkEndpoint(target, { expectedStatus, timeoutMs }).then((result) => {
        console.log(JSON.stringify({ type: "edge_pulse_cron", ...result }));
      })
    );
  }
};
