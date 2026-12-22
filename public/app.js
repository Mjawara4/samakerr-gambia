(() => {
  let activeCurrency = 'GBP';
  let fxRates = { GMD: 1, USD: 74.5, GBP: 94.94, EUR: 79.49 };
  let lastEstimate = null;
  let lastQuoteAudit = null;
  let lastBriefPack = null;
  let activeBriefChannel = 'whatsappBroadcast';

  const SYMBOLS = { GMD: 'D', USD: '$', GBP: '£', EUR: '€' };

  function fmtGmd(val) {
    return `D${Math.round(Number(val) || 0).toLocaleString()}`;
  }

  function fmtFx(gmdVal, currency = activeCurrency) {
    if (currency === 'GMD') return fmtGmd(gmdVal);
    const rate = fxRates[currency] || 1;
    const conv = Number(gmdVal || 0) / rate;
    return `${SYMBOLS[currency] || ''}${Math.round(conv).toLocaleString()}`;
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  async function fetchJson(url, options) {
    const res = await fetch(url, options);
    const ct = res.headers.get('content-type') || '';
    const data = ct.includes('application/json') ? await res.json() : { error: (await res.text()).slice(0, 180) || `HTTP ${res.status}` };
    if (!res.ok) throw new Error(data.error || `Request failed (HTTP ${res.status})`);
    return data;
  }

  function switchView(name) {
    document.querySelectorAll('.view-panel').forEach((p) => {
      p.classList.toggle('active', p.id === `view-${name}`);
    });
    document.querySelectorAll('.nav-tab').forEach((t) => {
      t.classList.toggle('active', t.dataset.view === name);
    });
    if (name === 'operator') {
      loadOperatorDesk();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  document.querySelectorAll('.nav-tab').forEach((btn) => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });

  document.getElementById('brand-home').addEventListener('click', (e) => {
    e.preventDefault();
    switchView('estimator');
  });

  document.querySelectorAll('.fx-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeCurrency = btn.dataset.fx;
      document.querySelectorAll('.fx-btn').forEach((b) => b.classList.toggle('active', b === btn));
      runEstimate();
      if (lastQuoteAudit) renderQuoteAudit(lastQuoteAudit);
    });
  });

  async function loadMarketIndex() {
    const res = await fetch('/api/market-index');
    const data = await res.json();
    fxRates = data.fxRates || fxRates;
    const cement = data.materialIndex.find((m) => m.key === 'cement_local')?.typicalGmd || 420;
    const block = data.materialIndex.find((m) => m.key === 'block_6in')?.typicalGmd || 42;
    document.getElementById('fx-ticker').innerHTML = `
      <span>1 GBP = <strong>D${fxRates.GBP}</strong></span>
      <span>1 EUR = <strong>D${fxRates.EUR}</strong></span>
      <span>1 USD = <strong>D${fxRates.USD}</strong></span>
      <span>Cement: <strong>D${cement}/bag</strong></span>
      <span>6" Block: <strong>D${block}</strong></span>
    `;

    const supEl = document.getElementById('suppliers-grid');
    if (supEl && Array.isArray(data.suppliers)) {
      supEl.innerHTML = data.suppliers
        .map(
          (s) => `
          <article class="supplier-card">
            <div>
              <span class="badge badge-fair" style="margin-bottom:8px;">${escapeHtml(s.badge)}</span>
              <h3 style="font-size:0.98rem;font-weight:700;margin-bottom:4px;">${escapeHtml(s.name)}</h3>
              <p style="font-size:0.84rem;color:var(--ink-muted);margin-bottom:6px;">${escapeHtml(s.category)}</p>
              <p style="font-size:0.78rem;color:var(--ink-soft);">${escapeHtml(s.area)} · ${escapeHtml(s.paymentRails)}</p>
            </div>
            <button type="button" class="btn btn-outline btn-sm req-sup-btn" data-sup="${escapeHtml(s.name)}">Request Pro-Forma Quote</button>
          </article>`
        )
        .join('');

      supEl.querySelectorAll('.req-sup-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          document.getElementById('sk-notes').value = `Requesting direct stamped pro-forma invoice via ${btn.dataset.sup}.`;
          document.getElementById('sk-order-card').scrollIntoView({ behavior: 'smooth' });
        });
      });
    }
  }

  function buildBoqText(e) {
    return `SamaKerr 2026 Gambia Build Estimate\nProject: ${e.projectLabel}\nZone: ${e.zoneLabel}\nTotal (incl. 12% buffer): ${fmtGmd(e.totalGmd)} (${fmtFx(e.totalGmd, activeCurrency)})\n\nStages:\n${e.stages.map((s) => `- ${s.stage}: ${fmtGmd(s.gmd)} (${s.pct}%)`).join('\n')}`;
  }

  async function runEstimate() {
    const payload = {
      projectType: document.getElementById('est-type').value,
      zone: document.getElementById('est-zone').value,
      finishLevel: document.getElementById('est-finish').value,
      includeBorehole: document.getElementById('est-borehole').checked,
      includeSolar: document.getElementById('est-solar').checked,
      includePerimeterWall: document.getElementById('est-wall').checked,
      currency: activeCurrency,
    };

    const res = await fetch('/api/estimate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const { estimate } = await res.json();
    lastEstimate = estimate;

    document.getElementById('est-summary-label').textContent = `${estimate.projectLabel} · ${estimate.zoneLabel}`;
    document.getElementById('est-total-gmd').textContent = fmtGmd(estimate.totalGmd);
    document.getElementById('est-total-foreign').textContent =
      activeCurrency === 'GMD' ? `${fmtFx(estimate.totalGmd, 'GBP')} / ${fmtFx(estimate.totalGmd, 'USD')}` : fmtFx(estimate.totalGmd, activeCurrency);
    document.getElementById('est-per-sqm').textContent = `~${fmtGmd(estimate.costPerSqmGmd)}/m² · Includes 12% cement & FX buffer`;

    document.getElementById('est-stages').innerHTML = estimate.stages
      .map(
        (s) => `
        <div class="stage-row">
          <div class="stage-top">
            <span>${escapeHtml(s.stage)}</span>
            <span class="mono">${fmtGmd(s.gmd)} (${fmtFx(s.gmd)}) · ${s.pct}%</span>
          </div>
          <div class="stage-gate">Milestone Gate: ${escapeHtml(s.verificationGate)}</div>
        </div>`
      )
      .join('');

    document.getElementById('est-quantities').innerHTML = estimate.keyQuantities
      .map(
        (q) => `
        <tr>
          <td>${escapeHtml(q.item)}</td>
          <td class="mono">${q.qty.toLocaleString()}</td>
          <td class="mono">${fmtGmd(q.unitGmd)}</td>
          <td class="mono"><strong>${fmtGmd(q.totalGmd)}</strong></td>
        </tr>`
      )
      .join('');

    document.getElementById('btn-wa-boq').href = `https://wa.me/?text=${encodeURIComponent(buildBoqText(estimate))}`;
  }

  document.getElementById('estimator-form').addEventListener('submit', (e) => {
    e.preventDefault();
    runEstimate();
  });

  ['est-type', 'est-zone', 'est-finish', 'est-borehole', 'est-solar', 'est-wall'].forEach((id) => {
    document.getElementById(id).addEventListener('change', runEstimate);
  });

  document.getElementById('btn-copy-boq').addEventListener('click', async () => {
    if (!lastEstimate) return;
    await navigator.clipboard.writeText(buildBoqText(lastEstimate));
    const btn = document.getElementById('btn-copy-boq');
    btn.textContent = 'Copied!';
    setTimeout(() => (btn.textContent = 'Copy BOQ Summary'), 1600);
  });

  document.getElementById('btn-go-auditor').addEventListener('click', () => switchView('auditor'));
  document.getElementById('btn-hero-auditor')?.addEventListener('click', () => switchView('auditor'));

  function renderQuoteAudit(audit) {
    lastQuoteAudit = audit;
    document.getElementById('qa-empty').hidden = true;
    document.getElementById('qa-results').hidden = false;

    document.getElementById('qa-risk-banner').textContent = audit.riskLevel;
    document.getElementById('qa-savings-gmd').textContent =
      audit.potentialSavingsGmd > 0 ? `Save ${fmtGmd(audit.potentialSavingsGmd)}` : 'Within Fair Range';
    document.getElementById('qa-savings-fx').textContent =
      audit.potentialSavingsGmd > 0 ? `${fmtFx(audit.potentialSavingsGmd, activeCurrency)} potential savings` : '0% overcharge flagged';
    document.getElementById('qa-compare-meta').textContent =
      `Quoted: ${fmtGmd(audit.totalQuotedGmd)} vs Fair: ${fmtGmd(audit.totalFairGmd)} (${audit.overchargePct >= 0 ? '+' : ''}${audit.overchargePct}%)`;

    document.getElementById('btn-qa-pdf').href = `/report/${encodeURIComponent(audit.id)}`;
    document.getElementById('btn-qa-wa-launch').href = `https://wa.me/?text=${encodeURIComponent(audit.whatsappScript || '')}`;

    const badgeClass = (v) =>
      v === 'OVERPRICED'
        ? 'badge-overpriced'
        : v === 'WATCH'
        ? 'badge-watch'
        : v === 'QUALITY_RISK'
        ? 'badge-quality'
        : v === 'FAIR'
        ? 'badge-fair'
        : 'badge-neutral';

    document.getElementById('qa-items-body').innerHTML = audit.items
      .map(
        (i) => `
        <tr>
          <td><strong>${i.qty.toLocaleString()} × ${escapeHtml(i.item)}</strong><br><span style="font-size:0.78rem;color:var(--ink-soft)">${escapeHtml(i.note)}</span></td>
          <td class="mono">${fmtGmd(i.quotedUnitGmd)}</td>
          <td class="mono">${i.fairTypicalGmd ? `${fmtGmd(i.fairMinGmd)}–${fmtGmd(i.fairMaxGmd)}` : 'Manual'}</td>
          <td><span class="badge ${badgeClass(i.verdict)}">${escapeHtml(i.verdict)}</span></td>
        </tr>`
      )
      .join('');

    document.getElementById('qa-wa-script').textContent = audit.whatsappScript;
  }

  document.getElementById('btn-load-cheap-scam').addEventListener('click', () => {
    document.getElementById('qa-raw').value = `300 bags cement @ 590\n3000 6-inch blocks @ 28\n80 12mm iron rods @ 570\n3 trips white sand @ 6000`;
  });

  document.getElementById('quote-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const alertEl = document.getElementById('qa-alert');
    alertEl.className = 'alert-banner';
    try {
      const data = await fetchJson('/api/audit-quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectName: document.getElementById('qa-project').value,
          contractorName: document.getElementById('qa-contractor').value,
          zone: document.getElementById('qa-zone').value,
          currency: activeCurrency,
          rawText: document.getElementById('qa-raw').value,
        }),
      });
      renderQuoteAudit(data.audit);
    } catch (err) {
      alertEl.className = 'alert-banner error';
      alertEl.textContent = err.message;
    }
  });

  document.getElementById('btn-copy-wa').addEventListener('click', async () => {
    if (!lastQuoteAudit) return;
    await navigator.clipboard.writeText(lastQuoteAudit.whatsappScript);
    const btn = document.getElementById('btn-copy-wa');
    btn.textContent = 'Copied!';
    setTimeout(() => (btn.textContent = 'Copy Reply Text'), 1500);
  });

  function updateLandScore() {
    const boxes = [...document.querySelectorAll('.land-cb')];
    const checked = boxes.filter((b) => b.checked).length;
    const badge = document.getElementById('land-score-badge');
    if (checked >= 7) {
      badge.className = 'badge badge-fair';
      badge.textContent = `${checked}/8 Verified — Ready for Safe Transfer`;
    } else if (checked >= 4) {
      badge.className = 'badge badge-watch';
      badge.textContent = `${checked}/8 Verified — Incomplete Due Diligence`;
    } else {
      badge.className = 'badge badge-overpriced';
      badge.textContent = `${checked}/8 Verified — High Land Scam Risk`;
    }
  }
  document.querySelectorAll('.land-cb').forEach((cb) => cb.addEventListener('change', updateLandScore));

  document.querySelectorAll('.select-pkg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.getElementById('sk-package').value = btn.dataset.pkg;
      document.getElementById('sk-order-card').scrollIntoView({ behavior: 'smooth' });
    });
  });

  document.getElementById('sk-order-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const alertEl = document.getElementById('sk-order-alert');
    const actionsEl = document.getElementById('sk-order-actions');
    alertEl.className = 'alert-banner';
    actionsEl.style.display = 'none';
    actionsEl.innerHTML = '';

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientName: document.getElementById('sk-name').value,
          contact: document.getElementById('sk-contact').value,
          zone: document.getElementById('sk-zone').value,
          packageKey: document.getElementById('sk-package').value,
          paymentMethod: document.getElementById('sk-payment').value,
          paymentRef: document.getElementById('sk-ref').value,
          notes: document.getElementById('sk-notes').value,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not submit order');
      alertEl.className = 'alert-banner success';
      alertEl.textContent = `Request ${data.order.id} received for ${data.order.packageName}. Logged in Operator Desk!`;

      const links = [];
      if (data.whatsappConfirmUrl) {
        links.push(`<a class="btn btn-teal btn-sm" href="${escapeHtml(data.whatsappConfirmUrl)}" target="_blank" rel="noopener">Confirm on WhatsApp</a>`);
      }
      if (data.order.checkoutUrl) {
        links.push(`<a class="btn btn-terra btn-sm" href="${escapeHtml(data.order.checkoutUrl)}" target="_blank" rel="noopener">Pay Now (${escapeHtml(data.order.priceLabel)})</a>`);
      }
      if (links.length) {
        actionsEl.innerHTML = links.join('');
        actionsEl.style.display = 'flex';
      }
      e.target.reset();
    } catch (err) {
      alertEl.className = 'alert-banner error';
      alertEl.textContent = err.message;
    }
  });

  // Weekly Content Agent
  function renderBriefChannel() {
    if (!lastBriefPack) return;
    document.getElementById('brief-text').textContent = lastBriefPack[activeBriefChannel] || '';
    document.querySelectorAll('.brief-tab').forEach((b) => {
      b.classList.toggle('btn-terra', b.dataset.channel === activeBriefChannel);
      b.classList.toggle('btn-outline', b.dataset.channel !== activeBriefChannel);
    });
  }

  document.getElementById('btn-gen-brief').addEventListener('click', async () => {
    const res = await fetch('/api/agent/weekly-brief', { method: 'POST' });
    const data = await res.json();
    lastBriefPack = data.pack;
    document.getElementById('brief-output-wrap').hidden = false;
    activeBriefChannel = 'whatsappBroadcast';
    renderBriefChannel();
    loadOperatorDesk();
  });

  document.querySelectorAll('.brief-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeBriefChannel = btn.dataset.channel;
      renderBriefChannel();
    });
  });

  document.getElementById('btn-copy-brief').addEventListener('click', async () => {
    if (!lastBriefPack) return;
    await navigator.clipboard.writeText(lastBriefPack[activeBriefChannel] || '');
    const btn = document.getElementById('btn-copy-brief');
    btn.textContent = 'Copied!';
    setTimeout(() => (btn.textContent = 'Copy'), 1400);
  });

  // Payment & Agent Settings
  document.getElementById('sk-settings-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const alertEl = document.getElementById('sk-set-alert');
    alertEl.className = 'alert-banner';
    try {
      const res = await fetch('/api/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          whatsappBusinessNumber: document.getElementById('sk-set-wa').value,
          wavePaymentLink: document.getElementById('sk-set-wave').value,
          stripeQuoteAuditUrl: document.getElementById('sk-set-s1').value,
          stripeLandShieldUrl: document.getElementById('sk-set-s2').value,
          webhookUrl: document.getElementById('sk-set-webhook').value,
        }),
      });
      if (!res.ok) throw new Error('Could not save settings');
      alertEl.className = 'alert-banner success';
      alertEl.textContent = 'Payment rails & automation settings saved.';
      loadOperatorDesk();
    } catch (err) {
      alertEl.className = 'alert-banner error';
      alertEl.textContent = err.message;
    }
  });

  async function loadOperatorDesk() {
    const [statsRes, ordersRes, idxRes, setRes] = await Promise.all([
      fetch('/api/stats'),
      fetch('/api/orders'),
      fetch('/api/market-index'),
      fetch('/api/settings'),
    ]);
    const stats = await statsRes.json();
    const { orders } = await ordersRes.json();
    const { materialIndex } = await idxRes.json();
    const { settings, automationLog } = await setRes.json();

    document.getElementById('sk-kpi-audits').textContent = stats.totalQuoteAudits;
    document.getElementById('sk-kpi-gmd').textContent = fmtGmd(stats.totalSavingsGmd);
    document.getElementById('sk-kpi-usd').textContent = `$${stats.totalSavingsUsd.toLocaleString()}`;
    document.getElementById('sk-kpi-pipe').textContent = `$${stats.pipelineUsd.toLocaleString()}`;

    document.getElementById('sk-set-wa').value = settings.whatsappBusinessNumber || '';
    document.getElementById('sk-set-wave').value = settings.wavePaymentLink || '';
    document.getElementById('sk-set-s1').value = settings.stripeQuoteAuditUrl || '';
    document.getElementById('sk-set-s2').value = settings.stripeLandShieldUrl || '';
    document.getElementById('sk-set-webhook').value = settings.webhookUrl || '';

    document.getElementById('sk-orders-body').innerHTML = orders
      .map(
        (o) => `
        <tr>
          <td><strong>${escapeHtml(o.clientName)}</strong><br><span style="font-size:0.78rem;color:var(--ink-soft)">${escapeHtml(o.contact)}</span></td>
          <td>${escapeHtml(o.zone)}</td>
          <td>${escapeHtml(o.packageName)}<br><span class="mono" style="font-size:0.76rem;color:var(--terra)">${escapeHtml(o.priceLabel)}</span></td>
          <td style="font-size:0.82rem">${escapeHtml(o.paymentMethod)}${o.paymentRef ? `<br><span class="mono">${escapeHtml(o.paymentRef)}</span>` : ''}</td>
          <td>
            <select class="sk-order-status" data-id="${escapeHtml(o.id)}" style="padding:5px 8px;border:1px solid var(--border-strong);border-radius:5px;background:#fff;font-size:0.8rem">
              ${['new', 'in_review', 'delivered', 'paid']
                .map((s) => `<option value="${s}" ${o.status === s ? 'selected' : ''}>${s}</option>`)
                .join('')}
            </select>
          </td>
        </tr>`
      )
      .join('');

    document.querySelectorAll('.sk-order-status').forEach((sel) => {
      sel.addEventListener('change', async () => {
        await fetch(`/api/orders/${sel.dataset.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: sel.value }),
        });
      });
    });

    document.getElementById('sk-index-body').innerHTML = materialIndex
      .map(
        (m) => `
        <tr>
          <td><strong>${escapeHtml(m.name)}</strong><br><span style="font-size:0.76rem;color:var(--ink-soft)">per ${escapeHtml(m.unit)}</span></td>
          <td><input type="number" class="inline-price-input" data-field="minGmd" data-key="${escapeHtml(m.key)}" value="${m.minGmd}" /></td>
          <td><input type="number" class="inline-price-input" data-field="typicalGmd" data-key="${escapeHtml(m.key)}" value="${m.typicalGmd}" /></td>
          <td><input type="number" class="inline-price-input" data-field="maxGmd" data-key="${escapeHtml(m.key)}" value="${m.maxGmd}" /></td>
          <td><button type="button" class="btn btn-outline btn-sm save-mat-btn" data-key="${escapeHtml(m.key)}">Save</button></td>
        </tr>`
      )
      .join('');

    document.querySelectorAll('.save-mat-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const key = btn.dataset.key;
        const row = btn.closest('tr');
        const payload = {
          minGmd: Number(row.querySelector('[data-field="minGmd"]').value),
          typicalGmd: Number(row.querySelector('[data-field="typicalGmd"]').value),
          maxGmd: Number(row.querySelector('[data-field="maxGmd"]').value),
        };
        await fetch(`/api/market-index/${key}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        btn.textContent = 'Saved!';
        setTimeout(() => (btn.textContent = 'Save'), 1300);
        loadMarketIndex();
        runEstimate();
      });
    });

    const logEl = document.getElementById('sk-log-body');
    logEl.innerHTML = (automationLog || []).length
      ? automationLog
          .slice(0, 12)
          .map(
            (l) => `
          <div class="log-row">
            <div><strong>${escapeHtml(l.event)}</strong> · <span>${escapeHtml(l.summary)}</span></div>
            <span class="badge badge-neutral">${escapeHtml(l.deliveryMode)}</span>
          </div>`
          )
          .join('')
      : '<div style="color:var(--ink-soft)">No automation events logged yet.</div>';
  }

  document.getElementById('btn-refresh-sk').addEventListener('click', loadOperatorDesk);

  loadMarketIndex().then(runEstimate);
})();
