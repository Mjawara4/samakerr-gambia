import crypto from 'node:crypto';

export const DEFAULT_FX_RATES = {
  GMD: 1,
  USD: 74.5,   // 1 USD ≈ 74.50 GMD (Dec 2026)
  GBP: 94.94,  // 1 GBP ≈ 94.94 GMD (Dec 2026)
  EUR: 79.49,  // 1 EUR ≈ 79.49 GMD (Dec 2026)
};

export const GAMBIA_ZONES = {
  brusubi: { label: 'Brusubi / Coastal Road', multiplier: 1.0, haulageNote: 'Standard depot delivery' },
  brufut: { label: 'Brufut / Kerr Serign / Kololi', multiplier: 1.03, haulageNote: 'Light coastal transport premium (+3%)' },
  sukuta: { label: 'Sukuta / Bijilo / Old Yundum', multiplier: 1.0, haulageNote: 'Close to Kombo block & cement depots' },
  brikama: { label: 'Brikama / Jambanjelly', multiplier: 1.05, haulageNote: 'West Coast haulage (+5%)' },
  tanji: { label: 'Tanji / Tujereng / Gunjur', multiplier: 1.08, haulageNote: 'South Coast sand & rod haulage (+8%)' },
  banjul: { label: 'Banjul / Kanifing / Serrekunda', multiplier: 1.02, haulageNote: 'Urban access & offload premium (+2%)' },
  provinces: { label: 'Farafenni / Soma / Basse (Provinces)', multiplier: 1.16, haulageNote: 'Upcountry freight & ferry haulage (+16%)' },
};

