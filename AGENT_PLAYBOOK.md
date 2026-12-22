# SamaKerr (The Gambia) — Autonomous AI Agent Operations Playbook

## Business Model Summary
- **Positioning**: **"SamaKerr"** (*"My Home"* in Wolof) — The Gambia's trusted construction cost intelligence, anti-scam contractor quote auditor, and land verification hub for the **140,000+ Gambian diaspora** (UK, US, Germany, Spain, Italy, Sweden) and local builders.
- **Verified 2026 Market Proof**:
  - Central Bank of The Gambia (2025/2026): **$872.05 million/year in diaspora remittances** (>30% of GDP).
  - FinScope (2025/2026): **82% of Gambian adults** use mobile money (led by **Wave**, QMoney, Afrimoney; aggregators **Modem Pay** & **Waychit** support instant local collection).
  - Building material inflation (cement fluctuating D415–D575/bag) and diaspora land/contractor scams are the #1 pain point searched across YouTube, Google, Facebook, and WhatsApp diaspora groups.

## Weekly AI Agent Operating Loop
1. **Monday — Price Index Sync & Weekly Diaspora Brief (5 min)**:
   - Verify current Greater Banjul / Kombo depot prices (Jah Oil cement retail, 6" blocks, 12mm iron rods, sand/basalt trips, Decrabond) and update live in the **Operator Desk** (`PATCH /api/market-index/:key`).
   - Run:
     ```bash
     node agent-runner.mjs --weekly-brief
     ```
   - Publish the generated `deliverables/weekly-gambia-brief-YYYY-MM-DD.md` across UK/US/EU Gambian Facebook groups, TikTok/Reels ("This week's real cement & block prices in Kombo!"), and WhatsApp Broadcasts—linking directly to the free **BOQ Estimator**.
2. **Daily — Instant Contractor Quote Audits ($49 / £39)**:
   - Clients submit WhatsApp contractor quotes via the web form or WhatsApp Business.
   - Run:
     ```bash
     node agent-runner.mjs --audit-file client-quote.txt --zone brufut --currency GBP --project "Client Build"
     ```
   - Deliver the branded Markdown/PDF audit report + polite WhatsApp negotiation script within 24 hours.
3. **High-Ticket Upsell — Land & Build Shield ($149 / £119) & Monthly Monitor ($39/mo)**:
   - For clients buying land in Brusubi, Brufut, Sukuta, Brikama, Tanji, or Gunjur, deliver the Alkalo / Area Council (KMC/BAC) / Physical Planning / Lands Office checklist + stage-gated contractor agreement.
   - Partner with 1–2 vetted local Kombo site inspectors or licensed surveyors on a per-visit fee (`D1,500–D2,000` ≈ `$20–$27/visit`) for optional GPS-stamped site photo checks, retaining `$100+` margin per package.
4. **Local B2B Revenue — Verified Gambian Supplier Directory (`D3,000/mo`)**:
   - Onboard honest hardware depots, borehole drillers, and solar installers along Coastal Road, Kanifing, and Brikama. Collect monthly via **Wave Business** or **Modem Pay**.

## Payment Rails
- **Diaspora Buyers (UK / US / EU)**: Stripe Payment Links / PayPal / Wise (GBP, USD, EUR).
- **Local Gambia Buyers & Suppliers**: Wave Gambia (`+220`), QMoney, Afrimoney, or Modem Pay payment links.

## Unit Economics Target (Solo + AI Agent)
- **15 Quote Audits/month** ($49) = **$735**
- **8 Land & Build Shield Packs/month** ($149) = **$1,192**
- **15 Active Build Monthly Monitors** ($39/mo) = **$585/mo**
- **8 Verified Gambian Hardware/Solar Suppliers** (D3,000/mo ≈ $40) = **$320/mo**
- **Combined Monthly Potential**: **$2,832/month** (D210,984/month) with near-zero fixed overhead.
