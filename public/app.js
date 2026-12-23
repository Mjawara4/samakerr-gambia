(() => {
  let activeCurrency = 'GBP';
  let fxRates = { GMD: 1, USD: 74.5, GBP: 94.94, EUR: 79.49 };
  let lastEstimate = null;
  let lastQuoteAudit = null;
  let lastBriefPack = null;
  let activeBriefChannel = 'whatsappBroadcast';
  let previousQuoteText = null;

  const SYMBOLS = { GMD: 'D', USD: '$', GBP: '£', EUR: '€' };
  const HASH_TO_VIEW = { '#estimator': 'estimator', '#auditor': 'auditor', '#land': 'land', '#operator': 'operator' };
  const VIEW_TO_HASH = { estimator: '#estimator', auditor: '#auditor', land: '#land', operator: '#operator' };
  const LAND_STORAGE_KEY = 'samakerr_land_checklist_v1';

  const VERDICT_LABELS = {
    FAIR: 'Fair rate',
    WATCH: 'Above market',
    OVERPRICED: 'Overpriced',
    QUALITY_RISK: 'Weak-mix risk',
    UNBENCHMARKED: 'Manual check',
  };

  const ORDER_STATUS_LABELS = {
    new: 'New',
    in_review: 'In review',
    delivered: 'Delivered',
    paid: 'Paid',
  };

  const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scrollBehavior = () => (prefersReducedMotion() ? 'auto' : 'smooth');

  function fmtGmd(val) {
    return `D${Math.round(Number(val) || 0).toLocaleString()}`;
  }

  function fmtFx(gmdVal, currency = activeCurrency) {
    if (currency === 'GMD') return fmtGmd(gmdVal);
    const rate = fxRates[currency] || 1;
    const conv = Number(gmdVal || 0) / rate;
    return `${SYMBOLS[currency] || ''}${Math.round(conv).toLocaleString()}`;
  }

  function fmtUsdInActive(usdAmount) {
    const gmd = Number(usdAmount) * (fxRates.USD || 74.5);
    return fmtFx(gmd, activeCurrency);
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showAlert(el, type, msg) {
    el.className = `alert-banner ${type}`;
    el.textContent = msg;
  }

  function clearAlert(el) {
    el.className = 'alert-banner';
    el.textContent = '';
  }

  async function fetchJson(url, options) {
    const res = await fetch(url, options);
    const ct = res.headers.get('content-type') || '';
    const data = ct.includes('application/json')
      ? await res.json()
      : { error: (await res.text()).slice(0, 180) || `HTTP ${res.status}` };
    if (!res.ok) throw new Error(data.error || `Request failed (HTTP ${res.status})`);
    return data;
  }

  async function safeCopy(text, btn) {
    const idle = btn.textContent;
    try {
      await navigator.clipboard.writeText(text);
      btn.textContent = 'Copied';
    } catch {
      btn.textContent = 'Copy unavailable';
    }
    setTimeout(() => (btn.textContent = idle), 1500);
  }

  function updateCurrencyLabels() {
    document.getElementById('lbl-borehole-cost').textContent = `~${fmtFx(138000)}`;
    document.getElementById('lbl-solar-cost').textContent = `~${fmtFx(220000)}`;
    document.getElementById('lbl-wall-cost').textContent = `~${fmtFx(325000)}`;
    document.querySelectorAll('[data-usd-price]').forEach((el) => {
      const usd = Number(el.dataset.usdPrice);
      const period = el.dataset.period || 'flat';
      el.innerHTML = `${escapeHtml(fmtUsdInActive(usd))} <span class="price-unit">${escapeHtml(period)}</span>`;
    });
  }

  function switchView(name, pushHash = true) {
    const target = VIEW_TO_HASH[name] ? name : 'estimator';
    document.querySelectorAll('.view-panel').forEach((p) => {
      p.hidden = p.id !== `view-${target}`;
    });
    document.querySelectorAll('.nav-tab').forEach((t) => {
      const active = t.dataset.view === target;
      t.classList.toggle('active', active);
      if (active) t.setAttribute('aria-current', 'page');
      else t.removeAttribute('aria-current');
    });
    if (pushHash && window.location.hash !== VIEW_TO_HASH[target]) {
      history.pushState(null, '', VIEW_TO_HASH[target]);
    }
    if (target === 'operator') {
      loadOperatorDesk();
    }
    window.scrollTo({ top: 0, behavior: scrollBehavior() });
  }

  window.addEventListener('hashchange', () => {
    const view = HASH_TO_VIEW[window.location.hash] || 'estimator';
    switchView(view, false);
  });

  document.querySelectorAll('[data-view]').forEach((btn) => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });

  document.getElementById('brand-home').addEventListener('click', (e) => {
    e.preventDefault();
    switchView('estimator');
  });

  document.querySelectorAll('.fx-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeCurrency = btn.dataset.fx;
      document.querySelectorAll('.fx-btn').forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      updateCurrencyLabels();
      runEstimate();
      if (lastQuoteAudit) renderQuoteAudit(lastQuoteAudit);
    });
  });

  async function loadMarketIndex() {
    try {
      const data = await fetchJson('/api/market-index');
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
      updateCurrencyLabels();

      const supEl = document.getElementById('suppliers-grid');
      if (supEl && Array.isArray(data.suppliers)) {
        supEl.innerHTML = data.suppliers
          .map(
            (s) => `
            <article class="supplier-card">
              <div>
                <span class="badge badge-fair" style="margin-bottom:8px;">${escapeHtml(s.badge)}</span>
                <h3 class="card-title" style="font-size:1rem;">${escapeHtml(s.name)}</h3>
                <p style="font-size:0.86rem;color:var(--ink-2);margin-bottom:6px;">${escapeHtml(s.category)}</p>
                <p class="cell-sub">${escapeHtml(s.area)} · ${escapeHtml(s.paymentRails)}</p>
              </div>
              <button type="button" class="btn btn-outline btn-sm req-sup-btn" data-sup="${escapeHtml(s.name)}">Request Pro-Forma Quote</button>
            </article>`
          )
          .join('');

        supEl.querySelectorAll('.req-sup-btn').forEach((btn) => {
          btn.addEventListener('click', () => {
            document.getElementById('sk-notes').value = `Requesting direct stamped pro-forma invoice via ${btn.dataset.sup}.`;
            document.getElementById('sk-order-card').scrollIntoView({ behavior: scrollBehavior() });
            document.getElementById('sk-name').focus({ preventScroll: true });
          });
        });
      }
    } catch (err) {
      showAlert(document.getElementById('est-alert'), 'error', `Could not load live Kombo price index: ${err.message}`);
    }
  }

  function buildBoqText(e) {
    return `SamaKerr 2026 Gambia Build Estimate\nProject: ${e.projectLabel}\nZone: ${e.zoneLabel}\nTotal (incl. 12% buffer): ${fmtGmd(e.totalGmd)} (${fmtFx(e.totalGmd, activeCurrency)})\n\nStages:\n${e.stages.map((s) => `- ${s.stage}: ${fmtGmd(s.gmd)} (${s.pct}%)`).join('\n')}`;
  }

  async function runEstimate() {
    const alertEl = document.getElementById('est-alert');
    clearAlert(alertEl);
    const hint = document.getElementById('est-status-hint');
    hint.textContent = 'Updating estimate...';

    try {
      const payload = {
        projectType: document.getElementById('est-type').value,
        zone: document.getElementById('est-zone').value,
        finishLevel: document.getElementById('est-finish').value,
        includeBorehole: document.getElementById('est-borehole').checked,
        includeSolar: document.getElementById('est-solar').checked,
        includePerimeterWall: document.getElementById('est-wall').checked,
        currency: activeCurrency,
      };
      const { estimate } = await fetchJson('/api/estimate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      lastEstimate = estimate;

      document.getElementById('est-summary-label').textContent = `${estimate.projectLabel} · ${estimate.zoneLabel}`;
      document.getElementById('est-total-gmd').textContent = fmtGmd(estimate.totalGmd);
      document.getElementById('est-total-foreign').textContent =
        activeCurrency === 'GMD'
          ? `${fmtFx(estimate.totalGmd, 'GBP')} / ${fmtFx(estimate.totalGmd, 'USD')}`
          : fmtFx(estimate.totalGmd, activeCurrency);
      document.getElementById('est-per-sqm').textContent = `~${fmtGmd(estimate.costPerSqmGmd)}/m² · Includes 12% cement & FX buffer`;

      document.getElementById('est-stages').innerHTML = estimate.stages
        .map(
          (s) => `
          <div class="stage-row">
            <div class="stage-top">
              <span>${escapeHtml(s.stage)}</span>
              <span class="mono">${fmtGmd(s.gmd)} (${fmtFx(s.gmd)}) · ${s.pct}%</span>
            </div>
            <div class="stage-gate">Milestone gate: ${escapeHtml(s.verificationGate)}</div>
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

      const waBtn = document.getElementById('btn-wa-boq');
      waBtn.href = `https://wa.me/?text=${encodeURIComponent(buildBoqText(estimate))}`;
      waBtn.removeAttribute('aria-disabled');
      hint.textContent = 'Updates live as you change any option.';
    } catch (err) {
      showAlert(alertEl, 'error', `Could not calculate estimate: ${err.message}`);
      hint.textContent = 'Check your connection and change any option to retry.';
    }
  }

  ['est-type', 'est-zone', 'est-finish', 'est-borehole', 'est-solar', 'est-wall'].forEach((id) => {
    document.getElementById(id).addEventListener('change', runEstimate);
  });

  document.getElementById('btn-copy-boq').addEventListener('click', (e) => {
    if (!lastEstimate) return;
    safeCopy(buildBoqText(lastEstimate), e.currentTarget);
  });

  document.getElementById('btn-go-auditor').addEventListener('click', () => switchView('auditor'));
  document.getElementById('btn-hero-auditor')?.addEventListener('click', () => switchView('auditor'));

  function renderQuoteAudit(audit) {
    lastQuoteAudit = audit;
    document.getElementById('qa-empty').hidden = true;
    document.getElementById('qa-results').hidden = false;

    const banner = document.getElementById('qa-total-banner');
    banner.classList.toggle('alert-tone', audit.redFlags > 0 || audit.qualityFlags > 0);

    document.getElementById('qa-risk-banner').textContent = audit.riskLevel;
    document.getElementById('qa-savings-gmd').textContent =
      audit.potentialSavingsGmd > 0 ? `Save ${fmtGmd(audit.potentialSavingsGmd)}` : 'Within fair range';
    document.getElementById('qa-savings-fx').textContent =
      audit.potentialSavingsGmd > 0 ? `${fmtFx(audit.potentialSavingsGmd, activeCurrency)} potential savings` : '0% overcharge flagged';
    document.getElementById('qa-compare-meta').textContent =
      `Quoted ${fmtGmd(audit.totalQuotedGmd)} vs fair ${fmtGmd(audit.totalFairGmd)} (${audit.overchargePct >= 0 ? '+' : ''}${audit.overchargePct}%)`;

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
          <td><strong>${i.qty.toLocaleString()} × ${escapeHtml(i.item)}</strong><span class="cell-sub">${escapeHtml(i.note)}</span></td>
          <td class="mono">${fmtGmd(i.quotedUnitGmd)}</td>
          <td class="mono">${i.fairTypicalGmd ? `${fmtGmd(i.fairMinGmd)}–${fmtGmd(i.fairMaxGmd)}` : 'Manual'}</td>
          <td><span class="badge ${badgeClass(i.verdict)}">${escapeHtml(VERDICT_LABELS[i.verdict] || i.verdict)}</span></td>
        </tr>`
      )
      .join('');

    document.getElementById('qa-wa-script').textContent = audit.whatsappScript;
  }

  document.getElementById('btn-load-cheap-scam').addEventListener('click', () => {
    const textarea = document.getElementById('qa-raw');
    previousQuoteText = textarea.value;
    document.getElementById('btn-undo-quote').hidden = false;
    textarea.value = `300 bags cement @ 590\n3000 6-inch blocks @ 28\n80 12mm iron rods @ 570\n3 trips white sand @ 6000`;
    document.getElementById('quote-form').requestSubmit();
  });

  document.getElementById('btn-undo-quote').addEventListener('click', () => {
    if (previousQuoteText !== null) {
      document.getElementById('qa-raw').value = previousQuoteText;
      previousQuoteText = null;
      document.getElementById('btn-undo-quote').hidden = true;
    }
  });

  document.getElementById('btn-clear-quote').addEventListener('click', () => {
    const textarea = document.getElementById('qa-raw');
    previousQuoteText = textarea.value;
    document.getElementById('btn-undo-quote').hidden = false;
    textarea.value = '';
    textarea.focus();
  });

  document.getElementById('quote-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const alertEl = document.getElementById('qa-alert');
    clearAlert(alertEl);
    const btn = document.getElementById('btn-audit-quote');
    const idleLabel = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Checking depot rates...';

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
      if (window.innerWidth <= 960) {
        document.getElementById('qa-result-card').scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
      }
    } catch (err) {
      showAlert(alertEl, 'error', err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = idleLabel;
    }
  });

  document.getElementById('btn-copy-wa').addEventListener('click', (e) => {
    if (!lastQuoteAudit) return;
    safeCopy(lastQuoteAudit.whatsappScript, e.currentTarget);
  });

  // Persistent Land Checklist
  const landBoxes = [...document.querySelectorAll('.land-cb')];

  function updateLandScore(save = true) {
    const checkedIndices = landBoxes.filter((b) => b.checked).map((b) => Number(b.dataset.idx));
    if (save) {
      try {
        localStorage.setItem(LAND_STORAGE_KEY, JSON.stringify(checkedIndices));
      } catch {
        // Ignore storage errors
      }
    }
    const checked = checkedIndices.length;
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

  try {
    const saved = JSON.parse(localStorage.getItem(LAND_STORAGE_KEY) || '[]');
    if (Array.isArray(saved)) {
      landBoxes.forEach((cb) => {
        cb.checked = saved.includes(Number(cb.dataset.idx));
      });
    }
  } catch {
    // Ignore storage errors
  }
  updateLandScore(false);

  landBoxes.forEach((cb) => cb.addEventListener('change', () => updateLandScore(true)));
  document.getElementById('btn-reset-land').addEventListener('click', () => {
    landBoxes.forEach((cb) => (cb.checked = false));
    updateLandScore(true);
  });

  document.querySelectorAll('.select-pkg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.getElementById('sk-package').value = btn.dataset.pkg;
      document.getElementById('sk-order-card').scrollIntoView({ behavior: scrollBehavior() });
      document.getElementById('sk-name').focus({ preventScroll: true });
    });
  });

  document.getElementById('sk-order-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const alertEl = document.getElementById('sk-order-alert');
    const actionsEl = document.getElementById('sk-order-actions');
    clearAlert(alertEl);
    actionsEl.style.display = 'none';
    actionsEl.innerHTML = '';

    const btn = document.getElementById('btn-submit-sk-order');
    const idleLabel = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Submitting request...';

    try {
      const data = await fetchJson('/api/orders', {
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
      showAlert(
        alertEl,
        'success',
        `Request ${data.order.id} received for ${data.order.packageName}. Confirm on WhatsApp below to start your 24-hour review.`
      );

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
      showAlert(alertEl, 'error', err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = idleLabel;
    }
  });

  // Weekly Content Agent (Full ARIA Tabs)
  const briefTabs = [...document.querySelectorAll('.brief-tab')];
  function renderBriefChannel() {
    if (!lastBriefPack) return;
    document.getElementById('brief-text').textContent = lastBriefPack[activeBriefChannel] || '';
    briefTabs.forEach((b) => {
      const active = b.dataset.channel === activeBriefChannel;
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', String(active));
      b.tabIndex = active ? 0 : -1;
    });
  }

  briefTabs.forEach((btn, idx) => {
    btn.addEventListener('click', () => {
      activeBriefChannel = btn.dataset.channel;
      renderBriefChannel();
    });
    btn.addEventListener('keydown', (e) => {
      let next = null;
      if (e.key === 'ArrowRight') next = briefTabs[(idx + 1) % briefTabs.length];
      else if (e.key === 'ArrowLeft') next = briefTabs[(idx - 1 + briefTabs.length) % briefTabs.length];
      if (next) {
        e.preventDefault();
        activeBriefChannel = next.dataset.channel;
        renderBriefChannel();
        next.focus();
      }
    });
  });

  document.getElementById('btn-gen-brief').addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    const idleLabel = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Generating...';
    try {
      const data = await fetchJson('/api/agent/weekly-brief', { method: 'POST' });
      lastBriefPack = data.pack;
      document.getElementById('brief-output-wrap').hidden = false;
      activeBriefChannel = 'whatsappBroadcast';
      renderBriefChannel();
      loadOperatorDesk();
    } catch (err) {
      showAlert(document.getElementById('sk-desk-alert'), 'error', `Could not generate weekly brief: ${err.message}`);
    } finally {
      btn.disabled = false;
      btn.textContent = idleLabel;
    }
  });

  document.getElementById('btn-copy-brief').addEventListener('click', (e) => {
    if (!lastBriefPack) return;
    safeCopy(lastBriefPack[activeBriefChannel] || '', e.currentTarget);
  });

  document.getElementById('sk-settings-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const alertEl = document.getElementById('sk-set-alert');
    clearAlert(alertEl);
    const btn = document.getElementById('btn-save-sk-settings');
    const idleLabel = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Saving...';
    try {
      await fetchJson('/api/settings', {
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
      showAlert(alertEl, 'success', 'Payment rails and automation settings saved.');
      loadOperatorDesk();
    } catch (err) {
      showAlert(alertEl, 'error', err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = idleLabel;
    }
  });

  async function loadOperatorDesk() {
    const deskAlert = document.getElementById('sk-desk-alert');
    const refreshBtn = document.getElementById('btn-refresh-sk');
    const idleRefresh = refreshBtn.textContent;
    clearAlert(deskAlert);
    refreshBtn.disabled = true;
    refreshBtn.textContent = 'Loading...';

    try {
      const [stats, ordersData, idxData, setData] = await Promise.all([
        fetchJson('/api/stats'),
        fetchJson('/api/orders'),
        fetchJson('/api/market-index'),
        fetchJson('/api/settings'),
      ]);
      const { orders } = ordersData;
      const { materialIndex } = idxData;
      const { settings, automationLog } = setData;

      document.getElementById('sk-kpi-audits').textContent = stats.totalQuoteAudits;
      document.getElementById('sk-kpi-gmd').textContent = fmtGmd(stats.totalSavingsGmd);
      document.getElementById('sk-kpi-usd').textContent = `$${stats.totalSavingsUsd.toLocaleString()}`;
      document.getElementById('sk-kpi-pipe').textContent = `$${stats.pipelineUsd.toLocaleString()}`;

      document.getElementById('sk-set-wa').value = settings.whatsappBusinessNumber || '';
      document.getElementById('sk-set-wave').value = settings.wavePaymentLink || '';
      document.getElementById('sk-set-s1').value = settings.stripeQuoteAuditUrl || '';
      document.getElementById('sk-set-s2').value = settings.stripeLandShieldUrl || '';
      document.getElementById('sk-set-webhook').value = settings.webhookUrl || '';

      const ordersBody = document.getElementById('sk-orders-body');
      ordersBody.innerHTML = orders.length
        ? orders
            .map(
              (o) => `
              <tr>
                <td><strong>${escapeHtml(o.clientName)}</strong><span class="cell-sub">${escapeHtml(o.contact)}</span></td>
                <td>${escapeHtml(o.zone)}</td>
                <td>${escapeHtml(o.packageName)}<span class="cell-sub mono">${escapeHtml(o.priceLabel)}</span></td>
                <td>${escapeHtml(o.paymentMethod)}${o.paymentRef ? `<span class="cell-sub mono">${escapeHtml(o.paymentRef)}</span>` : ''}</td>
                <td>
                  <select class="status-select sk-order-status" data-id="${escapeHtml(o.id)}" data-prev="${escapeHtml(o.status)}" aria-label="Order status for ${escapeHtml(o.clientName)}">
                    ${Object.entries(ORDER_STATUS_LABELS)
                      .map(([val, lbl]) => `<option value="${val}" ${o.status === val ? 'selected' : ''}>${lbl}</option>`)
                      .join('')}
                  </select>
                </td>
              </tr>`
            )
            .join('')
        : '<tr><td colspan="5" class="empty-cell">No verification requests submitted yet.</td></tr>';

      ordersBody.querySelectorAll('.sk-order-status').forEach((sel) => {
        sel.addEventListener('change', async () => {
          const prev = sel.dataset.prev;
          try {
            await fetchJson(`/api/orders/${sel.dataset.id}`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ status: sel.value }),
            });
            sel.dataset.prev = sel.value;
          } catch (err) {
            sel.value = prev;
            showAlert(deskAlert, 'error', `Could not update order status: ${err.message}`);
          }
        });
      });

      document.getElementById('sk-index-body').innerHTML = materialIndex
        .map(
          (m) => `
          <tr>
            <td><strong>${escapeHtml(m.name)}</strong><span class="cell-sub">per ${escapeHtml(m.unit)}</span></td>
            <td><input type="number" min="1" class="inline-price-input" data-field="minGmd" data-key="${escapeHtml(m.key)}" aria-label="Minimum GMD for ${escapeHtml(m.name)}" value="${m.minGmd}" /></td>
            <td><input type="number" min="1" class="inline-price-input" data-field="typicalGmd" data-key="${escapeHtml(m.key)}" aria-label="Typical GMD for ${escapeHtml(m.name)}" value="${m.typicalGmd}" /></td>
            <td><input type="number" min="1" class="inline-price-input" data-field="maxGmd" data-key="${escapeHtml(m.key)}" aria-label="Maximum GMD for ${escapeHtml(m.name)}" value="${m.maxGmd}" /></td>
            <td><button type="button" class="btn btn-outline btn-sm save-mat-btn" data-key="${escapeHtml(m.key)}">Save</button></td>
          </tr>`
        )
        .join('');

      document.querySelectorAll('.save-mat-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const key = btn.dataset.key;
          const row = btn.closest('tr');
          const minGmd = Number(row.querySelector('[data-field="minGmd"]').value);
          const typicalGmd = Number(row.querySelector('[data-field="typicalGmd"]').value);
          const maxGmd = Number(row.querySelector('[data-field="maxGmd"]').value);
          if (!(minGmd > 0 && typicalGmd >= minGmd && maxGmd >= typicalGmd)) {
            showAlert(deskAlert, 'error', 'Invalid price range: require Min > 0 and Min ≤ Typical ≤ Max.');
            return;
          }
          const idle = btn.textContent;
          btn.disabled = true;
          btn.textContent = 'Saving...';
          try {
            await fetchJson(`/api/market-index/${key}`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ minGmd, typicalGmd, maxGmd }),
            });
            btn.textContent = 'Saved';
            setTimeout(() => (btn.textContent = idle), 1300);
            loadMarketIndex();
            runEstimate();
          } catch (err) {
            btn.textContent = idle;
            showAlert(deskAlert, 'error', `Could not save price update: ${err.message}`);
          } finally {
            btn.disabled = false;
          }
        });
      });

      const logEl = document.getElementById('sk-log-body');
      logEl.innerHTML = (automationLog || []).length
        ? automationLog
            .slice(0, 12)
            .map(
              (l) => `
            <div class="log-row">
              <div><strong>${escapeHtml(l.summary)}</strong></div>
              <span class="badge badge-neutral">${escapeHtml(String(l.deliveryMode || '').replace(/_/g, ' '))}</span>
            </div>`
            )
            .join('')
        : '<div class="empty-cell">No automation events logged yet.</div>';
    } catch (err) {
      showAlert(deskAlert, 'error', `Could not load Operator Desk: ${err.message}`);
    } finally {
      refreshBtn.disabled = false;
      refreshBtn.textContent = idleRefresh;
    }
  }

  document.getElementById('btn-refresh-sk').addEventListener('click', loadOperatorDesk);

  // Boot
  const initialView = HASH_TO_VIEW[window.location.hash] || 'estimator';
  switchView(initialView, false);
  loadMarketIndex().then(runEstimate);
})();