export const DEFAULT_MATERIAL_INDEX = [
  {
    key: 'cement_local',
    name: 'Cement 50kg Bag (Jah Oil / Local Retail)',
    unit: 'bag',
    minGmd: 390,
    typicalGmd: 420,
    maxGmd: 465,
    keywords: ['cement', 'jah oil', 'bag cement', 'bags cement', 'local cement'],
    sourceNote: 'Retail station average across Kanifing, Coastal Rd & Brikama (2026)',
  },
  {
    key: 'cement_imported',
    name: 'Cement 50kg Bag (Imported 42.5R Portland)',
    unit: 'bag',
    minGmd: 495,
    typicalGmd: 535,
    maxGmd: 580,
    keywords: ['portland', '42.5', 'imported cement', 'senegal cement'],
    sourceNote: 'Imported Portland 42.5R retail depot range (2026)',
  },
  {
    key: 'block_6in',
    name: '6-Inch Solid Sandcrete Block (Machine-Pressed)',
    unit: 'block',
    minGmd: 36,
    typicalGmd: 42,
    maxGmd: 48,
    keywords: ['6 inch', '6-inch', '6"', 'six inch', 'blocks', 'block', 'bricks', 'brick'],
    sourceNote: 'Warn if below D34 — risk of weak cement ratio or salty beach sand',
  },
  {
    key: 'block_8in',
    name: '8-Inch Solid Foundation Block',
    unit: 'block',
    minGmd: 48,
    typicalGmd: 55,
    maxGmd: 63,
    keywords: ['8 inch', '8-inch', '8"', 'eight inch', 'foundation block'],
    sourceNote: 'Heavy foundation & retaining wall sandcrete block',
  },
  {
    key: 'iron_rod_12mm',
    name: '12mm High-Tensile Iron Rod (12m)',
    unit: 'rod',
    minGmd: 420,
    typicalGmd: 465,
    maxGmd: 515,
    keywords: ['12mm', 'iron rod', 'iron rods', 'rebar', 'steel rod', 'rods'],
    sourceNote: 'Primary structural beam & column reinforcement steel',
  },
  {
    key: 'iron_rod_10mm',
    name: '10mm Iron Rod (12m)',
    unit: 'rod',
    minGmd: 305,
    typicalGmd: 345,
    maxGmd: 385,
    keywords: ['10mm', '8mm', 'stirrup', 'light rod'],
    sourceNote: 'Decking distribution & ring-beam ties',
  },
  {
    key: 'sand_trip',
    name: 'Washed White Building Sand (10-Wheel Truck)',
    unit: 'trip',
    minGmd: 8000,
    typicalGmd: 9500,
    maxGmd: 11500,
    keywords: ['sand', 'white sand', 'plaster sand', 'trip sand', 'truck sand'],
    sourceNote: 'Ensure inland washed sand — never coastal salt beach sand',
  },
  {
    key: 'basalt_trip',
    name: 'Crushed Basalt / Gravel Stone (10-Wheel Truck)',
    unit: 'trip',
    minGmd: 15500,
    typicalGmd: 17500,
    maxGmd: 20500,
    keywords: ['basalt', 'gravel', 'stone', 'aggregate', 'granite', 'chippings'],
    sourceNote: 'Foundation concrete, lintels, columns & slab mix',
  },
  {
    key: 'roof_zinc',
    name: 'Corrugated Roofing Sheets (0.16mm Packet)',
    unit: 'packet',
    minGmd: 2300,
    typicalGmd: 2600,
    maxGmd: 2950,
    keywords: ['zinc', 'corrugated', 'roof sheet', 'iron sheet', 'roofing packet'],
    sourceNote: 'Standard 0.16mm gauge corrugated packet',
  },
  {
    key: 'roof_decrabond',
    name: 'Decrabond Stone-Coated Roof Tile',
    unit: 'sheet',
    minGmd: 400,
    typicalGmd: 500,
    maxGmd: 600,
    keywords: ['decrabond', 'stone coated', 'roof tile', 'gerard'],
    sourceNote: 'Popular diaspora mid-to-luxury roofing finish',
  },
  {
    key: 'borehole_pkg',
    name: 'Borehole Drilling + Submersible Pump + 2,000L Tank',
    unit: 'system',
    minGmd: 115000,
    typicalGmd: 138000,
    maxGmd: 168000,
    keywords: ['borehole', 'well', 'water pump', 'submersible', 'overhead tank'],
    sourceNote: 'Typical 35m–55m depth in West Coast Region',
  },
  {
    key: 'solar_5kva',
    name: '5kVA Hybrid Solar Package (Panels + LiFePO4 Battery)',
    unit: 'system',
    minGmd: 185000,
    typicalGmd: 220000,
    maxGmd: 265000,
    keywords: ['solar', 'inverter', 'lithium', '5kva', 'panels'],
    sourceNote: 'NAWEC backup for full 3–4 bedroom home',
  },
  {
    key: 'mason_labor_block',
    name: 'Block Laying Labor (Per Block Laid)',
    unit: 'block',
    minGmd: 15,
    typicalGmd: 19,
    maxGmd: 25,
    keywords: ['laying', 'mason labor', 'block work', 'blockwork', 'labour'],
    sourceNote: 'Standard Kombo mason laying rate',
  },
];

const PROJECT_TEMPLATES = {
  two_bed: {
    label: '2-Bedroom Starter Bungalow (95 m²)',
    sqm: 95,
    cementBags: 260,
    blocks6in: 2400,
    rods12mm: 75,
    sandTrips: 5,
    basaltTrips: 3,
    roofSheets: 115,
    laborBaseGmd: 360000,
    finishPerSqmGmd: 6800,
  },
  three_bed: {
    label: '3-Bedroom Family Bungalow (135 m²)',
    sqm: 135,
    cementBags: 380,
    blocks6in: 3450,
    rods12mm: 115,
    sandTrips: 7,
    basaltTrips: 4,
    roofSheets: 165,
    laborBaseGmd: 520000,
    finishPerSqmGmd: 7600,
  },
  four_bed: {
    label: '4-Bedroom Modern Diaspora Villa (180 m²)',
    sqm: 180,
    cementBags: 520,
    blocks6in: 4700,
    rods12mm: 165,
    sandTrips: 9,
    basaltTrips: 6,
    roofSheets: 225,
    laborBaseGmd: 710000,
    finishPerSqmGmd: 8600,
  },
  storey_shell: {
    label: 'Two-Storey Duplex (260 m² Total Floor)',
    sqm: 260,
    cementBags: 860,
    blocks6in: 6800,
    rods12mm: 320,
    sandTrips: 14,
    basaltTrips: 10,
    roofSheets: 210,
    laborBaseGmd: 1180000,
    finishPerSqmGmd: 9200,
  },
  compound_wall: {
    label: 'Compound Perimeter Fence Wall (25m × 25m Plot + Gate)',
    sqm: 100,
    cementBags: 130,
    blocks6in: 1950,
    rods12mm: 48,
    sandTrips: 3,
    basaltTrips: 2,
    roofSheets: 0,
    laborBaseGmd: 165000,
    finishPerSqmGmd: 1400,
  },
};

