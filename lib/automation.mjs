/**
 * SamaKerr Autonomous Notification, Printable Verification Report & Weekly Content Engine
 */

export async function dispatchWebhook(webhookUrl, event, payload) {
  if (!webhookUrl || !/^https?:\/\//i.test(webhookUrl)) {
    return { sent: false, mode: 'queued_locally' };
  }
  try {
    const res = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        event,
        service: 'samakerr-gambia',
        timestamp: new Date().toISOString(),
        payload,
      }),
    });
    return { sent: res.ok, mode: 'webhook', status: res.status };
  } catch (err) {
    return { sent: false, mode: 'webhook_error', error: err.message };
  }
}

export async function dispatchEmail({ to, subject, text, fromEmail }) {
  const apiKey = process.env.RESEND_API_KEY || '';
  if (!apiKey || !to || !to.includes('@')) {
    return { sent: false, mode: 'whatsapp_ready' };
  }
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail || process.env.SENDER_EMAIL || 'SamaKerr Gambia <onboarding@resend.dev>',
        to: [to],
        subject,
        text,
      }),
    });
    const data = await res.json().catch(() => ({}));
    return { sent: res.ok, mode: 'resend', id: data.id || null };
  } catch (err) {
    return { sent: false, mode: 'email_error', error: err.message };
  }
}

export function buildWeeklyContentPack(store) {
  const dateStr = new Date().toISOString().slice(0, 10);
  const byKey = Object.fromEntries(store.materialIndex.map((m) => [m.key, m]));
  const cement = byKey.cement_local?.typicalGmd || 420;
  const imported = byKey.cement_imported?.typicalGmd || 535;
  const block6 = byKey.block_6in?.typicalGmd || 42;
  const rod12 = byKey.iron_rod_12mm?.typicalGmd || 465;
  const sand = byKey.sand_trip?.typicalGmd || 9500;
  const decra = byKey.roof_decrabond?.typicalGmd || 500;

  const whatsappBroadcast = `SAMAKERR WEEKLY GAMBIA BUILD WATCH (${dateStr})

Current FX: 1 GBP = D${store.fxRates.GBP} | 1 EUR = D${store.fxRates.EUR} | 1 USD = D${store.fxRates.USD}

Tracked Kombo / Greater Banjul Depot Rates:
- Cement 50kg (Local Retail): D${cement}/bag (Imported 42.5R: ~D${imported})
- 6-Inch Solid Block: D${block6}/block (avoid quotes under D34—weak mix risk!)
- 12mm Iron Rod (12m): D${rod12}/rod
- Washed White Sand (10-wheel trip): D${sand.toLocaleString()}
- Decrabond Roof Sheet: D${decra}/sheet

Before transferring funds from the UK, US, or Europe, verify your contractor's quote line-by-line on SamaKerr.`;

  const facebookPost = `Building in The Gambia from abroad? Here are this week's tracked Kombo & Greater Banjul building material prices (${dateStr}) so you don't overpay:

• Cement (50kg local retail): D${cement}/bag
• 6-inch solid sandcrete blocks: D${block6} each
• 12mm high-tensile iron rods: D${rod12} each
• Washed white sand (10-wheel truck): D${sand.toLocaleString()}
• Decrabond roofing sheets: D${decra} per sheet

Tip of the week: Never send a lump-sum payment without a stamped depot pro-forma invoice and stage-gated photos (foundation trench -> blockwork -> ring beam -> roof).

Drop your build area (Brusubi, Brufut, Sukuta, Brikama, Gunjur) below or run our free 2026 Gambia BOQ Estimator & Quote Auditor on SamaKerr!`;

  const tiktokScript = `[0-5s HOOK] Sending pounds or dollars home to build in The Gambia? Stop before you pay D600 for a bag of cement.
[5-20s REAL NUMBERS] As of ${dateStr}, local retail cement in Kombo is around D${cement} a bag (imported 42.5R around D${imported}). Standard machine-pressed 6-inch blocks are around D${block6}—and if someone quotes you D28, watch out for beach sand or weak mix! 12mm iron rods are roughly D${rod12}.
[20-35s PROTECTION] Always ask for a stamped depot pro-forma invoice and split payments into 5 verified milestones with GPS photos.
[35-45s CTA] Link in bio for SamaKerr's free 2026 Gambia House Cost Calculator & Anti-Scam Quote Checker.`;

  return { dateStr, whatsappBroadcast, facebookPost, tiktokScript };
}

