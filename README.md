# SamaKerr — The Gambia Diaspora Build Cost Estimator & Anti-Scam Quote Auditor

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FMjawara4%2Fsamakerr-gambia)

Built specifically for **The Gambia** and the **140,000+ Gambian diaspora** (UK, US, Germany, Spain, Italy, Sweden) sending over **$872M/year** home.

## Key Features
- **2026 Gambia House Cost & BOQ Estimator (`POST /api/estimate`)**: Real Greater Banjul, Kombo & Provincial haulage multipliers, live GMD/GBP/USD/EUR conversion, borehole & 5kVA hybrid solar add-ons, 12% cement/FX volatility buffer, and stage-gated milestone verification.
- **Anti-Scam Contractor Quote Auditor (`POST /api/audit-quote`)**: Benchmarks WhatsApp contractor quotes against tracked 2026 Kombo depot rates, flags both **OVERPRICED** quotes and **QUALITY_RISK** (weak blocks/beach sand), generates a **Printable Verification Certificate (`/report/:id`)**, and writes a polite WhatsApp negotiation reply with one-click WhatsApp launch.
- **8-Point Gambian Land Due-Diligence Scorer & Verified Supplier Directory**: Covers Alkalo verification, Area Council (KMC/BAC) rates receipts, independent surveyor sketch plan, Physical Planning & Lands Office search, and Stamp Duty.
- **Dual Payment Rails**: Stripe/Card links for Diaspora buyers (GBP/USD/EUR) + **Wave Gambia / QMoney / Afrimoney / Modem Pay** for local Gambian buyers & suppliers (`D3,000/mo`).
- **Autonomous Weekly Content Agent (`POST /api/agent/weekly-brief`, `agent-runner.mjs`, `.github/workflows/weekly-agent.yml`)**: Auto-drafts weekly WhatsApp Broadcasts, Facebook Diaspora Group posts, and 45-second TikTok scripts from the live GMD price index.

## Run Locally
```bash
npm install
npm start
# Open http://localhost:8080
```

See [`AGENT_PLAYBOOK.md`](./AGENT_PLAYBOOK.md) for the full solo + AI agent operations playbook.