const FINISH_MULTIPLIERS = {
  standard: { label: 'Standard Local Finish', mult: 0.85, roofKey: 'roof_zinc' },
  diaspora_mid: { label: 'Mid-Range Diaspora Finish (Decrabond + Porcelain)', mult: 1.0, roofKey: 'roof_decrabond' },
  luxury: { label: 'Executive / Coastal Luxury Finish', mult: 1.32, roofKey: 'roof_decrabond' },
};

export function convertFromGmd(amountGmd, currency = 'GBP', fxRates = DEFAULT_FX_RATES) {
  const rate = fxRates[currency] || 1;
  return Number((amountGmd / rate).toFixed(currency === 'GMD' ? 0 : 2));
}

export function calculateEstimate(
  {
    projectType = 'three_bed',
    zone = 'brusubi',
    finishLevel = 'diaspora_mid',
    includeBorehole = true,
    includeSolar = true,
    includePerimeterWall = false,
    currency = 'GBP',
  },
  materialIndex = DEFAULT_MATERIAL_INDEX,
  fxRates = DEFAULT_FX_RATES
) {
  const tpl = PROJECT_TEMPLATES[projectType] || PROJECT_TEMPLATES.three_bed;
  const zoneInfo = GAMBIA_ZONES[zone] || GAMBIA_ZONES.brusubi;
  const finishInfo = FINISH_MULTIPLIERS[finishLevel] || FINISH_MULTIPLIERS.diaspora_mid;
  const byKey = Object.fromEntries(materialIndex.map((m) => [m.key, m]));

  const m = zoneInfo.multiplier;
  const cementUnit = Math.round((byKey.cement_local?.typicalGmd || 420) * m);
  const blockUnit = Math.round((byKey.block_6in?.typicalGmd || 42) * m);
  const rodUnit = Math.round((byKey.iron_rod_12mm?.typicalGmd || 465) * m);
  const sandUnit = Math.round((byKey.sand_trip?.typicalGmd || 9500) * m);
  const basaltUnit = Math.round((byKey.basalt_trip?.typicalGmd || 17500) * m);
  const decraUnit = Math.round((byKey.roof_decrabond?.typicalGmd || 500) * m);
  const zincUnit = Math.round((byKey.roof_zinc?.typicalGmd || 2600) * m);

  const foundationGmd = Math.round(
    tpl.cementBags * 0.28 * cementUnit +
      tpl.sandTrips * 0.35 * sandUnit +
      tpl.basaltTrips * 0.55 * basaltUnit +
      tpl.rods12mm * 0.35 * rodUnit +
      tpl.laborBaseGmd * 0.25
  );

  const superstructureGmd = Math.round(
    tpl.blocks6in * blockUnit +
      tpl.cementBags * 0.42 * cementUnit +
      tpl.rods12mm * 0.65 * rodUnit +
      tpl.sandTrips * 0.35 * sandUnit +
      tpl.basaltTrips * 0.45 * basaltUnit +
      tpl.laborBaseGmd * 0.4
  );

  const roofingGmd =
    tpl.roofSheets === 0
      ? 0
      : finishInfo.roofKey === 'roof_decrabond'
      ? Math.round(tpl.roofSheets * decraUnit + tpl.sqm * 1450 * m)
      : Math.round(Math.ceil(tpl.roofSheets / 9) * zincUnit + tpl.sqm * 1150 * m);

  const finishingGmd = Math.round(
    tpl.sqm * tpl.finishPerSqmGmd * finishInfo.mult * m + tpl.laborBaseGmd * 0.35
  );

  const boreholeGmd = includeBorehole ? Math.round((byKey.borehole_pkg?.typicalGmd || 138000) * m) : 0;
  const solarGmd = includeSolar ? Math.round((byKey.solar_5kva?.typicalGmd || 220000) * m) : 0;
  const wallAddonGmd =
    includePerimeterWall && projectType !== 'compound_wall' ? Math.round(325000 * m) : 0;

  const utilitiesAndAddonsGmd = boreholeGmd + solarGmd + wallAddonGmd;
  const subtotalGmd = foundationGmd + superstructureGmd + roofingGmd + finishingGmd + utilitiesAndAddonsGmd;
  const contingencyGmd = Math.round(subtotalGmd * 0.12); // 12% cement & FX buffer
  const totalGmd = subtotalGmd + contingencyGmd;

  const stages = [
    {
      stage: '1. Foundation & Substructure',
      gmd: foundationGmd,
      pct: Math.round((foundationGmd / totalGmd) * 100),
      verificationGate: 'GPS photos of trench depth, concrete blinding & foundation rebar before backfilling',
    },
    {
      stage: '2. Blockwork, Columns & Ring Beam',
      gmd: superstructureGmd,
      pct: Math.round((superstructureGmd / totalGmd) * 100),
      verificationGate: 'Depot receipt verification for cement/blocks + lintel/beam pour video',
    },
    ...(roofingGmd > 0
      ? [
          {
            stage: `3. Roofing (${finishInfo.roofKey === 'roof_decrabond' ? 'Decrabond' : '0.16mm Corrugated'})`,
            gmd: roofingGmd,
            pct: Math.round((roofingGmd / totalGmd) * 100),
            verificationGate: 'Timber treatment & sheet gauge inspection before final roofing payment',
          },
        ]
      : []),
    {
      stage: '4. Plastering, Electrical, Plumbing & Finishes',
      gmd: finishingGmd,
      pct: Math.round((finishingGmd / totalGmd) * 100),
      verificationGate: 'Pressure-test pipes, verify cable gauge & inspect tile alignment',
    },
    ...(utilitiesAndAddonsGmd > 0
      ? [
          {
            stage: '5. Borehole, Solar & Site Add-Ons',
            gmd: utilitiesAndAddonsGmd,
            pct: Math.round((utilitiesAndAddonsGmd / totalGmd) * 100),
            verificationGate: 'Water flow test + inverter load test video with serial numbers',
          },
        ]
      : []),
    {
      stage: '6. Recommended 12% Cement & FX Volatility Buffer',
      gmd: contingencyGmd,
      pct: Math.round((contingencyGmd / totalGmd) * 100),
      verificationGate: 'Held in your account until final handover snag list is cleared',
    },
  ];

  const keyQuantities = [
    { item: 'Cement (50kg bags)', qty: tpl.cementBags, unitGmd: cementUnit, totalGmd: tpl.cementBags * cementUnit },
    { item: '6-Inch Sandcrete Blocks', qty: tpl.blocks6in, unitGmd: blockUnit, totalGmd: tpl.blocks6in * blockUnit },
    { item: '12mm Iron Rods (12m)', qty: tpl.rods12mm, unitGmd: rodUnit, totalGmd: tpl.rods12mm * rodUnit },
    { item: 'Washed White Sand (10-wheel trips)', qty: tpl.sandTrips, unitGmd: sandUnit, totalGmd: tpl.sandTrips * sandUnit },
    { item: 'Crushed Basalt Gravel (trips)', qty: tpl.basaltTrips, unitGmd: basaltUnit, totalGmd: tpl.basaltTrips * basaltUnit },
  ];

  return {
    projectLabel: tpl.label,
    zoneLabel: zoneInfo.label,
    haulageNote: zoneInfo.haulageNote,
    finishLabel: finishInfo.label,
    currency,
    subtotalGmd,
    contingencyGmd,
    totalGmd,
    totalForeign: convertFromGmd(totalGmd, currency, fxRates),
    costPerSqmGmd: Math.round(totalGmd / tpl.sqm),
    stages,
    keyQuantities,
    fxRates,
  };
}