export function renderQuoteAuditReportHtml(audit) {
  const esc = (s) =>
    String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const sym = { GMD: 'D', USD: '$', GBP: '£', EUR: '€' }[audit.currency] || '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>SamaKerr Quote Verification Report — ${esc(audit.projectName)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #fbf8f2; color: #1d1815; margin: 0; padding: 30px 18px; line-height: 1.55; }
    .sheet { max-width: 880px; margin: 0 auto; background: #fff; border: 1px solid #e5dccd; border-radius: 14px; padding: 34px; box-shadow: 0 10px 28px rgba(29,24,21,0.06); }
    .hero { background: #1d1815; color: #fbf8f2; border-radius: 10px; padding: 20px 24px; display: flex; justify-content: space-between; align-items: baseline; flex-wrap: wrap; gap: 14px; margin: 18px 0 24px; }
    .mono { font-family: ui-monospace, monospace; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 22px; }
    th { text-align: left; font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; color: #857a70; padding: 8px; border-bottom: 1px solid #e5dccd; }
    td { padding: 10px 8px; border-bottom: 1px solid #f3ede2; vertical-align: top; }
    .tag { display: inline-block; padding: 2px 7px; border-radius: 4px; font-size: 11px; font-weight: 700; font-family: ui-monospace, monospace; }
    .OVERPRICED { background: #fdecea; color: #b42318; }
    .WATCH { background: #fef3dc; color: #a65c00; }
    .FAIR { background: #e6f2f2; color: #0e5a5e; }
    .QUALITY_RISK { background: #f3e8ff; color: #6b21a8; }
    .UNBENCHMARKED { background: #f3ede2; color: #5a514a; }
    pre { background: #1d1815; color: #f4eee6; padding: 16px; border-radius: 8px; white-space: pre-wrap; font-size: 12px; }
    .actions { display: flex; gap: 10px; flex-wrap: wrap; margin-bottom: 18px; }
    .btn { padding: 9px 14px; border-radius: 6px; border: 1px solid #cfc2ae; background: #fff; font-weight: 600; font-size: 13px; cursor: pointer; text-decoration: none; color: #1d1815; }
    .btn-terra { background: #b84a27; border-color: #b84a27; color: #fff; }
    .btn-teal { background: #0e5a5e; border-color: #0e5a5e; color: #fff; }
    @media print { .no-print { display: none !important; } body { background: #fff; padding: 0; } .sheet { border: none; box-shadow: none; padding: 0; } }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="actions no-print">
      <button class="btn btn-terra" onclick="window.print()">Print / Save PDF</button>
      <a class="btn btn-teal" href="https://wa.me/?text=${encodeURIComponent(audit.whatsappScript || '')}" target="_blank" rel="noopener">Send Reply on WhatsApp</a>
      <a class="btn" href="/">Back to SamaKerr</a>
    </div>

    <div class="mono" style="font-size:12px;color:#b84a27;font-weight:700;">SAMAKERR · THE GAMBIA QUOTE VERIFICATION CERTIFICATE</div>
    <h1 style="margin:4px 0 4px;">${esc(audit.projectName)}</h1>
    <div class="mono" style="font-size:12px;color:#5a514a;">Zone: ${esc(audit.zoneLabel)} · Audited ${esc(audit.createdAt.slice(0, 10))} · ID: ${esc(audit.id)}</div>

    <div class="hero">
      <div>
        <div style="font-size:12px;color:#c8bdb2;">${esc(audit.riskLevel)}</div>
        <div class="mono" style="font-size:26px;font-weight:700;">Potential Savings: D${Math.round(audit.potentialSavingsGmd || 0).toLocaleString()}</div>
      </div>
      <div style="text-align:right;">
        <div class="mono" style="font-size:20px;color:#f3c49d;font-weight:700;">${esc(sym)}${Number(audit.potentialSavingsForeign || 0).toLocaleString()}</div>
        <div style="font-size:12px;color:#c8bdb2;">Quoted D${Math.round(audit.totalQuotedGmd || 0).toLocaleString()} vs Fair D${Math.round(audit.totalFairGmd || 0).toLocaleString()}</div>
      </div>
    </div>

    <h2>Line-by-Line 2026 Gambian Market Benchmark</h2>
    <table>
      <thead>
        <tr>
          <th>Item</th>
          <th>Qty</th>
          <th>Quoted Unit</th>
          <th>2026 Fair Range</th>
          <th>Verdict</th>
        </tr>
      </thead>
      <tbody>
        ${(audit.items || [])
          .map(
            (i) => `<tr>
              <td><strong>${esc(i.item)}</strong><br><span style="font-size:12px;color:#5a514a;">${esc(i.note)}</span></td>
              <td class="mono">${Number(i.qty || 0).toLocaleString()}</td>
              <td class="mono">D${Number(i.quotedUnitGmd || 0).toLocaleString()}</td>
              <td class="mono">${i.fairMinGmd ? `D${i.fairMinGmd.toLocaleString()}–D${i.fairMaxGmd.toLocaleString()}` : 'Manual'}</td>
              <td><span class="tag ${esc(i.verdict)}">${esc(i.verdict)}</span></td>
            </tr>`
          )
          .join('')}
      </tbody>
    </table>

    <h2>Recommended WhatsApp Negotiation Message</h2>
    <pre>${esc(audit.whatsappScript || '')}</pre>
  </div>
</body>
</html>`;
}
