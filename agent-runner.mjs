#!/usr/bin/env node
/**
 * SamaKerr Autonomous AI Agent Operations CLI
 *
 * Usage:
 *   node agent-runner.mjs --audit-file sample-quote.txt --zone brufut --currency GBP --project "Brufut Villa"
 *   node agent-runner.mjs --weekly-brief
 *
 * Automates:
 *   1. Instant line-by-line Gambian contractor quote auditing -> Markdown report + WhatsApp negotiation script.
 *   2. Weekly Gambia Material Price & FX Market Brief for WhatsApp Broadcasts, Facebook Diaspora Groups & TikTok.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { auditContractorQuote } from './lib/gambia-data.mjs';
import { readStore, saveQuoteAudit } from './lib/store.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.join(__dirname, 'deliverables');

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) {
      const k = argv[i].slice(2);
      out[k] = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true;
    }
  }
  return out;
}

function generateWeeklyBrief(store) {
  const dateStr = new Date().toISOString().slice(0, 10);
  const topItems = store.materialIndex.slice(0, 8);
  const brief = `# SamaKerr Weekly Gambia Construction Price Watch (${dateStr})

**FX Reference**: 1 GBP = D${store.fxRates.GBP} | 1 EUR = D${store.fxRates.EUR} | 1 USD = D${store.fxRates.USD}

## Greater Banjul & Kombo Depot Benchmarks
${topItems.map((m) => `- **${m.name}**: D${m.typicalGmd.toLocaleString()} (Fair band: D${m.minGmd.toLocaleString()}–D${m.maxGmd.toLocaleString()} per ${m.unit})`).join('\n')}

## Ready-to-Post WhatsApp / Facebook Diaspora Caption
Building in The Gambia from the UK, US, or Europe this month? Before you send money for cement or blocks, check this week's Kombo depot prices:
- Cement (Jah Oil retail): ~D${store.materialIndex[0].typicalGmd}/bag
- 6-inch solid blocks: ~D${store.materialIndex[2].typicalGmd}/block (beware quotes under D34—weak mix risk!)
- 12mm iron rods: ~D${store.materialIndex[4].typicalGmd}/rod

Want your contractor's quote checked line-by-line before you transfer? Use SamaKerr's free calculator or order a 24-hour verified Quote Audit.
`;
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const outPath = path.join(OUT_DIR, `weekly-gambia-brief-${dateStr}.md`);
  fs.writeFileSync(outPath, brief);
  console.log(`[SamaKerr Agent] Weekly diaspora brief written to ${outPath}`);
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const store = readStore();

  if (args['weekly-brief']) {
    generateWeeklyBrief(store);
    return;
  }

  if (args['audit-file']) {
    const rawText = fs.readFileSync(path.resolve(__dirname, args['audit-file']), 'utf8');
    const audit = auditContractorQuote(
      {
        projectName: args.project || 'Diaspora Contractor Quote Audit',
        contractorName: args.contractor || '',
        zone: args.zone || 'brufut',
        currency: args.currency || 'GBP',
        rawText,
      },
      store.materialIndex,
      store.fxRates
    );
    saveQuoteAudit(audit);

    fs.mkdirSync(OUT_DIR, { recursive: true });
    const reportPath = path.join(OUT_DIR, `${audit.id}-report.md`);
    const md = `# SamaKerr Contractor Quote Audit — ${audit.projectName}

- **Zone**: ${audit.zoneLabel}
- **Risk Verdict**: **${audit.riskLevel}**
- **Total Quoted**: D${audit.totalQuotedGmd.toLocaleString()} (${audit.currency} ${audit.totalQuotedForeign.toLocaleString()})
- **Fair Market Benchmark**: D${audit.totalFairGmd.toLocaleString()}
- **Identified Potential Savings**: **D${audit.potentialSavingsGmd.toLocaleString()} (${audit.currency} ${audit.potentialSavingsForeign.toLocaleString()})**

## Line-by-Line Audit
${audit.items.map((i) => `- [${i.verdict}] **${i.qty} × ${i.item}** @ D${i.quotedUnitGmd.toLocaleString()} — ${i.note}`).join('\n')}

## Ready-to-Send WhatsApp Message
\`\`\`text
${audit.whatsappScript}
\`\`\`
`;
    fs.writeFileSync(reportPath, md);
    console.log(`[SamaKerr Agent] Audit complete (${audit.riskLevel}). Savings spotted: D${audit.potentialSavingsGmd.toLocaleString()} (${audit.currency} ${audit.potentialSavingsForeign}). Report: ${reportPath}`);
    return;
  }

  console.log('Usage:\n  node agent-runner.mjs --weekly-brief\n  node agent-runner.mjs --audit-file sample-quote.txt --zone brufut --currency GBP');
}

main();
