import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { DEFAULT_FX_RATES, DEFAULT_MATERIAL_INDEX } from './gambia-data.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LOCAL_DATA_DIR = path.join(__dirname, '..', 'data');
const TMP_DATA_DIR = path.join(os.tmpdir(), 'samakerr-data');

const SEED_DATA = {
  updatedAt: '2026-12-22T05:00:00.000Z',
  settings: {
    whatsappBusinessNumber: '+2203000000',
    wavePaymentLink: '',
    stripeQuoteAuditUrl: '',
    stripeLandShieldUrl: '',
    stripeMonitorUrl: '',
    webhookUrl: '',
    senderEmail: '',
  },
  automationLog: [
    {
      id: 'sk_log_1',
      timestamp: '2026-12-21T19:45:00.000Z',
      event: 'order.logged',
      summary: 'New Land & Build Shield request (Gunjur Coastal Plot) via Wave Gambia',
      deliveryMode: 'whatsapp_ready',
    },
  ],
  suppliers: [
    {
      id: 'sup_1',
      name: 'Kombo Coastal Hardware & Steel (Sample Verified Partner)',
      category: 'Cement, 12mm Iron Rods & Roofing',
      area: 'Coastal Road · Brusubi / Brufut',
      paymentRails: 'Wave · QMoney · Direct Bank Pro-Forma',
      badge: 'Stamped Pro-Forma Invoices',
    },
    {
      id: 'sup_2',
      name: 'Atlantic Borehole & Solar Engineering GM (Sample Verified Partner)',
      category: 'Borehole Drilling & 5kVA Hybrid Solar',
      area: 'Kanifing · West Coast Region',
      paymentRails: 'Wave · Bank Transfer · Milestone Release',
      badge: '12-Month Pump & Inverter Warranty',
    },
    {
      id: 'sup_3',
      name: 'West Coast Licensed Land Surveyors & Legal Desk (Sample Partner)',
      category: 'GPS Beacons, Sketch Plans & Lands Office Search',
      area: 'Banjul · KMC · Brikama (BAC)',
      paymentRails: 'GBP / USD Invoice · Wave Gambia',
      badge: 'Independent Verification',
    },
  ],
  fxRates: DEFAULT_FX_RATES,
  materialIndex: DEFAULT_MATERIAL_INDEX,
  quoteAudits: [
    {
      id: 'qa_seed_brufut',
      createdAt: '2026-12-21T11:30:00.000Z',
      projectName: 'Brufut 3-Bed Family House (Sample Audit)',
      contractorName: 'Modou Construction',
      zone: 'brufut',
      zoneLabel: 'Brufut / Kerr Serign / Kololi',
      currency: 'GBP',
      totalQuotedGmd: 591500,
      totalFairGmd: 461220,
      potentialSavingsGmd: 130280,
      potentialSavingsForeign: 1372.24,
      totalQuotedForeign: 6230.25,
      overchargePct: 28,
      redFlags: 3,
      qualityFlags: 0,
      riskLevel: 'HIGH RISK — Do Not Pay As Quoted',
      items: [
        {
          item: 'bags cement',
          qty: 350,
          quotedUnitGmd: 620,
          fairMinGmd: 402,
          fairMaxGmd: 479,
          verdict: 'OVERPRICED',
          note: 'Quoted D620 vs fair ceiling D479. Request direct depot pro-forma.',
        },
        {
          item: '6-inch blocks',
          qty: 3200,
          quotedUnitGmd: 56,
          fairMinGmd: 37,
          fairMaxGmd: 49,
          verdict: 'OVERPRICED',
          note: 'Quoted D56 vs fair ceiling D49.',
        },
      ],
      whatsappScript: 'Salaam Modou, thanks for sending the quote for Brufut 3-Bed Family House. Could you share the stamped depot pro-forma invoices for cement and 6-inch blocks so we can approve Stage 1?',
      isSample: true,
    },
  ],
  orders: [
    {
      id: 'sk_ord_seed1',
      createdAt: '2026-12-21T18:10:00.000Z',
      clientName: 'Fatou Jallow (London — Sample)',
      contact: '+44 7700 900123 (WhatsApp)',
      zone: 'Brusubi Phase 2',
      packageKey: 'quote_audit',
      packageName: '24-Hour Contractor Quote Audit',
      priceLabel: '$49 / £39',
      amountUsd: 49,
      paymentMethod: 'Diaspora Card / Stripe',
      paymentRef: 'PAID-DEMO-8841',
      notes: 'Checking roofing + plastering quote for 4-bedroom bungalow.',
      status: 'in_review',
      isSample: true,
    },
    {
      id: 'sk_ord_seed2',
      createdAt: '2026-12-21T19:45:00.000Z',
      clientName: 'Lamin Sanyang (Atlanta — Sample)',
      contact: '+1 404 555 0198 (WhatsApp)',
      zone: 'Gunjur Coastal Plot',
      packageKey: 'land_pack',
      packageName: 'Land Due-Diligence & Milestone Shield',
      priceLabel: '$149 / £119',
      amountUsd: 149,
      paymentMethod: 'Wave Gambia (+220)',
      paymentRef: 'WAVE-GM-4492',
      notes: 'Customary plot — need Alkalo & BAC rates check checklist + stage contract.',
      status: 'new',
      isSample: true,
    },
  ],
};

