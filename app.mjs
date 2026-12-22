import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  GAMBIA_ZONES,
  calculateEstimate,
  auditContractorQuote,
} from './lib/gambia-data.mjs';
import {
  buildWeeklyContentPack,
  dispatchEmail,
  dispatchWebhook,
  renderQuoteAuditReportHtml,
} from './lib/automation.mjs';
import {
  readStore,
  saveQuoteAudit,
  updateMaterialPrice,
  updateSettings,
  appendAutomationLog,
  createOrder,
  updateOrderStatus,
  getStats,
} from './lib/store.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'samakerr-gambia', timestamp: new Date().toISOString() });
});

app.get('/api/market-index', (_req, res) => {
  const store = readStore();
  res.json({
    updatedAt: store.updatedAt,
    fxRates: store.fxRates,
    zones: GAMBIA_ZONES,
    materialIndex: store.materialIndex,
    suppliers: store.suppliers,
    whatsappBusinessNumber: store.settings.whatsappBusinessNumber,
  });
});

app.patch('/api/market-index/:key', (req, res) => {
  const updated = updateMaterialPrice(req.params.key, req.body || {});
  if (!updated) return res.status(404).json({ error: 'Material key not found' });
  appendAutomationLog('price_index.updated', `Updated ${updated.name} typical rate to D${updated.typicalGmd}`, 'live');
  res.json({ material: updated });
});

app.get('/api/settings', (_req, res) => {
  const store = readStore();
  res.json({
    settings: store.settings,
    automationLog: store.automationLog,
    emailProviderConfigured: Boolean(process.env.RESEND_API_KEY),
  });
});

app.patch('/api/settings', (req, res) => {
  const updated = updateSettings(req.body || {});
  appendAutomationLog('settings.updated', 'Updated Stripe, Wave/Modem Pay & WhatsApp automation settings', 'saved');
  res.json({ settings: updated });
});

app.post('/api/agent/weekly-brief', async (_req, res) => {
  const store = readStore();
  const pack = buildWeeklyContentPack(store);
  await dispatchWebhook(store.settings.webhookUrl, 'agent.weekly_brief_generated', pack);
  appendAutomationLog('agent.weekly_brief', `Generated weekly Gambia price brief for ${pack.dateStr} (WhatsApp, Facebook, TikTok)`, 'ready');
  res.json({ pack });
});

app.post('/api/estimate', (req, res) => {
  try {
    const store = readStore();
    const estimate = calculateEstimate(req.body || {}, store.materialIndex, store.fxRates);
    res.json({ estimate });
  } catch (err) {
    res.status(400).json({ error: err?.message || 'Could not compute estimate' });
  }
});

app.post('/api/audit-quote', async (req, res) => {
  try {
    const store = readStore();
    const audit = auditContractorQuote(req.body || {}, store.materialIndex, store.fxRates);
    saveQuoteAudit(audit);
    await dispatchWebhook(store.settings.webhookUrl, 'quote.audited', {
      id: audit.id,
      projectName: audit.projectName,
      riskLevel: audit.riskLevel,
      potentialSavingsGmd: audit.potentialSavingsGmd,
    });
    appendAutomationLog(
      'quote.audited',
      `${audit.projectName} (${audit.zoneLabel}) — ${audit.riskLevel} | Savings D${audit.potentialSavingsGmd.toLocaleString()}`,
      audit.redFlags > 0 ? 'alert' : 'fair'
    );
    res.status(201).json({ audit, reportUrl: `/report/${audit.id}` });
  } catch (err) {
    res.status(400).json({ error: err?.message || 'Could not audit quote' });
  }
});

app.get('/report/:id', (req, res) => {
  const store = readStore();
  const audit = store.quoteAudits.find((q) => q.id === req.params.id);
  if (!audit) return res.status(404).send('<h1>Quote Verification Report not found</h1><p><a href="/">Back to SamaKerr</a></p>');
  res.type('html').send(renderQuoteAuditReportHtml(audit));
});

app.get('/api/quote-audits', (_req, res) => {
  const store = readStore();
  res.json({ quoteAudits: store.quoteAudits });
});

app.get('/api/orders', (_req, res) => {
  const store = readStore();
  res.json({ orders: store.orders });
});

app.post('/api/orders', async (req, res) => {
  const { clientName, contact, zone, packageKey, paymentMethod, paymentRef, notes } = req.body || {};
  if (!clientName || !contact) {
    return res.status(400).json({ error: 'Client name and WhatsApp/email contact are required.' });
  }
  const store = readStore();
  const order = createOrder({ clientName, contact, zone, packageKey, paymentMethod, paymentRef, notes });

  const emailRes = await dispatchEmail({
    to: contact.includes('@') ? contact : '',
    subject: `SamaKerr Request Confirmed (${order.id}) — ${order.packageName}`,
    text: `Salaam ${order.clientName},\n\nWe received your SamaKerr request for ${order.packageName} (${order.priceLabel}) for ${order.zone}.\nPayment rail selected: ${order.paymentMethod}.\n${order.checkoutUrl ? `Complete payment here: ${order.checkoutUrl}\n` : ''}\nWe will deliver your verified report within 24 hours.\n\n— SamaKerr Gambia`,
    fromEmail: store.settings.senderEmail,
  });

  await dispatchWebhook(store.settings.webhookUrl, 'order.created', order);
  appendAutomationLog(
    'order.created',
    `${order.id}: ${order.clientName} ordered ${order.packageName} (${order.paymentMethod})`,
    emailRes.sent ? 'email_sent' : 'whatsapp_ready'
  );

  const cleanWa = String(store.settings.whatsappBusinessNumber || '').replace(/[^\d]/g, '');
  const waConfirmText = `Salaam SamaKerr! I just submitted request ${order.id} for ${order.packageName} (${order.zone}). Name: ${order.clientName}.`;
  const whatsappConfirmUrl = cleanWa
    ? `https://wa.me/${cleanWa}?text=${encodeURIComponent(waConfirmText)}`
    : `https://wa.me/?text=${encodeURIComponent(waConfirmText)}`;

  res.status(201).json({ order, whatsappConfirmUrl });
});

app.patch('/api/orders/:id', (req, res) => {
  const allowed = ['new', 'in_review', 'delivered', 'paid'];
  const { status } = req.body || {};
  if (!allowed.includes(status)) return res.status(400).json({ error: 'Invalid status' });
  const updated = updateOrderStatus(req.params.id, status);
  if (!updated) return res.status(404).json({ error: 'Order not found' });
  res.json({ order: updated });
});

app.get('/api/stats', (_req, res) => {
  res.json(getStats());
});

export default app;
