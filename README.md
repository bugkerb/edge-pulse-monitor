# EdgePulse Monitor (Lite)

Free, zero-dependency, MIT-licensed **Serverless Uptime Monitor** built for **Cloudflare Workers** (`$0/month` Free Tier).

## Features (Lite — MIT)
- Single-URL HTTP(S) uptime & expected status check
- Edge latency measurement (TTFB / response time in ms)
- Built-in SSRF protection blocking private/loopback IPs
- Cloudflare Cron trigger (`*/5 * * * *`) with structured JSON logs
- Instant on-demand `/check?url=https://example.com` HTTP endpoint
- Zero external npm dependencies (`npm test` runs on Node's built-in test runner)

## Quick Start

```bash
git clone https://github.com/bugkerb/edge-pulse-monitor.git
cd edge-pulse-monitor
npm test
npx wrangler deploy
```

Edit `wrangler.toml` to set your target:

```toml
[vars]
MONITOR_URL = "https://your-site.com/health"
EXPECTED_STATUS = "200"
TIMEOUT_MS = "8000"
```

## Endpoints

- `GET /health` — Service health and configured target
- `GET /check?url=https://example.com&expected=200` — Live single-URL uptime check

## Upgrade to EdgePulse Pro ($29 Lifetime Deal)

Need **multi-URL cron diffing**, **HTML CSS-selector & JSON path change alerts**, **SSL certificate expiry warnings**, and **Telegram / Discord / Slack / Signed Webhook notifications**?

- Try the Live Edge Inspector & Webhook Tester: **https://edge-pulse-saas.pages.dev**
- Get **EdgePulse Pro ($29 LTD)**: **https://bugkerb.gumroad.com/l/edge-pulse-pro** ([Direct Checkout](https://gumroad.com/checkout?product=zsktd&quantity=1))

## License

MIT
