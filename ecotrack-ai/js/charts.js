/* ==========================================================================
   EcoTrack AI — Interactive Responsive SVG Charts (Zero CDN Dependencies)
   Includes: Donut Chart, Smooth Area/Line Chart, Stacked Bar Chart,
             Simple Bar Chart, and shared interactive hover tooltip.
   ========================================================================== */

window.EcoCharts = (function () {
  const F = window.EcoFactors;
  const Calc = window.EcoCalc;

  let tooltipEl = null;
  let globalDismissBound = false;

  function ensureTooltip() {
    if (!tooltipEl) {
      tooltipEl = document.createElement("div");
      tooltipEl.className = "chart-tooltip";
      document.body.appendChild(tooltipEl);
    }
    if (!globalDismissBound) {
      globalDismissBound = true;
      document.addEventListener("scroll", hideTooltip, { passive: true });
      document.addEventListener("touchstart", (e) => {
        if (!e.target.closest(".donut-slice, .line-hit, .bar-hit, .simple-bar-hit")) {
          hideTooltip();
        }
      }, { passive: true });
    }
    return tooltipEl;
  }

  function showTooltip(event, html) {
    const tip = ensureTooltip();
    tip.innerHTML = html;
    tip.classList.add("visible");
    const point = event.touches && event.touches[0] ? event.touches[0] : event;
    const rect = tip.getBoundingClientRect();
    const halfW = Math.min(130, Math.max(80, (rect.width || 180) / 2 + 12));
    const x = Math.min(Math.max(halfW, window.innerWidth - halfW), Math.max(halfW, point.clientX));
    const y = Math.max(70, point.clientY - 12);
    tip.style.left = `${x}px`;
    tip.style.top = `${y}px`;
  }

  function hideTooltip() {
    if (tooltipEl) tooltipEl.classList.remove("visible");
  }

  function bindTooltip(el, html) {
    el.addEventListener("mouseenter", (e) => showTooltip(e, html));
    el.addEventListener("mousemove", (e) => showTooltip(e, html));
    el.addEventListener("mouseleave", hideTooltip);
    el.addEventListener("click", (e) => showTooltip(e, html));
    el.addEventListener("touchstart", (e) => showTooltip(e, html), { passive: true });
  }

  function niceMax(val) {
    if (val <= 0) return 10;
    const exp = Math.floor(Math.log10(val));
    const base = Math.pow(10, exp);
    const frac = val / base;
    let nice;
    if (frac <= 1.2) nice = 1.2;
    else if (frac <= 2) nice = 2;
    else if (frac <= 2.5) nice = 2.5;
    else if (frac <= 5) nice = 5;
    else nice = 10;
    return nice * base;
  }

  // Interactive Category Donut Chart
  function renderDonut(container, summary, centerSub = "kg CO2e") {
    const keys = ["transport", "food", "electricity", "waste"];
    const total = summary.total || 0;
    const size = 210;
    const stroke = 28;
    const r = (size - stroke) / 2;
    const cx = size / 2;
    const cy = size / 2;
    const circumference = 2 * Math.PI * r;

    let offset = 0;
    const slices = keys.map((key) => {
      const val = summary.totals[key] || 0;
      const pct = summary.percentages[key] || 0;
      const length = total > 0 ? (val / total) * circumference : 0;
      const slice = {
        key,
        label: F.CATEGORIES[key].shortLabel,
        color: F.CATEGORIES[key].color,
        val,
        pct,
        length,
        offset
      };
      offset += length;
      return slice;
    });

    const nonZeroSlices = slices.filter((s) => s.val > 0);
    const sliceGap = nonZeroSlices.length > 1 ? 1.5 : 0;

    const svgCircles = total > 0
      ? nonZeroSlices
          .map(
            (s) => `<circle
              cx="${cx}" cy="${cy}" r="${r}"
              fill="none"
              stroke="${s.color}"
              stroke-width="${stroke}"
              stroke-dasharray="${Math.max(0, s.length - sliceGap)} ${circumference}"
              stroke-dashoffset="${-s.offset}"
              stroke-linecap="butt"
              class="donut-slice"
              data-key="${s.key}"
              style="cursor:pointer;transition:stroke-width 0.16s ease, opacity 0.16s ease;"
            />`
          )
          .join("")
      : `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#e2ede5" stroke-width="${stroke}" />`;

    const legendHtml = keys
      .map((key) => {
        const meta = F.CATEGORIES[key];
        return `
          <div class="legend-item">
            <span class="legend-label"><span class="cat-dot ${key}"></span>${meta.shortLabel}</span>
            <span class="legend-value">${summary.percentages[key].toFixed(1)}%</span>
          </div>
        `;
      })
      .join("");

    container.innerHTML = `
      <div class="donut-layout">
        <div class="donut-wrap">
          <svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" style="transform:rotate(-90deg);">
            <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#edf5ef" stroke-width="${stroke}" />
            ${svgCircles}
          </svg>
          <div class="donut-center">
            <strong>${Calc.formatKg(total, total >= 100 ? 0 : 1)}</strong>
            <span>${centerSub}</span>
          </div>
        </div>
        <div class="chart-legend">${legendHtml}</div>
      </div>
    `;

    container.querySelectorAll(".donut-slice").forEach((el) => {
      const s = slices.find((item) => item.key === el.dataset.key);
      if (!s) return;
      el.addEventListener("mouseenter", () => { el.style.strokeWidth = `${stroke + 5}`; });
      el.addEventListener("mouseleave", () => { el.style.strokeWidth = `${stroke}`; });
      bindTooltip(
        el,
        `<strong>${s.label}</strong>${Calc.formatKg(s.val)} kg CO2e (${s.pct.toFixed(1)}%)`
      );
    });
  }

  // Smooth Area / Line Chart with optional goal dashed reference line
  function renderAreaLine(container, data, options = {}) {
    const height = options.height || 245;
    const width = 640;
    const pad = { top: 20, right: 18, bottom: 34, left: 46 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;

    const rawMax = Math.max(
      ...data.map((d) => d.total || 0),
      options.goalLine || 0,
      2
    );
    const maxVal = niceMax(rawMax * 1.12);
    const stepX = data.length > 1 ? plotW / (data.length - 1) : plotW;

    const xOf = (i) => pad.left + (data.length > 1 ? i * stepX : plotW / 2);
    const yOf = (v) => pad.top + plotH - (v / maxVal) * plotH;

    // Horizontal grid lines (4 ticks)
    let gridHtml = "";
    for (let i = 0; i <= 4; i++) {
      const v = (maxVal / 4) * i;
      const y = yOf(v);
      gridHtml += `
        <line x1="${pad.left}" y1="${y}" x2="${width - pad.right}" y2="${y}" stroke="#e2ede5" stroke-width="1" />
        <text x="${pad.left - 10}" y="${y + 4}" text-anchor="end" font-size="11" fill="#647d6e" font-weight="500">${v % 1 === 0 ? v : v.toFixed(1)}</text>
      `;
    }

    // Goal reference line
    let goalHtml = "";
    if (options.goalLine && options.goalLine <= maxVal) {
      const gy = yOf(options.goalLine);
      goalHtml = `
        <line x1="${pad.left}" y1="${gy}" x2="${width - pad.right}" y2="${gy}" stroke="#d97706" stroke-width="1.5" stroke-dasharray="5 5" />
        <text x="${width - pad.right - 2}" y="${gy - 6}" text-anchor="end" font-size="10.5" fill="#b45309" font-weight="700">Goal: ${options.goalLine} kg</text>
      `;
    }

    // Build smooth line path
    const pts = data.map((d, i) => ({ x: xOf(i), y: yOf(d.total || 0), d }));
    let lineD = "";
    if (pts.length) {
      lineD = `M ${pts[0].x} ${pts[0].y}`;
      for (let i = 1; i < pts.length; i++) {
        const prev = pts[i - 1];
        const curr = pts[i];
        const cpX = (prev.x + curr.x) / 2;
        lineD += ` C ${cpX} ${prev.y}, ${cpX} ${curr.y}, ${curr.x} ${curr.y}`;
      }
    }
    const areaD = pts.length
      ? `${lineD} L ${pts[pts.length - 1].x} ${pad.top + plotH} L ${pts[0].x} ${pad.top + plotH} Z`
      : "";

    const gradId = "ecoAreaGrad_" + Math.random().toString(36).slice(2, 7);

    // X labels (skip some if dense)
    const labelEvery = data.length > 16 ? Math.ceil(data.length / 8) : data.length > 10 ? 2 : 1;
    const xLabelsHtml = pts
      .map((p, i) => {
        if (i % labelEvery !== 0 && i !== pts.length - 1) return "";
        return `<text x="${p.x}" y="${height - 10}" text-anchor="middle" font-size="11" fill="#647d6e" font-weight="500">${p.d.label}</text>`;
      })
      .join("");

    const dotsHtml = pts
      .map(
        (p, i) => `
          <circle class="line-point" data-idx="${i}" cx="${p.x}" cy="${p.y}" r="${data.length > 16 ? 3.5 : 4.5}" fill="#ffffff" stroke="#16a34a" stroke-width="2.5" style="cursor:pointer;transition:r 0.12s ease;" />
          <circle class="line-hit" data-idx="${i}" cx="${p.x}" cy="${p.y}" r="12" fill="transparent" style="cursor:pointer;" />
        `
      )
      .join("");

    container.innerHTML = `
      <svg viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="Emissions trend chart">
        <defs>
          <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#22c55e" stop-opacity="0.32" />
            <stop offset="100%" stop-color="#22c55e" stop-opacity="0.02" />
          </linearGradient>
        </defs>
        ${gridHtml}
        ${goalHtml}
        <path d="${areaD}" fill="url(#${gradId})" />
        <path d="${lineD}" fill="none" stroke="#16a34a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
        ${xLabelsHtml}
        ${dotsHtml}
      </svg>
    `;

    container.querySelectorAll(".line-hit").forEach((hit) => {
      const idx = Number(hit.dataset.idx);
      const item = data[idx];
      const dot = container.querySelector(`.line-point[data-idx="${idx}"]`);
      hit.addEventListener("mouseenter", () => { if (dot) dot.setAttribute("r", "6.5"); });
      hit.addEventListener("mouseleave", () => { if (dot) dot.setAttribute("r", data.length > 16 ? "3.5" : "4.5"); });
      const breakdown = item.transport !== undefined
        ? `<div style="margin-top:4px;font-size:0.72rem;color:#dcfce7;">
             Transport: ${Calc.formatKg(item.transport)} · Food: ${Calc.formatKg(item.food)}<br/>
             Electricity: ${Calc.formatKg(item.electricity)} · Waste: ${Calc.formatKg(item.waste)}
           </div>`
        : "";
      bindTooltip(
        hit,
        `<strong>${item.date ? Calc.formatFullDate(item.date) : item.label}</strong>
         Total: <b>${Calc.formatKg(item.total)} kg CO2e</b>${breakdown}`
      );
    });
  }

  // Stacked Category Bar Chart
  function renderStackedBars(container, data, options = {}) {
    const height = options.height || 260;
    const width = 640;
    const pad = { top: 18, right: 16, bottom: 38, left: 48 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;

    const cats = ["transport", "food", "electricity", "waste"];
    const maxVal = niceMax(Math.max(...data.map((d) => d.total || 0), 2) * 1.1);
    const slotW = data.length ? plotW / data.length : plotW;
    const barW = Math.min(48, Math.max(10, slotW * 0.6));

    let gridHtml = "";
    for (let i = 0; i <= 4; i++) {
      const v = (maxVal / 4) * i;
      const y = pad.top + plotH - (v / maxVal) * plotH;
      gridHtml += `
        <line x1="${pad.left}" y1="${y}" x2="${width - pad.right}" y2="${y}" stroke="#e2ede5" stroke-width="1" />
        <text x="${pad.left - 10}" y="${y + 4}" text-anchor="end" font-size="11" fill="#647d6e">${v % 1 === 0 ? v : v.toFixed(1)}</text>
      `;
    }

    const labelEvery = data.length > 14 ? Math.ceil(data.length / 8) : 1;
    let barsHtml = "";
    data.forEach((d, i) => {
      const x = pad.left + i * slotW + (slotW - barW) / 2;
      let yCursor = pad.top + plotH;

      cats.forEach((cat) => {
        const val = Number(d[cat]) || 0;
        if (val <= 0) return;
        const h = Math.max(2, (val / maxVal) * plotH);
        yCursor -= h;
        barsHtml += `<rect x="${x}" y="${yCursor}" width="${barW}" height="${h}" fill="${F.CATEGORIES[cat].color}" rx="2" class="bar-seg" data-idx="${i}" />`;
      });

      // Transparent hover target over full column
      barsHtml += `<rect x="${pad.left + i * slotW}" y="${pad.top}" width="${slotW}" height="${plotH}" fill="transparent" class="bar-hit" data-idx="${i}" style="cursor:pointer;" />`;

      if (i % labelEvery === 0 || i === data.length - 1) {
        barsHtml += `<text x="${x + barW / 2}" y="${height - 12}" text-anchor="middle" font-size="11" fill="#647d6e" font-weight="500">${d.label}</text>`;
      }
    });

    const legendInline = cats
      .map(
        (c) => `<span style="display:inline-flex;align-items:center;gap:6px;font-size:0.75rem;color:#3c5446;font-weight:600;">
          <span class="cat-dot ${c}"></span>${F.CATEGORIES[c].shortLabel}
        </span>`
      )
      .join("");

    container.innerHTML = `
      <svg viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="Category stacked bar chart">
        ${gridHtml}
        ${barsHtml}
      </svg>
      <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:14px;margin-top:8px;">${legendInline}</div>
    `;

    container.querySelectorAll(".bar-hit").forEach((hit) => {
      const idx = Number(hit.dataset.idx);
      const item = data[idx];
      bindTooltip(
        hit,
        `<strong>${item.rangeLabel || item.date || item.label}</strong>
         Total: <b>${Calc.formatKg(item.total)} kg CO2e</b>
         <div style="margin-top:4px;font-size:0.72rem;color:#dcfce7;">
           Transport: ${Calc.formatKg(item.transport || 0)} kg<br/>
           Food: ${Calc.formatKg(item.food || 0)} kg<br/>
           Electricity: ${Calc.formatKg(item.electricity || 0)} kg<br/>
           Waste: ${Calc.formatKg(item.waste || 0)} kg
         </div>`
      );
    });
  }

  // Simple Single-Series Bar Chart (e.g., Weekday Averages)
  function renderSimpleBars(container, data, options = {}) {
    const color = options.color || "#16a34a";
    const height = options.height || 230;
    const width = 560;
    const pad = { top: 20, right: 16, bottom: 32, left: 44 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;

    const maxVal = niceMax(Math.max(...data.map((d) => d.total || 0), 2) * 1.15);
    const slotW = data.length ? plotW / data.length : plotW;
    const barW = Math.min(44, Math.max(14, slotW * 0.56));
    const gradId = "ecoBarGrad_" + Math.random().toString(36).slice(2, 7);

    let gridHtml = "";
    for (let i = 0; i <= 4; i++) {
      const v = (maxVal / 4) * i;
      const y = pad.top + plotH - (v / maxVal) * plotH;
      gridHtml += `
        <line x1="${pad.left}" y1="${y}" x2="${width - pad.right}" y2="${y}" stroke="#e2ede5" stroke-width="1" />
        <text x="${pad.left - 8}" y="${y + 4}" text-anchor="end" font-size="11" fill="#647d6e">${v % 1 === 0 ? v : v.toFixed(1)}</text>
      `;
    }

    let barsHtml = "";
    data.forEach((d, i) => {
      const x = pad.left + i * slotW + (slotW - barW) / 2;
      const h = (d.total || 0) > 0 ? Math.max(3, ((d.total || 0) / maxVal) * plotH) : 0;
      const y = pad.top + plotH - h;
      barsHtml += `
        ${h > 0 ? `<rect class="simple-bar" data-idx="${i}" x="${x}" y="${y}" width="${barW}" height="${h}" rx="6" fill="url(#${gradId})" style="pointer-events:none;" />` : ""}
        <rect class="simple-bar-hit" data-idx="${i}" x="${pad.left + i * slotW}" y="${pad.top}" width="${slotW}" height="${plotH}" fill="transparent" style="cursor:pointer;" />
        <text x="${x + barW / 2}" y="${height - 10}" text-anchor="middle" font-size="11" fill="#647d6e" font-weight="600">${d.label}</text>
      `;
    });

    container.innerHTML = `
      <svg viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="Average emissions bar chart">
        <defs>
          <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${color}" stop-opacity="0.95" />
            <stop offset="100%" stop-color="#0d9488" stop-opacity="0.72" />
          </linearGradient>
        </defs>
        ${gridHtml}
        ${barsHtml}
      </svg>
    `;

    container.querySelectorAll(".simple-bar-hit").forEach((bar) => {
      const item = data[Number(bar.dataset.idx)];
      bindTooltip(
        bar,
        `<strong>${item.label}</strong>Avg: <b>${Calc.formatKg(item.total)} kg CO2e / day</b>`
      );
    });
  }

  return {
    renderDonut,
    renderAreaLine,
    renderStackedBars,
    renderSimpleBars,
    hideTooltip
  };
})();