let resolvedStorePath = null;
let memoryStore = null;

function resolveStorePath() {
  if (resolvedStorePath) return resolvedStorePath;
  const candidates = process.env.VERCEL ? [TMP_DATA_DIR] : [LOCAL_DATA_DIR, TMP_DATA_DIR];
  for (const dir of candidates) {
    try {
      fs.mkdirSync(dir, { recursive: true });
      const file = path.join(dir, 'store.json');
      if (!fs.existsSync(file)) {
        fs.writeFileSync(file, JSON.stringify(SEED_DATA, null, 2));
      }
      resolvedStorePath = file;
      return file;
    } catch {
      // Fallback to /tmp on read-only serverless environments
    }
  }
  return null;
}

export function readStore() {
  const file = resolveStorePath();
  if (!file) {
    if (!memoryStore) memoryStore = structuredClone(SEED_DATA);
    return memoryStore;
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
    parsed.settings = { ...SEED_DATA.settings, ...(parsed.settings || {}) };
    parsed.suppliers = parsed.suppliers || SEED_DATA.suppliers;
    parsed.automationLog = parsed.automationLog || [];
    return parsed;
  } catch {
    return structuredClone(SEED_DATA);
  }
}

export function writeStore(data) {
  const file = resolveStorePath();
  if (!file) {
    memoryStore = data;
    return;
  }
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

export function updateSettings(partial) {
  const store = readStore();
  store.settings = {
    ...store.settings,
    whatsappBusinessNumber: String(partial.whatsappBusinessNumber ?? store.settings.whatsappBusinessNumber).trim(),
    wavePaymentLink: String(partial.wavePaymentLink ?? store.settings.wavePaymentLink).trim(),
    stripeQuoteAuditUrl: String(partial.stripeQuoteAuditUrl ?? store.settings.stripeQuoteAuditUrl).trim(),
    stripeLandShieldUrl: String(partial.stripeLandShieldUrl ?? store.settings.stripeLandShieldUrl).trim(),
    stripeMonitorUrl: String(partial.stripeMonitorUrl ?? store.settings.stripeMonitorUrl).trim(),
    webhookUrl: String(partial.webhookUrl ?? store.settings.webhookUrl).trim(),
    senderEmail: String(partial.senderEmail ?? store.settings.senderEmail).trim(),
  };
  writeStore(store);
  return store.settings;
}

export function appendAutomationLog(event, summary, deliveryMode = 'done') {
  const store = readStore();
  store.automationLog.unshift({
    id: `sk_log_${crypto.randomBytes(4).toString('hex')}`,
    timestamp: new Date().toISOString(),
    event,
    summary,
    deliveryMode,
  });
  store.automationLog = store.automationLog.slice(0, 80);
  writeStore(store);
}

export function saveQuoteAudit(audit) {
  const store = readStore();
  store.quoteAudits.unshift(audit);
  if (store.quoteAudits.length > 200) store.quoteAudits = store.quoteAudits.slice(0, 200);
  writeStore(store);
  return audit;
}

export function updateMaterialPrice(key, { minGmd, typicalGmd, maxGmd }) {
  const store = readStore();
  const mat = store.materialIndex.find((m) => m.key === key);
  if (!mat) return null;
  if (Number(minGmd) > 0) mat.minGmd = Number(minGmd);
  if (Number(typicalGmd) > 0) mat.typicalGmd = Number(typicalGmd);
  if (Number(maxGmd) > 0) mat.maxGmd = Number(maxGmd);
  store.updatedAt = new Date().toISOString();
  writeStore(store);
  return mat;
}

const PACKAGES = {
  quote_audit: { name: '24-Hour Contractor Quote Audit', priceLabel: '$49 / £39', amountUsd: 49, linkKey: 'stripeQuoteAuditUrl' },
  land_pack: { name: 'Land Due-Diligence & Milestone Shield', priceLabel: '$149 / £119', amountUsd: 149, linkKey: 'stripeLandShieldUrl' },
  monthly_monitor: { name: 'Active Build Monthly Monitor', priceLabel: '$39/mo / £32/mo', amountUsd: 39, linkKey: 'stripeMonitorUrl' },
  supplier_listing: { name: 'Verified Gambian Supplier Listing (Local)', priceLabel: 'D3,000/mo (~$40)', amountUsd: 40, linkKey: 'wavePaymentLink' },
};

export function createOrder({ clientName, contact, zone, packageKey, paymentMethod, paymentRef = '', notes = '' }) {
  const pkg = PACKAGES[packageKey] || PACKAGES.quote_audit;
  const store = readStore();
  const isWave = /wave|qmoney|afrimoney/i.test(String(paymentMethod || ''));
  const checkoutUrl = isWave ? store.settings.wavePaymentLink || '' : store.settings[pkg.linkKey] || '';
  const order = {
    id: `sk_${crypto.randomBytes(4).toString('hex')}`,
    createdAt: new Date().toISOString(),
    clientName: String(clientName || '').trim(),
    contact: String(contact || '').trim(),
    zone: String(zone || 'Greater Banjul').trim(),
    packageKey: PACKAGES[packageKey] ? packageKey : 'quote_audit',
    packageName: pkg.name,
    priceLabel: pkg.priceLabel,
    amountUsd: pkg.amountUsd,
    paymentMethod: String(paymentMethod || 'Diaspora Card / Stripe').trim(),
    paymentRef: String(paymentRef || '').trim(),
    notes: String(notes || '').trim(),
    checkoutUrl,
    status: 'new',
  };
  store.orders.unshift(order);
  writeStore(store);
  return order;
}

export function updateOrderStatus(id, status) {
  const store = readStore();
  const found = store.orders.find((o) => o.id === id);
  if (!found) return null;
  found.status = status;
  writeStore(store);
  return found;
}

export function getStats() {
  const store = readStore();
  const totalSavingsGmd = store.quoteAudits.reduce((sum, q) => sum + (q.potentialSavingsGmd || 0), 0);
  const pipelineUsd = store.orders.reduce((sum, o) => sum + (o.amountUsd || 0), 0);
  return {
    totalQuoteAudits: store.quoteAudits.length,
    totalSavingsGmd,
    totalSavingsUsd: Math.round(totalSavingsGmd / (store.fxRates.USD || 74.5)),
    totalOrders: store.orders.length,
    pipelineUsd,
    updatedAt: store.updatedAt,
  };
}