function matchMaterial(label, materialIndex) {
  const lower = String(label || '').toLowerCase();
  // Prioritize more specific keywords first (e.g., 8 inch before block, imported cement before cement)
  const ordered = [...materialIndex].sort((a, b) => {
    const aMax = Math.max(...a.keywords.map((k) => k.length));
    const bMax = Math.max(...b.keywords.map((k) => k.length));
    return bMax - aMax;
  });

  for (const mat of ordered) {
    if (mat.keywords.some((kw) => lower.includes(kw))) {
      return mat;
    }
  }
  return null;
}

export function parseRawQuoteText(rawText) {
  const lines = String(rawText || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const items = [];
  for (const line of lines) {
    // Support formats like:
    // "300 bags cement @ 620"
    // "3000 6-inch blocks at D58"
    // "12mm iron rods, 80, 560"
    // "2 trips white sand = 28000"
    const atMatch = line.match(/^(\d[\d,]*)\s+(.+?)\s*(?:@|at|x)\s*(?:gmd|d)?\s*(\d[\d,.]*)$/i);
    if (atMatch) {
      const qty = Number(atMatch[1].replace(/,/g, ''));
      const item = atMatch[2].trim();
      const unitGmd = Number(atMatch[3].replace(/,/g, ''));
      if (qty > 0 && unitGmd > 0) {
        items.push({ item, qty, unitGmd });
        continue;
      }
    }

    const csvMatch = line.match(/^(.+?)[,;|-]\s*(\d[\d,]*)\s*[,;|-]\s*(?:gmd|d)?\s*(\d[\d,.]*)$/i);
    if (csvMatch) {
      const item = csvMatch[1].trim();
      const qty = Number(csvMatch[2].replace(/,/g, ''));
      const unitGmd = Number(csvMatch[3].replace(/,/g, ''));
      if (qty > 0 && unitGmd > 0) {
        items.push({ item, qty, unitGmd });
        continue;
      }
    }

    const totalMatch = line.match(/^(\d[\d,]*)\s+(.+?)\s*(?:=|:|-)\s*(?:gmd|d)?\s*(\d[\d,.]*)$/i);
    if (totalMatch) {
      const qty = Number(totalMatch[1].replace(/,/g, ''));
      const item = totalMatch[2].trim();
      const totalVal = Number(totalMatch[3].replace(/,/g, ''));
      if (qty > 0 && totalVal > 0) {
        items.push({ item, qty, unitGmd: Math.round(totalVal / qty) });
      }
    }
  }
  return items;
}

export function auditContractorQuote(
  { projectName = 'Gambia Build Quote', contractorName = '', zone = 'brusubi', currency = 'GBP', items = [], rawText = '' },
  materialIndex = DEFAULT_MATERIAL_INDEX,
  fxRates = DEFAULT_FX_RATES
) {
  const parsedItems = items.length ? items : parseRawQuoteText(rawText);
  if (!parsedItems.length) {
    throw new Error('Add at least one line item or paste quote lines like "300 bags cement @ 620".');
  }

  const zoneInfo = GAMBIA_ZONES[zone] || GAMBIA_ZONES.brusubi;
  const mult = zoneInfo.multiplier;

  let totalQuotedGmd = 0;
  let totalFairGmd = 0;
  let overchargeGmd = 0;
  let redFlags = 0;
  let qualityFlags = 0;

  const evaluated = parsedItems.map((row) => {
    const qty = Math.max(1, Number(row.qty) || 1);
    const unitGmd = Math.max(1, Number(row.unitGmd) || 0);
    const lineQuotedGmd = Math.round(qty * unitGmd);
    totalQuotedGmd += lineQuotedGmd;

    const matched = matchMaterial(row.item, materialIndex);
    if (!matched) {
      totalFairGmd += lineQuotedGmd;
      return {
        item: row.item,
        qty,
        quotedUnitGmd: unitGmd,
        lineQuotedGmd,
        matchedMaterial: 'Unindexed Custom Item',
        fairMinGmd: null,
        fairTypicalGmd: null,
        fairMaxGmd: null,
        variancePct: 0,
        overchargeGmd: 0,
        verdict: 'UNBENCHMARKED',
        note: 'Manual depot verification recommended (request stamped supplier pro-forma invoice).',
      };
    }

    const fairMin = Math.round(matched.minGmd * mult);
    const fairTypical = Math.round(matched.typicalGmd * mult);
    const fairMax = Math.round(matched.maxGmd * mult);
    const lineFair = Math.round(qty * fairTypical);
    totalFairGmd += lineFair;

    const variancePct = Math.round(((unitGmd - fairTypical) / fairTypical) * 100);
    let verdict = 'FAIR';
    let itemOvercharge = 0;
    let note = `Within tracked 2026 ${zoneInfo.label} range (D${fairMin.toLocaleString()}–D${fairMax.toLocaleString()}).`;

    if (unitGmd > Math.round(fairMax * 1.12)) {
      verdict = 'OVERPRICED';
      itemOvercharge = Math.round(qty * (unitGmd - fairTypical));
      overchargeGmd += itemOvercharge;
      redFlags += 1;
      note = `Quoted D${unitGmd.toLocaleString()} vs fair ceiling D${fairMax.toLocaleString()} (+${variancePct}% above typical). Request direct depot pro-forma.`;
    } else if (unitGmd > fairMax) {
      verdict = 'WATCH';
      itemOvercharge = Math.round(qty * (unitGmd - fairMax));
      overchargeGmd += itemOvercharge;
      note = `Slightly above current depot ceiling (D${fairMax.toLocaleString()}). Negotiate down or confirm delivery included.`;
    } else if (unitGmd < Math.round(fairMin * 0.88)) {
      verdict = 'QUALITY_RISK';
      qualityFlags += 1;
      note = `Unusually cheap (below D${fairMin.toLocaleString()}). Inspect quality carefully — common sign of weak mix blocks, underweight steel, or beach sand.`;
    }

    return {
      item: row.item,
      qty,
      quotedUnitGmd: unitGmd,
      lineQuotedGmd,
      matchedMaterial: matched.name,
      fairMinGmd: fairMin,
      fairTypicalGmd: fairTypical,
      fairMaxGmd: fairMax,
      variancePct,
      overchargeGmd: itemOvercharge,
      verdict,
      note,
    };
  });

  const overchargePct = totalFairGmd > 0 ? Math.round(((totalQuotedGmd - totalFairGmd) / totalFairGmd) * 100) : 0;
  const riskLevel =
    redFlags >= 2 || overchargePct >= 18
      ? 'HIGH RISK — Do Not Pay As Quoted'
      : redFlags === 1 || overchargePct >= 8 || qualityFlags > 0
      ? 'MEDIUM RISK — Negotiate & Verify Depot Receipts'
      : 'LOW RISK — Within Fair Gambian Market Rates';

  const flaggedLines = evaluated
    .filter((e) => e.verdict === 'OVERPRICED' || e.verdict === 'WATCH')
    .map((e) => `- ${e.item}: quoted D${e.quotedUnitGmd.toLocaleString()} (current ${zoneInfo.label} depot rate is around D${e.fairTypicalGmd.toLocaleString()}–D${e.fairMaxGmd.toLocaleString()})`);

  const whatsappScript = `Salaam${contractorName ? ` ${contractorName}` : ''}, thanks for sending the quote for ${projectName}. I checked current ${zoneInfo.label} depot prices so we can keep the build moving smoothly. A few items look above current market rates:\n\n${
    flaggedLines.length
      ? flaggedLines.join('\n')
      : '- Everything looks close to market rate; please share stamped depot pro-forma invoices for our records.'
  }\n\nCan you send the depot pro-forma invoice or adjust those lines so we can approve Stage 1 and release payment directly against delivery? Thanks!`;

  return {
    id: `qa_${crypto.randomBytes(5).toString('hex')}`,
    createdAt: new Date().toISOString(),
    projectName: String(projectName || 'Gambia Build Quote').trim(),
    contractorName: String(contractorName || '').trim(),
    zone,
    zoneLabel: zoneInfo.label,
    currency,
    totalQuotedGmd,
    totalFairGmd,
    potentialSavingsGmd: Math.max(0, overchargeGmd),
    potentialSavingsForeign: convertFromGmd(Math.max(0, overchargeGmd), currency, fxRates),
    totalQuotedForeign: convertFromGmd(totalQuotedGmd, currency, fxRates),
    overchargePct,
    redFlags,
    qualityFlags,
    riskLevel,
    items: evaluated,
    whatsappScript,
  };
}
