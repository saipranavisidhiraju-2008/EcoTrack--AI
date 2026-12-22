/* ==========================================================================
   EcoTrack AI — Main Application Controller
   ========================================================================== */

(function () {
  const F = window.EcoFactors;
  const Calc = window.EcoCalc;
  const Store = window.EcoStorage;
  const Tips = window.EcoTips;
  const UI = window.EcoUI;
  const Charts = window.EcoCharts;
  const AI = window.EcoAI;

  const VIEW_META = {
    dashboard: {
      title: "Dashboard",
      subtitle: "Your daily carbon footprint overview, category shares, and eco insights"
    },
    transport: {
      title: "Transportation Tracker",
      subtitle: "Log commutes, public transit, flights, and zero-carbon trips"
    },
    food: {
      title: "Food & Food Waste Tracker",
      subtitle: "Estimate meal emissions and the impact of uneaten food waste"
    },
    electricity: {
      title: "Electricity Tracker",
      subtitle: "Calculate emissions from home and workspace electricity usage (kWh)"
    },
    waste: {
      title: "Waste Tracker",
      subtitle: "Track plastic, paper, organic, metal, glass, e-waste, and general waste"
    },
    ai: {
      title: "AI Carbon Analysis",
      subtitle: "Personalized hotspot detection, Eco Score, and reduction simulator"
    },
    reports: {
      title: "Reports & Analytics",
      subtitle: "Daily, weekly, and monthly emission breakdowns and exportable reports"
    },
    history: {
      title: "Activity History",
      subtitle: "Search, inspect, edit, or delete your saved carbon records"
    },
    tips: {
      title: "Eco Recommendations",
      subtitle: "Practical low-carbon habits, reusable swaps, and daily eco pledges"
    }
  };

  const state = {
    currentView: "dashboard",
    dashboardDays: 7,
    aiDays: 7,
    reportPeriod: "weekly",
    dailyTipOffset: 0,
    historyFilter: {
      search: "",
      category: "all",
      range: "all",
      sort: "newest"
    },
    tipsFilter: "all",
    simValues: {
      transitPct: 30,
      plantMealsPerWeek: 3,
      elecPct: 15,
      wasteDivertPct: 50
    }
  };

  // Helper shortcuts
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function hydrateIcons(root = document) {
    $$("[data-icon]", root).forEach((el) => {
      el.innerHTML = UI.icon(el.dataset.icon);
    });
  }

  function formatDetailsSummary(r) {
    const d = r.details || {};
    if (r.category === "transport") {
      const m = F.TRANSPORT[d.mode]?.label || d.mode || "Trip";
      const dist = (Number(d.distanceKm) || 0) * (d.roundTrip ? 2 : 1);
      const pax = Number(d.passengers) > 1 ? ` · ${d.passengers} pax` : "";
      const rt = d.roundTrip ? " (round trip)" : "";
      return `${m} · ${dist} km${rt}${pax}`;
    }
    if (r.category === "food") {
      const f = F.FOOD[d.foodType]?.label || d.foodType || "Meal";
      const srv = Number(d.servings) || 1;
      const wg = Number(d.wasteGrams) || 0;
      return `${f} · ${srv} srv${wg > 0 ? ` · ${wg}g waste` : ""}`;
    }
    if (r.category === "electricity") {
      const g = F.ELECTRICITY_GRIDS[d.gridType]?.label || "Grid";
      return `${d.kwh || 0} kWh · ${g.split("(")[0].trim()}`;
    }
    if (r.category === "waste") {
      const wt = F.WASTE_TYPES[d.wasteType]?.label || "Waste";
      const disp = F.DISPOSAL_METHODS[d.disposal]?.label || d.disposal || "";
      return `${wt} · ${d.weightKg || 0} kg · ${disp.split("(")[0].trim()}`;
    }
    return "";
  }

  // Update global chrome (sidebar goal meter, topbar badge, history count)
  function updateChrome() {
    const activities = Store.getActivities();
    const settings = Store.getSettings();
    const todayKey = Calc.toDateKey();
    const todayTotal = Calc.summarizeRecords(
      activities.filter((r) => r.date === todayKey)
    ).total;
    const goal = Math.max(0.5, Number(settings.dailyGoalKg) || 10);
    const pct = Math.min(100, (todayTotal / goal) * 100);

    $("#navHistoryCount").textContent = activities.length;
    $("#sidebarGoalUsed").textContent = `${Calc.formatKg(todayTotal, 1)} kg`;
    $("#sidebarGoalTarget").textContent = `of ${Calc.formatKg(goal, 1)} kg`;

    const bar = $("#sidebarGoalBar");
    bar.style.width = `${pct}%`;
    bar.className = "progress-fill" + (todayTotal > goal ? " danger" : pct >= 80 ? " warning" : "");

    const dot = $("#ecoStatusDot");
    const txt = $("#ecoStatusText");
    if (todayTotal <= goal * 0.8) {
      dot.className = "eco-status-dot";
      txt.textContent = `On Track · ${Calc.formatKg(todayTotal, 1)} kg today`;
    } else if (todayTotal <= goal) {
      dot.className = "eco-status-dot warning";
      txt.textContent = `Near Goal · ${Calc.formatKg(todayTotal, 1)} kg today`;
    } else {
      dot.className = "eco-status-dot danger";
      txt.textContent = `Over Goal · ${Calc.formatKg(todayTotal, 1)} kg today`;
    }
  }

  function navigateTo(view, updateHash = true) {
    if (!VIEW_META[view]) view = "dashboard";
    state.currentView = view;

    if (Charts.hideTooltip) Charts.hideTooltip();

    if (updateHash && window.location.hash !== `#${view}`) {
      try {
        history.replaceState(null, "", `#${view}`);
      } catch {
        // Ignore history API restrictions
      }
    }

    $$(".view-section").forEach((s) => s.classList.remove("active"));
    $(`#view-${view}`).classList.add("active");

    $$(".nav-item").forEach((btn) => btn.classList.toggle("active", btn.dataset.view === view));
    $$(".mobile-nav-btn").forEach((btn) => {
      const target = btn.dataset.view;
      const isTrackGroup = target === "transport" && ["transport", "food", "electricity", "waste"].includes(view);
      btn.classList.toggle("active", target === view || isTrackGroup);
    });

    $("#topbarTitle").textContent = VIEW_META[view].title;
    $("#topbarSubtitle").textContent = VIEW_META[view].subtitle;

    // Close mobile sidebar if open
    $("#sidebar").classList.remove("open");
    $("#sidebarBackdrop").classList.remove("open");

    renderCurrentView();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function renderTrackerSwitcher(activeView) {
    const tabs = [
      { id: "transport", label: "Transportation", icon: "car" },
      { id: "food", label: "Food & Food Waste", icon: "food" },
      { id: "electricity", label: "Electricity", icon: "bolt" },
      { id: "waste", label: "Waste", icon: "recycle" }
    ];
    return `
      <div class="tracker-switcher mb-4" role="tablist" aria-label="Switch carbon tracker">
        ${tabs.map((t) => `
          <button type="button" role="tab" aria-selected="${t.id === activeView}" class="tracker-tab ${t.id === activeView ? "active" : ""}" data-tracker-go="${t.id}">
            <span class="tracker-tab-icon">${UI.icon(t.icon)}</span>
            <span>${t.label}</span>
          </button>
        `).join("")}
      </div>
    `;
  }

  function bindTrackerSwitcher(root) {
    $$("[data-tracker-go]", root).forEach((btn) => {
      btn.addEventListener("click", () => navigateTo(btn.dataset.trackerGo));
    });
  }

  function renderCurrentView() {
    updateChrome();
    switch (state.currentView) {
      case "dashboard": renderDashboard(); break;
      case "transport": renderTransportTracker(); break;
      case "food": renderFoodTracker(); break;
      case "electricity": renderElectricityTracker(); break;
      case "waste": renderWasteTracker(); break;
      case "ai": renderAIView(); break;
      case "reports": renderReportsView(); break;
      case "history": renderHistoryView(); break;
      case "tips": renderTipsView(); break;
    }
  }

  /* ========================================================================
     1. DASHBOARD VIEW
     ======================================================================== */
  function renderDashboard() {
    const el = $("#view-dashboard");
    const activities = Store.getActivities();
    const settings = Store.getSettings();
    const todayKey = Calc.toDateKey();

    const todaySum = Calc.summarizeRecords(activities.filter((r) => r.date === todayKey));
    const weekRecords = Calc.filterByRange(activities, Calc.daysAgoKey(6), todayKey);
    const prevWeekRecords = Calc.filterByRange(activities, Calc.daysAgoKey(13), Calc.daysAgoKey(7));
    const weekSum = Calc.summarizeRecords(weekRecords);
    const prevWeekSum = Calc.summarizeRecords(prevWeekRecords);
    const allSum = Calc.summarizeRecords(activities);

    const chartDays = state.dashboardDays;
    const rangeSeries = Calc.getRangeSeries(activities, chartDays);
    const rangeSum = Calc.summarizeRecords(
      Calc.filterByRange(activities, Calc.daysAgoKey(chartDays - 1), todayKey)
    );

    const weekDelta = Calc.pctChange(weekSum.total, prevWeekSum.total);
    const dailyAvg7 = Calc.round(weekSum.total / 7, 2);
    const eq7 = Calc.getEquivalents(dailyAvg7);
    const tip = Tips.getDailyTip(state.dailyTipOffset);
    const bookmarks = Store.getBookmarks();
    const isBookmarked = bookmarks.includes(tip.id);

    const recent = [...activities].slice(0, 6);

    el.innerHTML = `
      <!-- Hero Welcome Banner -->
      <div class="hero-banner mb-5">
        <div class="hero-content">
          <div class="hero-eyebrow">${UI.icon("leaf").replace("<svg", '<svg width="14" height="14"')} Track Your Carbon. Protect Our Planet.</div>
          <h2>Welcome back, ${UI.escapeHtml(settings.userName)}!</h2>
          <p>
            ${weekSum.total > 0
              ? `This week your footprint is <strong>${Calc.formatKg(weekSum.total)} kg CO2e</strong> (${Calc.formatKg(dailyAvg7)} kg/day avg). Your top emission source is <strong>${F.CATEGORIES[Object.entries(weekSum.totals).sort((a,b) => b[1]-a[1])[0][0]].label}</strong> — log today's habits or explore AI tips to reduce it.`
              : activities.length
                ? `You have ${activities.length} saved activity record${activities.length === 1 ? "" : "s"}, and nothing logged in the last 7 days yet. Log today's habits to see fresh weekly trends and AI insights!`
                : `Begin tracking your everyday transportation, food, electricity, and waste habits to understand and lower your personal carbon footprint.`}
          </p>
          <div class="hero-actions">
            <button type="button" class="btn btn-light" data-go="transport">${UI.icon("plus")} Track Activity</button>
            <button type="button" class="btn btn-outline-light" data-go="ai">${UI.icon("sparkles")} AI Carbon Analysis</button>
          </div>
        </div>
        <div class="hero-illustration">${UI.HERO_ILLUSTRATION}</div>
      </div>

      <!-- Quick Track Buttons -->
      <div class="quick-track-grid mb-5">
        <button type="button" class="quick-track-btn" data-go="transport">
          <span class="kpi-icon blue">${UI.icon("car")}</span>
          <div><strong>Transportation</strong><span>Car, bus, train, flight</span></div>
        </button>
        <button type="button" class="quick-track-btn" data-go="food">
          <span class="kpi-icon amber">${UI.icon("food")}</span>
          <div><strong>Food &amp; Waste</strong><span>Daily meals &amp; leftovers</span></div>
        </button>
        <button type="button" class="quick-track-btn" data-go="electricity">
          <span class="kpi-icon violet">${UI.icon("bolt")}</span>
          <div><strong>Electricity</strong><span>Usage in kWh &amp; grid</span></div>
        </button>
        <button type="button" class="quick-track-btn" data-go="waste">
          <span class="kpi-icon teal">${UI.icon("recycle")}</span>
          <div><strong>Waste</strong><span>Plastic, paper, organic</span></div>
        </button>
      </div>

      <!-- KPI Summary Cards -->
      <div class="grid grid-4 mb-5">
        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Today's Emissions</span>
            <span class="kpi-icon green">${UI.icon("leaf")}</span>
          </div>
          <div class="kpi-value">${Calc.formatKg(todaySum.total)}<span class="kpi-unit">kg CO2e</span></div>
          <div class="kpi-footer">
            <span>Goal: ${Calc.formatKg(settings.dailyGoalKg, 1)} kg/day</span>
            <span class="delta-badge ${todaySum.total <= settings.dailyGoalKg ? "good" : "bad"}">
              ${todaySum.total <= settings.dailyGoalKg ? "Under goal" : "Over goal"}
            </span>
          </div>
        </div>

        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Weekly Total (7 Days)</span>
            <span class="kpi-icon blue">${UI.icon("chart")}</span>
          </div>
          <div class="kpi-value">${Calc.formatKg(weekSum.total)}<span class="kpi-unit">kg CO2e</span></div>
          <div class="kpi-footer">
            <span>vs previous 7 days</span>
            <span class="delta-badge ${weekDelta === null ? "neutral" : weekDelta <= 0 ? "good" : "bad"}">
              ${weekDelta === null ? "New" : `${weekDelta > 0 ? "+" : ""}${weekDelta}%`}
            </span>
          </div>
        </div>

        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Total Logged CO2e</span>
            <span class="kpi-icon amber">${UI.icon("globe")}</span>
          </div>
          <div class="kpi-value">${Calc.formatKg(allSum.total, allSum.total >= 100 ? 1 : 2)}<span class="kpi-unit">kg CO2e</span></div>
          <div class="kpi-footer">
            <span>${allSum.count} activity records</span>
            <span class="delta-badge neutral">${Calc.round(allSum.total / 1000, 2)} t total</span>
          </div>
        </div>

        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">7-Day Daily Average</span>
            <span class="kpi-icon violet">${UI.icon("target")}</span>
          </div>
          <div class="kpi-value">${Calc.formatKg(dailyAvg7)}<span class="kpi-unit">kg/day</span></div>
          <div class="kpi-footer">
            <span>Global avg: ${F.BENCHMARKS.globalDailyAvgKg} kg/day</span>
            <span class="delta-badge ${dailyAvg7 <= F.BENCHMARKS.globalDailyAvgKg ? "good" : "bad"}">
              ${eq7.annualizedTonnes} t/yr
            </span>
          </div>
        </div>
      </div>

      <!-- Daily Eco Tip Spotlight -->
      <div class="tip-spotlight mb-5">
        <div class="tip-spotlight-icon">${UI.icon("bulb").replace("<svg", '<svg width="24" height="24"')}</div>
        <div class="tip-spotlight-body">
          <div class="eyebrow">Daily Environmental Tip · ${UI.escapeHtml(tip.group)}</div>
          <p><strong>${UI.escapeHtml(tip.title)}:</strong> ${UI.escapeHtml(tip.body)}</p>
        </div>
        <div class="tip-spotlight-actions">
          <button type="button" class="bookmark-btn ${isBookmarked ? "saved" : ""}" id="dashBookmarkTipBtn" title="Bookmark tip">
            <span style="width:17px;height:17px;display:flex;">${isBookmarked ? UI.icon("bookmarkFilled") : UI.icon("bookmark")}</span>
          </button>
          <button type="button" class="btn btn-secondary btn-sm" id="dashNextTipBtn">Next Tip</button>
        </div>
      </div>

      <!-- Charts Row -->
      <div class="grid grid-asym mb-5">
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Emission Trend</h3>
              <p class="card-subtitle">Daily carbon footprint (kg CO2e) vs your ${Calc.formatKg(settings.dailyGoalKg, 1)} kg goal</p>
            </div>
            <div class="segmented" role="tablist">
              <button type="button" class="seg-btn ${chartDays === 7 ? "active" : ""}" data-dash-days="7">7 Days</button>
              <button type="button" class="seg-btn ${chartDays === 30 ? "active" : ""}" data-dash-days="30">30 Days</button>
            </div>
          </div>
          <div class="chart-container" id="dashTrendChart"></div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Category Share</h3>
              <p class="card-subtitle">Last ${chartDays} days emission percentages (sum = 100%)</p>
            </div>
          </div>
          <div id="dashDonutChart"></div>
        </div>
      </div>

      <!-- Bottom Row: Category Contributions + Recent Activity -->
      <div class="grid grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Category Contributions</h3>
              <p class="card-subtitle">Transportation, food, electricity &amp; waste (last ${chartDays} days)</p>
            </div>
            <button type="button" class="btn btn-soft btn-sm" data-go="reports">Full Report</button>
          </div>
          <div class="cat-breakdown-list">
            ${["transport", "food", "electricity", "waste"].map((k) => {
              const meta = F.CATEGORIES[k];
              const val = rangeSum.totals[k];
              const pct = rangeSum.percentages[k];
              return `
                <div>
                  <div class="cat-row-head">
                    <span class="cat-row-title"><span class="cat-dot ${k}"></span>${meta.label}</span>
                    <span class="cat-row-meta">${Calc.formatKg(val)} kg<span>(${pct.toFixed(1)}%)</span></span>
                  </div>
                  <div class="progress-track lg">
                    <div class="progress-fill ${k}" style="width:${pct}%"></div>
                  </div>
                </div>
              `;
            }).join("")}
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Recent Activities</h3>
              <p class="card-subtitle">Latest logged entries saved in localStorage</p>
            </div>
            <button type="button" class="btn btn-soft btn-sm" data-go="history">View All</button>
          </div>
          ${recent.length ? `
            <div class="activity-list">
              ${recent.map((r) => `
                <div class="activity-item">
                  <span class="kpi-icon ${r.category === "transport" ? "blue" : r.category === "food" ? "amber" : r.category === "electricity" ? "violet" : "teal"}">
                    ${UI.categoryIcon(r.category)}
                  </span>
                  <div class="activity-meta">
                    <strong>${UI.escapeHtml(r.title)}</strong>
                    <span>${Calc.formatShortDate(r.date)} · ${UI.escapeHtml(formatDetailsSummary(r))}</span>
                  </div>
                  <div class="activity-val">
                    <strong>${Calc.formatKg(r.emissions)} kg</strong>
                    <span>CO2e</span>
                  </div>
                </div>
              `).join("")}
            </div>
          ` : `
            <div class="empty-state">
              ${UI.EMPTY_ILLUSTRATION}
              <h4>No activities yet</h4>
              <p>Log your first meal, trip, or meter reading to see it here.</p>
              <button type="button" class="btn btn-primary btn-sm" data-go="transport">Start Tracking</button>
            </div>
          `}
        </div>
      </div>
    `;

    // Draw interactive charts
    Charts.renderAreaLine($("#dashTrendChart"), rangeSeries, {
      goalLine: settings.dailyGoalKg,
      height: 255
    });
    Charts.renderDonut($("#dashDonutChart"), rangeSum, `kg (${chartDays}d)`);

    // Wire events
    $$("[data-go]", el).forEach((b) => b.addEventListener("click", () => navigateTo(b.dataset.go)));
    $$("[data-dash-days]", el).forEach((b) => {
      b.addEventListener("click", () => {
        state.dashboardDays = Number(b.dataset.dashDays);
        renderDashboard();
      });
    });
    $("#dashNextTipBtn").addEventListener("click", () => {
      state.dailyTipOffset += 1;
      renderDashboard();
    });
    $("#dashBookmarkTipBtn").addEventListener("click", () => {
      Store.toggleBookmark(tip.id);
      UI.showToast(
        Store.getBookmarks().includes(tip.id) ? "Tip saved to bookmarks" : "Tip removed from bookmarks",
        "info"
      );
      renderDashboard();
    });
  }

  /* ========================================================================
     SHARED TRACKER RECENT MINI-LIST
     ======================================================================== */
  function renderTrackerRecentList(category) {
    const list = Store.getActivities().filter((r) => r.category === category).slice(0, 5);
    if (!list.length) {
      return `<p style="font-size:0.84rem;color:var(--text-muted);">No ${category} entries recorded yet. Submit the form above to add your first one!</p>`;
    }
    return `
      <div class="activity-list">
        ${list.map((r) => `
          <div class="activity-item">
            <div class="activity-meta">
              <strong>${UI.escapeHtml(r.title)}</strong>
              <span>${Calc.formatShortDate(r.date)} · ${UI.escapeHtml(formatDetailsSummary(r))}</span>
            </div>
            <div class="activity-val">
              <strong>${Calc.formatKg(r.emissions)} kg</strong>
              <span>CO2e</span>
            </div>
            <button type="button" class="btn btn-ghost btn-icon" data-del-mini="${r.id}" title="Delete record">
              ${UI.icon("trash")}
            </button>
          </div>
        `).join("")}
      </div>
    `;
  }

  function bindMiniDeletes(root, rerender) {
    $$("[data-del-mini]", root).forEach((btn) => {
      btn.addEventListener("click", () => confirmDeleteActivity(btn.dataset.delMini, rerender));
    });
  }

  function setFieldError(input, msgEl, message) {
    if (message) {
      input.classList.add("invalid");
      msgEl.textContent = message;
      return false;
    }
    input.classList.remove("invalid");
    msgEl.textContent = "";
    return true;
  }

  function buildPreviewEquivalentsHtml(emissionsKg) {
    const eq = Calc.getEquivalents(emissionsKg);
    return `
      <div class="equiv-pill">
        <strong>${eq.carKm} km</strong>
        <span>Petrol car equivalent</span>
      </div>
      <div class="equiv-pill">
        <strong>${eq.phoneCharges.toLocaleString()}</strong>
        <span>Smartphone charges</span>
      </div>
    `;
  }

  /* ========================================================================
     2. TRANSPORTATION TRACKER
     ======================================================================== */
  function renderTransportTracker() {
    const el = $("#view-transport");
    const today = Calc.toDateKey();
    const modeOptions = Object.values(F.TRANSPORT)
      .map((m) => `<option value="${m.id}">${m.label} (${m.factor} kg CO2e/km)</option>`)
      .join("");

    el.innerHTML = `
      ${renderTrackerSwitcher("transport")}
      <div class="tracker-banner transport">
        <div class="tracker-banner-info">
          <div class="tracker-banner-icon" style="color:var(--cat-transport-dark);">${UI.icon("car")}</div>
          <div>
            <h3>Transportation Carbon Tracker</h3>
            <p>Select your travel mode, enter distance in kilometres, and see real-time CO2e calculation.</p>
          </div>
        </div>
        <span class="tag" style="background:#fff;color:var(--cat-transport-dark);">UK DEFRA 2024 Factors</span>
      </div>

      <div class="grid grid-tracker">
        <div class="card">
          <h3 class="card-title mb-4">Log a Trip</h3>
          <form id="transportForm" novalidate>
            <div class="form-grid">
              <div class="form-group">
                <label class="form-label" for="trMode">Transportation Type</label>
                <select id="trMode" class="form-control">${modeOptions}</select>
                <span class="form-error"></span>
              </div>

              <div class="form-group">
                <label class="form-label" for="trDistance">Distance Travelled (km)</label>
                <input type="number" id="trDistance" class="form-control" min="0.1" max="25000" step="0.1" value="12" placeholder="e.g., 15.5" required />
                <span class="form-error" id="trDistErr"></span>
              </div>

              <div class="form-group" id="trPaxGroup">
                <label class="form-label" for="trPassengers">
                  <span>Passengers Sharing Ride</span>
                  <span class="form-hint">Splits vehicle CO2e</span>
                </label>
                <input type="number" id="trPassengers" class="form-control" min="1" max="8" step="1" value="1" />
                <span class="form-error" id="trPaxErr"></span>
              </div>

              <div class="form-group">
                <label class="form-label" for="trDate">Date</label>
                <input type="date" id="trDate" class="form-control" value="${today}" max="${today}" required />
                <span class="form-error" id="trDateErr"></span>
              </div>

              <div class="form-group full">
                <label class="checkbox-row">
                  <input type="checkbox" id="trRoundTrip" />
                  <span>Round trip (automatically doubles the distance entered above)</span>
                </label>
              </div>

              <div class="form-group full">
                <label class="form-label" for="trTitle">
                  <span>Trip Label (optional)</span>
                  <span class="form-hint">Auto-filled if left blank</span>
                </label>
                <input type="text" id="trTitle" class="form-control" maxlength="80" placeholder="e.g., Office Commute, Grocery Run, Train to Airport" />
              </div>

              <div class="form-group full">
                <label class="form-label" for="trNotes">Notes (optional)</label>
                <input type="text" id="trNotes" class="form-control" maxlength="140" placeholder="Any extra details..." />
              </div>
            </div>

            <div class="form-actions">
              <button type="submit" class="btn btn-primary">${UI.icon("plus")} Save Transportation Record</button>
              <button type="button" class="btn btn-secondary" id="trResetBtn">Reset</button>
            </div>
          </form>
        </div>

        <div class="preview-card" id="trPreviewCard"></div>
      </div>

      <div class="card mt-5">
        <div class="card-header">
          <div>
            <h3 class="card-title">Recent Transportation Logs</h3>
            <p class="card-subtitle">Your last 5 saved journeys</p>
          </div>
          <button type="button" class="btn btn-soft btn-sm" id="trViewAllBtn">Manage All</button>
        </div>
        ${renderTrackerRecentList("transport")}
      </div>
    `;

    const modeEl = $("#trMode");
    const distEl = $("#trDistance");
    const paxEl = $("#trPassengers");
    const paxGroup = $("#trPaxGroup");
    const rtEl = $("#trRoundTrip");
    const dateEl = $("#trDate");
    const titleEl = $("#trTitle");
    const notesEl = $("#trNotes");

    function updatePreview() {
      const mode = modeEl.value;
      const meta = F.TRANSPORT[mode];
      paxGroup.style.display = meta.supportsCarpool ? "flex" : "none";
      const res = Calc.calcTransport({
        mode,
        distanceKm: distEl.value,
        passengers: paxEl.value,
        roundTrip: rtEl.checked
      });
      $("#trPreviewCard").innerHTML = `
        <div class="preview-label">Estimated Emissions</div>
        <div class="preview-value">${Calc.formatKg(res.emissions)} <span>kg CO2e</span></div>
        <div class="preview-breakdown">
          <div class="preview-row"><span>Mode</span><strong>${meta.label}</strong></div>
          <div class="preview-row"><span>Total Distance</span><strong>${res.effectiveDist} km</strong></div>
          <div class="preview-row"><span>Emission Factor</span><strong>${res.factor} kg/km</strong></div>
          ${meta.supportsCarpool ? `<div class="preview-row"><span>Passengers</span><strong>${res.passengers}</strong></div>` : ""}
        </div>
        <div class="preview-equivalents">${buildPreviewEquivalentsHtml(res.emissions)}</div>
        <div class="factor-note">
          <strong>Eco Tip:</strong> ${UI.escapeHtml(meta.altTip)}<br/>
          <span style="color:var(--text-muted);">Source: ${UI.escapeHtml(meta.source)}</span>
        </div>
      `;
    }

    [modeEl, distEl, paxEl, rtEl].forEach((input) => {
      input.addEventListener("input", updatePreview);
      input.addEventListener("change", updatePreview);
    });
    updatePreview();

    $("#trResetBtn").addEventListener("click", () => {
      $("#transportForm").reset();
      dateEl.value = today;
      distEl.value = "12";
      paxEl.value = "1";
      $$(".invalid", el).forEach((i) => i.classList.remove("invalid"));
      $$(".form-error", el).forEach((e) => { e.textContent = ""; });
      updatePreview();
    });

    $("#trViewAllBtn").addEventListener("click", () => {
      state.historyFilter.category = "transport";
      navigateTo("history");
    });

    $("#transportForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const dist = Number(distEl.value);
      const pax = Number(paxEl.value);
      let ok = true;
      ok = setFieldError(distEl, $("#trDistErr"), !distEl.value || isNaN(dist) || dist <= 0 || dist > 25000 ? "Enter a valid distance between 0.1 and 25,000 km." : "") && ok;
      if (F.TRANSPORT[modeEl.value].supportsCarpool) {
        ok = setFieldError(paxEl, $("#trPaxErr"), isNaN(pax) || pax < 1 || pax > 8 ? "Passengers must be between 1 and 8." : "") && ok;
      }
      ok = setFieldError(dateEl, $("#trDateErr"), !dateEl.value ? "Please choose a valid date." : dateEl.value > today ? "Date cannot be in the future." : "") && ok;
      if (!ok) return;

      const calc = Calc.calcTransport({
        mode: modeEl.value,
        distanceKm: dist,
        passengers: pax,
        roundTrip: rtEl.checked
      });
      const label = titleEl.value.trim() || `${calc.meta.label} (${calc.effectiveDist} km)`;
      Store.addActivity({
        category: "transport",
        title: label,
        date: dateEl.value,
        emissions: calc.emissions,
        notes: notesEl.value.trim(),
        details: {
          mode: modeEl.value,
          distanceKm: dist,
          passengers: calc.passengers,
          roundTrip: rtEl.checked
        }
      });
      UI.showToast(`Saved ${Calc.formatKg(calc.emissions)} kg CO2e transport record!`);
      renderTransportTracker();
      updateChrome();
    });

    bindTrackerSwitcher(el);
    bindMiniDeletes(el, () => { renderTransportTracker(); updateChrome(); });
  }

  /* ========================================================================
     3. FOOD & FOOD WASTE TRACKER
     ======================================================================== */
  function renderFoodTracker() {
    const el = $("#view-food");
    const today = Calc.toDateKey();
    const foodOptions = Object.values(F.FOOD)
      .map((m) => `<option value="${m.id}">${m.label} (${m.factor} kg CO2e / ${m.unit})</option>`)
      .join("");

    el.innerHTML = `
      ${renderTrackerSwitcher("food")}
      <div class="tracker-banner food">
        <div class="tracker-banner-info">
          <div class="tracker-banner-icon" style="color:var(--cat-food-dark);">${UI.icon("food")}</div>
          <div>
            <h3>Food &amp; Food Waste Tracker</h3>
            <p>Track daily meals by food category and include any uneaten food waste in grams.</p>
          </div>
        </div>
        <span class="tag" style="background:#fff;color:var(--cat-food-dark);">Waste: ${F.FOOD_WASTE_FACTOR.perKg} kg CO2e/kg</span>
      </div>

      <div class="grid grid-tracker">
        <div class="card">
          <h3 class="card-title mb-4">Log Daily Food &amp; Waste</h3>
          <form id="foodForm" novalidate>
            <div class="form-grid">
              <div class="form-group">
                <label class="form-label" for="fdCategory">Food Category</label>
                <select id="fdCategory" class="form-control">${foodOptions}</select>
                <span class="form-error"></span>
              </div>

              <div class="form-group">
                <label class="form-label" for="fdMealTime">Meal Time</label>
                <select id="fdMealTime" class="form-control">
                  <option value="Breakfast">Breakfast</option>
                  <option value="Lunch" selected>Lunch</option>
                  <option value="Dinner">Dinner</option>
                  <option value="Snack">Snack / Drink</option>
                </select>
                <span class="form-error"></span>
              </div>

              <div class="form-group">
                <label class="form-label" for="fdServings">Number of Servings</label>
                <input type="number" id="fdServings" class="form-control" min="0" max="20" step="0.25" value="1" required />
                <span class="form-error" id="fdSrvErr"></span>
              </div>

              <div class="form-group">
                <label class="form-label" for="fdWasteGrams">
                  <span>Food Waste (grams)</span>
                  <span class="form-hint">0 if no waste</span>
                </label>
                <input type="number" id="fdWasteGrams" class="form-control" min="0" max="10000" step="10" value="0" placeholder="e.g., 120" />
                <span class="form-error" id="fdWasteErr"></span>
              </div>

              <div class="form-group">
                <label class="form-label" for="fdDate">Date</label>
                <input type="date" id="fdDate" class="form-control" value="${today}" max="${today}" required />
                <span class="form-error" id="fdDateErr"></span>
              </div>

              <div class="form-group">
                <label class="form-label" for="fdTitle">Food / Meal Name</label>
                <input type="text" id="fdTitle" class="form-control" maxlength="80" placeholder="e.g., Lentil Curry, Chicken Wrap" />
              </div>

              <div class="form-group full">
                <label class="form-label" for="fdNotes">Food Waste Details / Notes (optional)</label>
                <input type="text" id="fdNotes" class="form-control" maxlength="140" placeholder="e.g., Uneaten rice leftovers, expired salad greens" />
              </div>
            </div>

            <div class="form-actions">
              <button type="submit" class="btn btn-primary">${UI.icon("plus")} Save Food Record</button>
              <button type="button" class="btn btn-secondary" id="fdResetBtn">Reset</button>
            </div>
          </form>
        </div>

        <div class="preview-card" id="fdPreviewCard"></div>
      </div>

      <div class="card mt-5">
        <div class="card-header">
          <div>
            <h3 class="card-title">Recent Food Logs</h3>
            <p class="card-subtitle">Your last 5 saved meals and food waste entries</p>
          </div>
          <button type="button" class="btn btn-soft btn-sm" id="fdViewAllBtn">Manage All</button>
        </div>
        ${renderTrackerRecentList("food")}
      </div>
    `;

    const catEl = $("#fdCategory");
    const srvEl = $("#fdServings");
    const wasteEl = $("#fdWasteGrams");
    const mealEl = $("#fdMealTime");
    const dateEl = $("#fdDate");
    const titleEl = $("#fdTitle");
    const notesEl = $("#fdNotes");

    // Default to a balanced option so new users see realistic comparison
    catEl.value = "vegetarian";

    function updatePreview() {
      const res = Calc.calcFood({
        foodType: catEl.value,
        servings: srvEl.value,
        wasteGrams: wasteEl.value
      });
      $("#fdPreviewCard").innerHTML = `
        <div class="preview-label">Estimated Emissions</div>
        <div class="preview-value">${Calc.formatKg(res.emissions)} <span>kg CO2e</span></div>
        <div class="preview-breakdown">
          <div class="preview-row"><span>Food Production</span><strong>${Calc.formatKg(res.mealEmissions)} kg</strong></div>
          <div class="preview-row"><span>Food Waste Impact</span><strong>${Calc.formatKg(res.wasteEmissions)} kg</strong></div>
          <div class="preview-row"><span>Category Factor</span><strong>${res.factor} kg / srv</strong></div>
          <div class="preview-row"><span>Waste Factor</span><strong>${res.wasteFactor} kg / kg</strong></div>
        </div>
        <div class="preview-equivalents">${buildPreviewEquivalentsHtml(res.emissions)}</div>
        <div class="factor-note">
          <strong>Eco Tip:</strong> ${UI.escapeHtml(res.meta.altTip)}<br/>
          <span style="color:var(--text-muted);">Source: ${UI.escapeHtml(res.meta.source)}</span>
        </div>
      `;
    }

    [catEl, srvEl, wasteEl].forEach((input) => {
      input.addEventListener("input", updatePreview);
      input.addEventListener("change", updatePreview);
    });
    updatePreview();

    $("#fdResetBtn").addEventListener("click", () => {
      $("#foodForm").reset();
      catEl.value = "vegetarian";
      dateEl.value = today;
      srvEl.value = "1";
      wasteEl.value = "0";
      $$(".invalid", el).forEach((i) => i.classList.remove("invalid"));
      $$(".form-error", el).forEach((e) => { e.textContent = ""; });
      updatePreview();
    });

    $("#fdViewAllBtn").addEventListener("click", () => {
      state.historyFilter.category = "food";
      navigateTo("history");
    });

    $("#foodForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const srv = Number(srvEl.value);
      const wg = Number(wasteEl.value || 0);
      let ok = true;
      const bothZero = srv === 0 && wg === 0;
      ok = setFieldError(srvEl, $("#fdSrvErr"), srvEl.value === "" || isNaN(srv) || srv < 0 || srv > 20 || bothZero ? (bothZero ? "Enter servings or food waste greater than 0." : "Enter servings between 0 and 20.") : "") && ok;
      ok = setFieldError(wasteEl, $("#fdWasteErr"), isNaN(wg) || wg < 0 || wg > 10000 ? "Food waste must be between 0 and 10,000 grams." : "") && ok;
      ok = setFieldError(dateEl, $("#fdDateErr"), !dateEl.value ? "Please choose a valid date." : dateEl.value > today ? "Date cannot be in the future." : "") && ok;
      if (!ok) return;

      const calc = Calc.calcFood({ foodType: catEl.value, servings: srv, wasteGrams: wg });
      const title = titleEl.value.trim() || (srv === 0 ? `Food Waste (${wg}g)` : `${calc.meta.label} (${mealEl.value})`);
      Store.addActivity({
        category: "food",
        title,
        date: dateEl.value,
        emissions: calc.emissions,
        notes: notesEl.value.trim() || (wg > 0 ? `Includes ${wg}g food waste` : "Zero food waste"),
        details: {
          foodType: catEl.value,
          mealTime: mealEl.value,
          servings: srv,
          wasteGrams: wg
        }
      });
      UI.showToast(`Saved ${Calc.formatKg(calc.emissions)} kg CO2e food record!`);
      renderFoodTracker();
      updateChrome();
    });

    bindTrackerSwitcher(el);
    bindMiniDeletes(el, () => { renderFoodTracker(); updateChrome(); });
  }

  /* ========================================================================
     4. ELECTRICITY TRACKER
     ======================================================================== */
  function renderElectricityTracker() {
    const el = $("#view-electricity");
    const today = Calc.toDateKey();
    const settings = Store.getSettings();
    const gridOptions = Object.values(F.ELECTRICITY_GRIDS)
      .map((g) => `<option value="${g.id}" ${g.id === settings.defaultGrid ? "selected" : ""}>${g.label} (${g.factor} kg/kWh)</option>`)
      .join("");

    el.innerHTML = `
      ${renderTrackerSwitcher("electricity")}
      <div class="tracker-banner electricity">
        <div class="tracker-banner-info">
          <div class="tracker-banner-icon" style="color:var(--cat-electricity-dark);">${UI.icon("bolt")}</div>
          <div>
            <h3>Electricity Usage Tracker</h3>
            <p>Enter kilowatt-hours (kWh) consumed and pick your electricity grid mix.</p>
          </div>
        </div>
        <span class="tag" style="background:#fff;color:var(--cat-electricity-dark);">IEA / IPCC Grid Factors</span>
      </div>

      <div class="grid grid-tracker">
        <div class="card">
          <h3 class="card-title mb-4">Log Electricity Consumption</h3>
          <form id="elecForm" novalidate>
            <div class="form-grid">
              <div class="form-group">
                <label class="form-label" for="elKwh">Electricity Consumption (kWh)</label>
                <input type="number" id="elKwh" class="form-control" min="0.1" max="5000" step="0.1" value="8.5" placeholder="e.g., 8.5" required />
                <span class="form-error" id="elKwhErr"></span>
              </div>

              <div class="form-group">
                <label class="form-label" for="elGrid">Electricity Grid / Source</label>
                <select id="elGrid" class="form-control">${gridOptions}</select>
                <span class="form-error"></span>
              </div>

              <div class="form-group">
                <label class="form-label" for="elDate">Date</label>
                <input type="date" id="elDate" class="form-control" value="${today}" max="${today}" required />
                <span class="form-error" id="elDateErr"></span>
              </div>

              <div class="form-group">
                <label class="form-label" for="elTitle">Label / Appliance (optional)</label>
                <input type="text" id="elTitle" class="form-control" maxlength="80" placeholder="e.g., Home Daily Meter, AC, EV Charging" />
              </div>

              <div class="form-group full">
                <label class="form-label" for="elNotes">Notes (optional)</label>
                <input type="text" id="elNotes" class="form-control" maxlength="140" placeholder="Billing estimate or appliance details" />
              </div>
            </div>

            <div class="mt-4" style="padding:12px 14px;background:var(--bg-surface-alt);border:1px solid var(--border-subtle);border-radius:var(--radius-sm);">
              <div style="font-size:0.78rem;font-weight:700;color:var(--green-900);margin-bottom:6px;">Quick Presets (click to fill kWh):</div>
              <div style="display:flex;flex-wrap:wrap;gap:8px;">
                <button type="button" class="btn btn-secondary btn-xs" data-kwh-preset="2.5">LED &amp; Laptop (2.5 kWh)</button>
                <button type="button" class="btn btn-secondary btn-xs" data-kwh-preset="7.5">Avg. Home Day (7.5 kWh)</button>
                <button type="button" class="btn btn-secondary btn-xs" data-kwh-preset="12">AC / Heating Day (12 kWh)</button>
                <button type="button" class="btn btn-secondary btn-xs" data-kwh-preset="18">EV Charge Top-up (18 kWh)</button>
              </div>
            </div>

            <div class="form-actions">
              <button type="submit" class="btn btn-primary">${UI.icon("plus")} Save Electricity Record</button>
              <button type="button" class="btn btn-secondary" id="elResetBtn">Reset</button>
            </div>
          </form>
        </div>

        <div class="preview-card" id="elPreviewCard"></div>
      </div>

      <div class="card mt-5">
        <div class="card-header">
          <div>
            <h3 class="card-title">Recent Electricity Logs</h3>
            <p class="card-subtitle">Your last 5 saved meter readings</p>
          </div>
          <button type="button" class="btn btn-soft btn-sm" id="elViewAllBtn">Manage All</button>
        </div>
        ${renderTrackerRecentList("electricity")}
      </div>
    `;

    const kwhEl = $("#elKwh");
    const gridEl = $("#elGrid");
    const dateEl = $("#elDate");
    const titleEl = $("#elTitle");
    const notesEl = $("#elNotes");

    function updatePreview() {
      const res = Calc.calcElectricity({ kwh: kwhEl.value, gridType: gridEl.value });
      const eq = Calc.getEquivalents(res.emissions);
      $("#elPreviewCard").innerHTML = `
        <div class="preview-label">Estimated Emissions</div>
        <div class="preview-value">${Calc.formatKg(res.emissions)} <span>kg CO2e</span></div>
        <div class="preview-breakdown">
          <div class="preview-row"><span>Energy Used</span><strong>${res.kwh} kWh</strong></div>
          <div class="preview-row"><span>Grid Intensity</span><strong>${res.factor} kg/kWh</strong></div>
          <div class="preview-row"><span>Annualized (×365)</span><strong>${eq.annualizedTonnes} t CO2e/yr</strong></div>
          <div class="preview-row"><span>Trees to Offset / yr</span><strong>${eq.treesPerYear} trees</strong></div>
        </div>
        <div class="preview-equivalents">${buildPreviewEquivalentsHtml(res.emissions)}</div>
        <div class="factor-note">
          <strong>Tip:</strong> Switching to a 100% renewable plan lowers this exact usage to just <strong>${Calc.formatKg(res.kwh * F.ELECTRICITY_GRIDS.renewable.factor)} kg CO2e</strong>.<br/>
          <span style="color:var(--text-muted);">Source: ${UI.escapeHtml(res.meta.source)}</span>
        </div>
      `;
    }

    [kwhEl, gridEl].forEach((input) => {
      input.addEventListener("input", updatePreview);
      input.addEventListener("change", updatePreview);
    });
    updatePreview();

    $$("[data-kwh-preset]", el).forEach((btn) => {
      btn.addEventListener("click", () => {
        kwhEl.value = btn.dataset.kwhPreset;
        updatePreview();
      });
    });

    $("#elResetBtn").addEventListener("click", () => {
      $("#elecForm").reset();
      kwhEl.value = "8.5";
      dateEl.value = today;
      $$(".invalid", el).forEach((i) => i.classList.remove("invalid"));
      $$(".form-error", el).forEach((e) => { e.textContent = ""; });
      updatePreview();
    });

    $("#elViewAllBtn").addEventListener("click", () => {
      state.historyFilter.category = "electricity";
      navigateTo("history");
    });

    $("#elecForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const kwh = Number(kwhEl.value);
      let ok = true;
      ok = setFieldError(kwhEl, $("#elKwhErr"), !kwhEl.value || isNaN(kwh) || kwh <= 0 || kwh > 5000 ? "Enter electricity usage between 0.1 and 5,000 kWh." : "") && ok;
      ok = setFieldError(dateEl, $("#elDateErr"), !dateEl.value ? "Please choose a valid date." : dateEl.value > today ? "Date cannot be in the future." : "") && ok;
      if (!ok) return;

      const calc = Calc.calcElectricity({ kwh, gridType: gridEl.value });
      const title = titleEl.value.trim() || `Home Electricity (${calc.kwh} kWh)`;
      Store.addActivity({
        category: "electricity",
        title,
        date: dateEl.value,
        emissions: calc.emissions,
        notes: notesEl.value.trim(),
        details: { kwh: calc.kwh, gridType: gridEl.value }
      });
      UI.showToast(`Saved ${Calc.formatKg(calc.emissions)} kg CO2e electricity record!`);
      renderElectricityTracker();
      updateChrome();
    });

    bindTrackerSwitcher(el);
    bindMiniDeletes(el, () => { renderElectricityTracker(); updateChrome(); });
  }

  /* ========================================================================
     5. WASTE TRACKER
     ======================================================================== */
  function renderWasteTracker() {
    const el = $("#view-waste");
    const today = Calc.toDateKey();
    const typeOptions = Object.values(F.WASTE_TYPES)
      .map((w) => `<option value="${w.id}">${w.label}</option>`)
      .join("");
    const dispOptions = Object.values(F.DISPOSAL_METHODS)
      .map((d) => `<option value="${d.id}">${d.label}</option>`)
      .join("");

    el.innerHTML = `
      ${renderTrackerSwitcher("waste")}
      <div class="tracker-banner waste">
        <div class="tracker-banner-info">
          <div class="tracker-banner-icon" style="color:var(--cat-waste-dark);">${UI.icon("recycle")}</div>
          <div>
            <h3>Waste Emissions Tracker</h3>
            <p>Log plastic, paper, organic, glass, metal, e-waste, or general waste by disposal method.</p>
          </div>
        </div>
        <span class="tag" style="background:#fff;color:var(--cat-waste-dark);">EPA WARM / DEFRA</span>
      </div>

      <div class="grid grid-tracker">
        <div class="card">
          <h3 class="card-title mb-4">Log Waste Entry</h3>
          <form id="wasteForm" novalidate>
            <div class="form-grid">
              <div class="form-group">
                <label class="form-label" for="wsType">Waste Category</label>
                <select id="wsType" class="form-control">${typeOptions}</select>
                <span class="form-error"></span>
              </div>

              <div class="form-group">
                <label class="form-label" for="wsDisposal">Disposal Method</label>
                <select id="wsDisposal" class="form-control">${dispOptions}</select>
                <span class="form-error"></span>
              </div>

              <div class="form-group">
                <label class="form-label" for="wsWeight">Weight (kg)</label>
                <input type="number" id="wsWeight" class="form-control" min="0.05" max="500" step="0.05" value="0.5" placeholder="e.g., 0.5" required />
                <span class="form-error" id="wsWeightErr"></span>
              </div>

              <div class="form-group">
                <label class="form-label" for="wsDate">Date</label>
                <input type="date" id="wsDate" class="form-control" value="${today}" max="${today}" required />
                <span class="form-error" id="wsDateErr"></span>
              </div>

              <div class="form-group full">
                <label class="form-label" for="wsTitle">Description (optional)</label>
                <input type="text" id="wsTitle" class="form-control" maxlength="80" placeholder="e.g., Plastic bottles, Amazon boxes, Kitchen vegetable peels" />
              </div>

              <div class="form-group full">
                <label class="form-label" for="wsNotes">Notes (optional)</label>
                <input type="text" id="wsNotes" class="form-control" maxlength="140" placeholder="Recycling drop-off or composting note" />
              </div>
            </div>

            <div class="form-actions">
              <button type="submit" class="btn btn-primary">${UI.icon("plus")} Save Waste Record</button>
              <button type="button" class="btn btn-secondary" id="wsResetBtn">Reset</button>
            </div>
          </form>
        </div>

        <div class="preview-card" id="wsPreviewCard"></div>
      </div>

      <div class="card mt-5">
        <div class="card-header">
          <div>
            <h3 class="card-title">Recent Waste Logs</h3>
            <p class="card-subtitle">Your last 5 saved waste entries</p>
          </div>
          <button type="button" class="btn btn-soft btn-sm" id="wsViewAllBtn">Manage All</button>
        </div>
        ${renderTrackerRecentList("waste")}
      </div>
    `;

    const typeEl = $("#wsType");
    const dispEl = $("#wsDisposal");
    const weightEl = $("#wsWeight");
    const dateEl = $("#wsDate");
    const titleEl = $("#wsTitle");
    const notesEl = $("#wsNotes");

    function updatePreview() {
      const res = Calc.calcWaste({
        wasteType: typeEl.value,
        weightKg: weightEl.value,
        disposal: dispEl.value
      });
      const landfillRes = Calc.calcWaste({
        wasteType: typeEl.value,
        weightKg: weightEl.value,
        disposal: "landfill"
      });
      const nonCompostable = ["plastic", "glass", "metal", "ewaste"].includes(typeEl.value) && dispEl.value === "composted";
      const savedVsLandfill = Math.max(0, landfillRes.emissions - res.emissions);

      $("#wsPreviewCard").innerHTML = `
        <div class="preview-label">Estimated Emissions</div>
        <div class="preview-value">${Calc.formatKg(res.emissions)} <span>kg CO2e</span></div>
        <div class="preview-breakdown">
          <div class="preview-row"><span>Material</span><strong>${res.meta.label}</strong></div>
          <div class="preview-row"><span>Disposal Method</span><strong>${F.DISPOSAL_METHODS[res.method].label}</strong></div>
          <div class="preview-row"><span>Factor Applied</span><strong>${res.factor} kg CO2e/kg</strong></div>
          ${savedVsLandfill > 0 ? `<div class="preview-row"><span>Saved vs Landfill</span><strong style="color:var(--green-700);">-${Calc.formatKg(savedVsLandfill)} kg</strong></div>` : ""}
        </div>
        ${nonCompostable ? `<div class="factor-note" style="border-color:#fde68a;background:#fffbeb;color:#92400e;"><strong>Note:</strong> ${UI.escapeHtml(res.meta.label)} cannot be composted; landfill impact factor is applied.</div>` : ""}
        <div class="preview-equivalents">${buildPreviewEquivalentsHtml(res.emissions)}</div>
        <div class="factor-note">
          <strong>Guidance:</strong> ${UI.escapeHtml(res.meta.note)}<br/>
          <span style="color:var(--text-muted);">Source: ${UI.escapeHtml(res.meta.source)}</span>
        </div>
      `;
    }

    [typeEl, dispEl, weightEl].forEach((input) => {
      input.addEventListener("input", updatePreview);
      input.addEventListener("change", updatePreview);
    });
    updatePreview();

    $("#wsResetBtn").addEventListener("click", () => {
      $("#wasteForm").reset();
      weightEl.value = "0.5";
      dateEl.value = today;
      $$(".invalid", el).forEach((i) => i.classList.remove("invalid"));
      $$(".form-error", el).forEach((e) => { e.textContent = ""; });
      updatePreview();
    });

    $("#wsViewAllBtn").addEventListener("click", () => {
      state.historyFilter.category = "waste";
      navigateTo("history");
    });

    $("#wasteForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const weight = Number(weightEl.value);
      let ok = true;
      ok = setFieldError(weightEl, $("#wsWeightErr"), !weightEl.value || isNaN(weight) || weight <= 0 || weight > 500 ? "Enter weight between 0.05 and 500 kg." : "") && ok;
      ok = setFieldError(dateEl, $("#wsDateErr"), !dateEl.value ? "Please choose a valid date." : dateEl.value > today ? "Date cannot be in the future." : "") && ok;
      if (!ok) return;

      const calc = Calc.calcWaste({ wasteType: typeEl.value, weightKg: weight, disposal: dispEl.value });
      const title = titleEl.value.trim() || `${calc.meta.label} (${calc.weightKg} kg)`;
      Store.addActivity({
        category: "waste",
        title,
        date: dateEl.value,
        emissions: calc.emissions,
        notes: notesEl.value.trim() || `Disposed via ${dispEl.value}`,
        details: { wasteType: typeEl.value, weightKg: calc.weightKg, disposal: dispEl.value }
      });
      UI.showToast(`Saved ${Calc.formatKg(calc.emissions)} kg CO2e waste record!`);
      renderWasteTracker();
      updateChrome();
    });

    bindTrackerSwitcher(el);
    bindMiniDeletes(el, () => { renderWasteTracker(); updateChrome(); });
  }

  /* ========================================================================
     6. AI CARBON ANALYSIS VIEW
     ======================================================================== */
  function renderAIView() {
    const el = $("#view-ai");
    const activities = Store.getActivities();
    const settings = Store.getSettings();
    const analysis = AI.analyze(activities, settings, state.aiDays);

    const ringRadius = 58;
    const ringCirc = 2 * Math.PI * ringRadius;
    const ringOffset = ringCirc * (1 - analysis.ecoScore / 100);

    el.innerHTML = `
      <div class="ai-hero mb-5">
        <div>
          <div class="hero-eyebrow">${UI.icon("sparkles").replace("<svg", '<svg width="14" height="14"')} AI-Powered Footprint Diagnostics</div>
          <h3>${UI.escapeHtml(analysis.scoreLabel)}</h3>
          <p>${UI.escapeHtml(analysis.narrative)}</p>
          <div class="hero-actions" style="margin-top:16px;align-items:center;">
            <div class="segmented" style="background:rgba(255,255,255,0.16);border-color:rgba(255,255,255,0.28);">
              <button type="button" class="seg-btn ${state.aiDays === 7 ? "active" : ""}" style="${state.aiDays === 7 ? "color:#065f46;" : "color:#fff;"}" data-ai-days="7">Last 7 Days</button>
              <button type="button" class="seg-btn ${state.aiDays === 30 ? "active" : ""}" style="${state.aiDays === 30 ? "color:#065f46;" : "color:#fff;"}" data-ai-days="30">Last 30 Days</button>
            </div>
            <span style="font-size:0.84rem;color:rgba(255,255,255,0.9);font-weight:600;">
              Potential Savings: <strong>${Calc.formatKg(analysis.totalPotentialWeeklySave, 1)} kg/week</strong> (${analysis.annualPotentialSave} kg/yr)
            </span>
          </div>
        </div>
        <div class="eco-score-ring">
          <svg width="146" height="146" viewBox="0 0 146 146">
            <circle cx="73" cy="73" r="${ringRadius}" fill="none" stroke="rgba(255,255,255,0.2)" stroke-width="12" />
            <circle cx="73" cy="73" r="${ringRadius}" fill="none" stroke="#86efac" stroke-width="12" stroke-linecap="round"
              stroke-dasharray="${ringCirc}" stroke-dashoffset="${ringOffset}" style="transition:stroke-dashoffset 0.7s ease;" />
          </svg>
          <div class="eco-score-text">
            <strong>${analysis.ecoScore}</strong>
            <span>Eco Score</span>
          </div>
        </div>
      </div>

      <!-- Personalized Suggestions & Top Hotspots -->
      <div class="grid grid-asym mb-5">
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Personalized Reduction Plan</h3>
              <p class="card-subtitle">Generated from your actual logged activities over the last ${state.aiDays} days</p>
            </div>
            <span class="tag green">${analysis.recommendations.length} Insights</span>
          </div>
          <div style="display:flex;flex-direction:column;gap:12px;">
            ${analysis.recommendations.map((rec) => `
              <div class="insight-card ${rec.priority}">
                <div class="insight-top">
                  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                    <span class="cat-badge ${rec.category}">${F.CATEGORIES[rec.category].shortLabel}</span>
                    <span class="tag ${rec.priority === "high" ? "red" : rec.priority === "medium" ? "amber" : "green"}">${rec.priority.toUpperCase()} PRIORITY</span>
                  </div>
                  ${rec.weeklySavingKg > 0 ? `<span class="insight-saving">Save ~${rec.weeklySavingKg} kg/wk</span>` : ""}
                </div>
                <div class="insight-title">${UI.escapeHtml(rec.title)}</div>
                <p>${UI.escapeHtml(rec.description)}</p>
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-top:2px;">
                  <span style="font-size:0.75rem;color:var(--text-muted);font-weight:600;">
                    ${rec.annualSavingKg > 0 ? `Est. annual impact: -${rec.annualSavingKg} kg CO2e/year` : "Positive habit insight"}
                  </span>
                  <button type="button" class="btn btn-soft btn-xs" data-go="${rec.targetView}">${UI.escapeHtml(rec.actionLabel)}</button>
                </div>
              </div>
            `).join("")}
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Highest-Emission Activities</h3>
              <p class="card-subtitle">Top individual hotspots to target first</p>
            </div>
          </div>
          ${analysis.hotspots.length ? `
            <div style="display:flex;flex-direction:column;gap:10px;margin-bottom:20px;">
              ${analysis.hotspots.map((h, i) => `
                <div class="hotspot-row">
                  <div style="min-width:0;">
                    <strong>#${i + 1} · ${UI.escapeHtml(h.title)}</strong><br/>
                    <span>${Calc.formatShortDate(h.date)} · ${F.CATEGORIES[h.category].shortLabel}</span>
                  </div>
                  <span class="emission-cell">${Calc.formatKg(h.emissions)} kg</span>
                </div>
              `).join("")}
            </div>
          ` : `<p style="font-size:0.85rem;color:var(--text-muted);margin-bottom:20px;">Log activities to uncover your biggest hotspots.</p>`}

          <h4 style="font-size:0.9rem;color:var(--green-950);margin-bottom:10px;">Category Priority Ranking</h4>
          <div class="cat-breakdown-list">
            ${analysis.rankedCategories.map((c) => `
              <div>
                <div class="cat-row-head">
                  <span class="cat-row-title"><span class="cat-dot ${c.key}"></span>${c.label}</span>
                  <span class="cat-row-meta">${c.pct.toFixed(1)}%<span>(${Calc.formatKg(c.total)} kg)</span></span>
                </div>
                <div class="progress-track">
                  <div class="progress-fill ${c.key}" style="width:${c.pct}%"></div>
                </div>
              </div>
            `).join("")}
          </div>
        </div>
      </div>

      <!-- Interactive What-If Reduction Simulator -->
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Interactive What-If Reduction Simulator</h3>
            <p class="card-subtitle">Adjust sustainable habit sliders to project your personalized annual CO2e savings</p>
          </div>
          <span class="tag green">Live Estimate</span>
        </div>
        <div class="grid grid-asym" style="align-items:center;">
          <div style="display:flex;flex-direction:column;gap:12px;">
            <div class="sim-control">
              <div class="sim-head"><span>Shift car trips to transit / bike</span><strong id="simTransitVal">${state.simValues.transitPct}%</strong></div>
              <input type="range" class="sim-slider" id="simTransit" min="0" max="100" step="5" value="${state.simValues.transitPct}" />
            </div>
            <div class="sim-control">
              <div class="sim-head"><span>Swap red-meat meals for plant-based / week</span><strong id="simPlantVal">${state.simValues.plantMealsPerWeek} meals</strong></div>
              <input type="range" class="sim-slider" id="simPlant" min="0" max="7" step="1" value="${state.simValues.plantMealsPerWeek}" />
            </div>
            <div class="sim-control">
              <div class="sim-head"><span>Cut household electricity usage</span><strong id="simElecVal">${state.simValues.elecPct}%</strong></div>
              <input type="range" class="sim-slider" id="simElec" min="0" max="60" step="5" value="${state.simValues.elecPct}" />
            </div>
            <div class="sim-control">
              <div class="sim-head"><span>Divert waste via recycling &amp; composting</span><strong id="simWasteVal">${state.simValues.wasteDivertPct}%</strong></div>
              <input type="range" class="sim-slider" id="simWaste" min="0" max="100" step="5" value="${state.simValues.wasteDivertPct}" />
            </div>
          </div>
          <div class="sim-result" id="simResultBox"></div>
        </div>
      </div>
    `;

    $$("[data-ai-days]", el).forEach((b) => {
      b.addEventListener("click", () => {
        state.aiDays = Number(b.dataset.aiDays);
        renderAIView();
      });
    });
    $$("[data-go]", el).forEach((b) => b.addEventListener("click", () => navigateTo(b.dataset.go)));

    function updateSimulator() {
      const s = state.simValues;
      const annualScale = 365 / state.aiDays;
      const tAnnual = analysis.summary.totals.transport * annualScale;
      const fAnnual = analysis.summary.totals.food * annualScale;
      const eAnnual = analysis.summary.totals.electricity * annualScale;
      const wAnnual = analysis.summary.totals.waste * annualScale;

      const saveT = tAnnual * (s.transitPct / 100) * 0.65;
      const rawSaveF = s.plantMealsPerWeek * 52 * (F.FOOD.beef.factor - F.FOOD.vegan.factor) * 0.55;
      const saveF = fAnnual > 0 ? Math.min(fAnnual * 0.72, rawSaveF) : 0;
      const saveE = eAnnual * (s.elecPct / 100);
      const saveW = wAnnual * (s.wasteDivertPct / 100) * 0.72;
      const totalSave = Calc.round(saveT + saveF + saveE + saveW, 0);
      const treesEq = Calc.round(totalSave / F.BENCHMARKS.treeAbsorbsKgPerYear, 1);

      $("#simTransitVal").textContent = `${s.transitPct}%`;
      $("#simPlantVal").textContent = `${s.plantMealsPerWeek} meals`;
      $("#simElecVal").textContent = `${s.elecPct}%`;
      $("#simWasteVal").textContent = `${s.wasteDivertPct}%`;

      $("#simResultBox").innerHTML = `
        <span class="preview-label">Projected Annual Reduction</span>
        <strong>-${totalSave.toLocaleString()} kg CO2e</strong>
        <p style="font-size:0.84rem;color:var(--text-secondary);margin:6px 0 14px;">
          ${analysis.summary.count > 0
            ? `Equivalent to planting ~<b>${treesEq} mature trees</b> absorbing carbon every year!`
            : `Log activities across categories to project personalized savings.`}
        </p>
        <div class="preview-breakdown" style="text-align:left;">
          <div class="preview-row"><span>Transport swaps</span><strong>-${Math.round(saveT)} kg/yr</strong></div>
          <div class="preview-row"><span>Plant-forward meals</span><strong>-${Math.round(saveF)} kg/yr</strong></div>
          <div class="preview-row"><span>Electricity savings</span><strong>-${Math.round(saveE)} kg/yr</strong></div>
          <div class="preview-row"><span>Recycling &amp; compost</span><strong>-${Math.round(saveW)} kg/yr</strong></div>
        </div>
      `;
    }

    $("#simTransit").addEventListener("input", (e) => { state.simValues.transitPct = Number(e.target.value); updateSimulator(); });
    $("#simPlant").addEventListener("input", (e) => { state.simValues.plantMealsPerWeek = Number(e.target.value); updateSimulator(); });
    $("#simElec").addEventListener("input", (e) => { state.simValues.elecPct = Number(e.target.value); updateSimulator(); });
    $("#simWaste").addEventListener("input", (e) => { state.simValues.wasteDivertPct = Number(e.target.value); updateSimulator(); });
    updateSimulator();
  }

  /* ========================================================================
     7. REPORTS & ANALYTICS VIEW
     ======================================================================== */
  function renderReportsView() {
    const el = $("#view-reports");
    const activities = Store.getActivities();
    const period = state.reportPeriod;

    let records = [];
    let chartData = [];
    let chartTitle = "";
    let rangeLabel = "";
    let daysSpan = 7;

    if (period === "daily") {
      daysSpan = 1;
      const todayKey = Calc.toDateKey();
      records = activities.filter((r) => r.date === todayKey);
      chartData = Calc.getRangeSeries(activities, 7);
      chartTitle = "Last 7 Days Breakdown (Daily View)";
      rangeLabel = Calc.formatFullDate(todayKey);
    } else if (period === "weekly") {
      daysSpan = 7;
      records = Calc.filterByRange(activities, Calc.daysAgoKey(6), Calc.toDateKey());
      chartData = Calc.getRangeSeries(activities, 7);
      chartTitle = "Daily Stacked Emissions (Past 7 Days)";
      rangeLabel = `${Calc.formatShortDate(Calc.daysAgoKey(6))} – ${Calc.formatShortDate(Calc.toDateKey())}`;
    } else {
      daysSpan = 30;
      records = Calc.filterByRange(activities, Calc.daysAgoKey(29), Calc.toDateKey());
      chartData = Calc.getWeeklyBuckets(activities, 4);
      chartTitle = "Weekly Stacked Comparison (Past 30 Days)";
      rangeLabel = `${Calc.formatShortDate(Calc.daysAgoKey(29))} – ${Calc.formatShortDate(Calc.toDateKey())}`;
    }

    const sum = Calc.summarizeRecords(records);
    const ranked = Object.keys(sum.totals)
      .map((k) => ({ key: k, ...F.CATEGORIES[k], val: sum.totals[k], pct: sum.percentages[k], count: sum.counts[k] }))
      .sort((a, b) => b.val - a.val);
    const weekdayData = Calc.getWeekdayAverages(activities);

    el.innerHTML = `
      <div class="card mb-5">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;">
          <div>
            <h3 class="card-title">Emission Report · ${UI.escapeHtml(rangeLabel)}</h3>
            <p class="card-subtitle">Switch between Daily, Weekly, and Monthly summaries or export your data.</p>
          </div>
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;" class="no-print">
            <div class="segmented">
              <button type="button" class="seg-btn ${period === "daily" ? "active" : ""}" data-rep-period="daily">Daily</button>
              <button type="button" class="seg-btn ${period === "weekly" ? "active" : ""}" data-rep-period="weekly">Weekly</button>
              <button type="button" class="seg-btn ${period === "monthly" ? "active" : ""}" data-rep-period="monthly">Monthly</button>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" id="exportCsvBtn">${UI.icon("download")} CSV</button>
            <button type="button" class="btn btn-secondary btn-sm" id="exportJsonBtn">${UI.icon("download")} JSON</button>
            <button type="button" class="btn btn-primary btn-sm" id="printReportBtn">${UI.icon("printer")} Print</button>
          </div>
        </div>
      </div>

      <div class="grid grid-4 mb-5">
        <div class="kpi-card">
          <span class="kpi-label">Total Emissions</span>
          <div class="kpi-value">${Calc.formatKg(sum.total)}<span class="kpi-unit">kg CO2e</span></div>
          <span class="kpi-footer">${period.charAt(0).toUpperCase() + period.slice(1)} total</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Average / Day</span>
          <div class="kpi-value">${Calc.formatKg(sum.total / daysSpan)}<span class="kpi-unit">kg/day</span></div>
          <span class="kpi-footer">Across ${daysSpan} day${daysSpan > 1 ? "s" : ""}</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Top Category</span>
          <div class="kpi-value" style="font-size:1.35rem;">${sum.total > 0 ? ranked[0].shortLabel : "—"}</div>
          <span class="kpi-footer">${sum.total > 0 ? `${ranked[0].pct.toFixed(1)}% of total` : "No records"}</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Records Logged</span>
          <div class="kpi-value">${sum.count}</div>
          <span class="kpi-footer">Activities in range</span>
        </div>
      </div>

      <div class="grid grid-asym mb-5">
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">${chartTitle}</h3>
              <p class="card-subtitle">Hover any bar to inspect exact category contributions</p>
            </div>
          </div>
          <div id="reportStackedChart"></div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Category Share (%)</h3>
              <p class="card-subtitle">Accurate percentage split</p>
            </div>
          </div>
          <div id="reportDonutChart"></div>
        </div>
      </div>

      <div class="grid grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Category-Wise Comparison Table</h3>
              <p class="card-subtitle">Percentages computed with largest-remainder rounding</p>
            </div>
          </div>
          <div class="table-scroll">
            <table class="data-table" style="min-width:420px;">
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Entries</th>
                  <th>kg CO2e</th>
                  <th>Share</th>
                </tr>
              </thead>
              <tbody>
                ${ranked.map((c) => `
                  <tr>
                    <td><span class="cat-badge ${c.key}">${c.label}</span></td>
                    <td>${c.count}</td>
                    <td class="emission-cell">${Calc.formatKg(c.val)} kg</td>
                    <td><strong>${c.pct.toFixed(1)}%</strong></td>
                  </tr>
                `).join("")}
                <tr style="background:var(--green-50);font-weight:700;">
                  <td>Total</td>
                  <td>${sum.count}</td>
                  <td class="emission-cell">${Calc.formatKg(sum.total)} kg</td>
                  <td>${sum.total > 0 ? "100.0%" : "0.0%"}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Average by Day of Week</h3>
              <p class="card-subtitle">All saved records · weekday vs weekend emission pattern</p>
            </div>
          </div>
          <div id="reportWeekdayChart"></div>
        </div>
      </div>
    `;

    Charts.renderStackedBars($("#reportStackedChart"), chartData);
    Charts.renderDonut($("#reportDonutChart"), sum, "kg CO2e");
    Charts.renderSimpleBars($("#reportWeekdayChart"), weekdayData);

    $$("[data-rep-period]", el).forEach((b) => {
      b.addEventListener("click", () => {
        state.reportPeriod = b.dataset.repPeriod;
        renderReportsView();
      });
    });

    $("#exportCsvBtn").addEventListener("click", () => {
      const csv = Store.exportCSV(records);
      Store.triggerDownload(csv, `ecotrack-${period}-report-${Calc.toDateKey()}.csv`, "text/csv;charset=utf-8;");
      UI.showToast(`Exported ${records.length} records to CSV!`);
    });
    $("#exportJsonBtn").addEventListener("click", () => {
      Store.triggerDownload(JSON.stringify(records, null, 2), `ecotrack-${period}-report-${Calc.toDateKey()}.json`, "application/json");
      UI.showToast(`Exported ${records.length} records to JSON!`);
    });
    $("#printReportBtn").addEventListener("click", () => window.print());
  }

  /* ========================================================================
     8. ACTIVITY HISTORY VIEW (Search, Filter, Sort, Edit, Delete)
     ======================================================================== */
  function getFilteredHistory() {
    const f = state.historyFilter;
    let list = [...Store.getActivities()];

    if (f.category !== "all") {
      list = list.filter((r) => r.category === f.category);
    }
    if (f.range === "today") {
      list = list.filter((r) => r.date === Calc.toDateKey());
    } else if (f.range === "7d") {
      list = Calc.filterByRange(list, Calc.daysAgoKey(6), Calc.toDateKey());
    } else if (f.range === "30d") {
      list = Calc.filterByRange(list, Calc.daysAgoKey(29), Calc.toDateKey());
    }

    const q = f.search.trim().toLowerCase();
    if (q) {
      list = list.filter((r) =>
        r.title.toLowerCase().includes(q) ||
        (r.notes || "").toLowerCase().includes(q) ||
        formatDetailsSummary(r).toLowerCase().includes(q)
      );
    }

    if (f.sort === "newest") list.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : (b.createdAt || b.id || "").localeCompare(a.createdAt || a.id || "")));
    else if (f.sort === "oldest") list.sort((a, b) => (a.date > b.date ? 1 : a.date < b.date ? -1 : (a.createdAt || a.id || "").localeCompare(b.createdAt || b.id || "")));
    else if (f.sort === "highest") list.sort((a, b) => b.emissions - a.emissions);
    else if (f.sort === "lowest") list.sort((a, b) => a.emissions - b.emissions);

    return list;
  }

  function renderHistoryView() {
    const el = $("#view-history");
    const f = state.historyFilter;
    const filtered = getFilteredHistory();
    const filteredTotal = Calc.round(filtered.reduce((s, r) => s + (Number(r.emissions) || 0), 0), 2);

    el.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Saved Activity Records</h3>
            <p class="card-subtitle" id="histSummaryLine">Showing <strong>${filtered.length}</strong> record${filtered.length === 1 ? "" : "s"} totaling <strong>${Calc.formatKg(filteredTotal)} kg CO2e</strong></p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-secondary btn-sm" id="histRestoreBtn">${UI.icon("refresh")} Load Sample Data</button>
            <button type="button" class="btn btn-danger btn-sm" id="histClearBtn">${UI.icon("trash")} Clear All</button>
          </div>
        </div>

        <div class="filter-bar">
          <input type="search" id="histSearch" class="form-control search-input" placeholder="Search activity, food, vehicle, or notes..." value="${UI.escapeHtml(f.search)}" />
          <select id="histCat" class="form-control" style="width:auto;min-width:150px;">
            <option value="all" ${f.category === "all" ? "selected" : ""}>All Categories</option>
            <option value="transport" ${f.category === "transport" ? "selected" : ""}>Transportation</option>
            <option value="food" ${f.category === "food" ? "selected" : ""}>Food &amp; Waste</option>
            <option value="electricity" ${f.category === "electricity" ? "selected" : ""}>Electricity</option>
            <option value="waste" ${f.category === "waste" ? "selected" : ""}>Waste</option>
          </select>
          <select id="histRange" class="form-control" style="width:auto;min-width:130px;">
            <option value="all" ${f.range === "all" ? "selected" : ""}>All Time</option>
            <option value="today" ${f.range === "today" ? "selected" : ""}>Today</option>
            <option value="7d" ${f.range === "7d" ? "selected" : ""}>Last 7 Days</option>
            <option value="30d" ${f.range === "30d" ? "selected" : ""}>Last 30 Days</option>
          </select>
          <select id="histSort" class="form-control" style="width:auto;min-width:140px;">
            <option value="newest" ${f.sort === "newest" ? "selected" : ""}>Newest First</option>
            <option value="oldest" ${f.sort === "oldest" ? "selected" : ""}>Oldest First</option>
            <option value="highest" ${f.sort === "highest" ? "selected" : ""}>Highest CO2e</option>
            <option value="lowest" ${f.sort === "lowest" ? "selected" : ""}>Lowest CO2e</option>
          </select>
        </div>

        <div id="histTableWrap"></div>
      </div>
    `;

    function drawTable() {
      const rows = getFilteredHistory();
      const wrap = $("#histTableWrap");
      const totalKg = Calc.round(rows.reduce((s, r) => s + (Number(r.emissions) || 0), 0), 2);
      const sumLine = $("#histSummaryLine");
      if (sumLine) {
        sumLine.innerHTML = `Showing <strong>${rows.length}</strong> record${rows.length === 1 ? "" : "s"} totaling <strong>${Calc.formatKg(totalKg)} kg CO2e</strong>`;
      }
      if (!rows.length) {
        wrap.innerHTML = `
          <div class="empty-state">
            ${UI.EMPTY_ILLUSTRATION}
            <h4>No matching records</h4>
            <p>Try adjusting your search/filters or log a new activity.</p>
            <button type="button" class="btn btn-primary btn-sm" id="histGoTrackBtn">Log Activity</button>
          </div>
        `;
        $("#histGoTrackBtn")?.addEventListener("click", () => navigateTo("transport"));
        return;
      }

      wrap.innerHTML = `
        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Category</th>
                <th>Activity &amp; Details</th>
                <th>Emissions</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${rows.map((r) => `
                <tr>
                  <td style="white-space:nowrap;">${Calc.formatShortDate(r.date)}</td>
                  <td><span class="cat-badge ${r.category}">${F.CATEGORIES[r.category].shortLabel}</span></td>
                  <td>
                    <div class="table-title">${UI.escapeHtml(r.title)}</div>
                    <div class="table-sub">${UI.escapeHtml(formatDetailsSummary(r))}${r.notes ? ` · ${UI.escapeHtml(r.notes)}` : ""}</div>
                  </td>
                  <td class="emission-cell">${Calc.formatKg(r.emissions)} kg CO2e</td>
                  <td>
                    <div class="row-actions">
                      <button type="button" class="btn btn-ghost btn-icon" data-edit-id="${r.id}" title="Edit record">${UI.icon("edit")}</button>
                      <button type="button" class="btn btn-ghost btn-icon" data-del-id="${r.id}" title="Delete record" style="color:var(--status-danger);">${UI.icon("trash")}</button>
                    </div>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      `;

      $$("[data-edit-id]", wrap).forEach((b) => b.addEventListener("click", () => openEditActivityModal(b.dataset.editId)));
      $$("[data-del-id]", wrap).forEach((b) => b.addEventListener("click", () => confirmDeleteActivity(b.dataset.delId, () => { renderHistoryView(); updateChrome(); })));
    }

    drawTable();

    $("#histSearch").addEventListener("input", (e) => { state.historyFilter.search = e.target.value; drawTable(); });
    $("#histCat").addEventListener("change", (e) => { state.historyFilter.category = e.target.value; drawTable(); });
    $("#histRange").addEventListener("change", (e) => { state.historyFilter.range = e.target.value; drawTable(); });
    $("#histSort").addEventListener("change", (e) => { state.historyFilter.sort = e.target.value; drawTable(); });

    $("#histRestoreBtn").addEventListener("click", () => {
      UI.openModal({
        title: "Restore 30-Day Sample Data?",
        bodyHtml: `<p style="font-size:0.9rem;color:var(--text-secondary);">This will replace your current records with a fresh set of realistic 30-day sample activities across transportation, food, electricity, and waste.</p>`,
        footerHtml: `
          <button type="button" class="btn btn-secondary" data-close-modal>Cancel</button>
          <button type="button" class="btn btn-primary" id="confirmRestoreBtn">Restore Sample Data</button>
        `
      });
      $("#confirmRestoreBtn").addEventListener("click", () => {
        Store.restoreSampleData();
        UI.closeModal();
        UI.showToast("Realistic 30-day sample data restored!");
        renderCurrentView();
      });
    });

    $("#histClearBtn").addEventListener("click", () => {
      UI.openModal({
        title: "Clear All Activity History?",
        bodyHtml: `<p style="font-size:0.9rem;color:var(--text-secondary);">All saved records will be permanently removed from localStorage. You can always reload sample data afterwards.</p>`,
        footerHtml: `
          <button type="button" class="btn btn-secondary" data-close-modal>Cancel</button>
          <button type="button" class="btn btn-danger" id="confirmClearAllBtn">Delete Everything</button>
        `
      });
      $("#confirmClearAllBtn").addEventListener("click", () => {
        Store.clearAllActivities();
        UI.closeModal();
        UI.showToast("All activity records cleared.", "info");
        renderCurrentView();
      });
    });
  }

  /* ========================================================================
     9. ECO RECOMMENDATIONS & DAILY PLEDGES VIEW
     ======================================================================== */
  function renderTipsView() {
    const el = $("#view-tips");
    const bookmarks = Store.getBookmarks();
    const pledgeState = Store.getPledgesState();
    const groups = ["all", "Public Transportation", "Saving Electricity", "Reducing Food Waste", "Reusable Products", "Low-Carbon Diet", "Smart Waste", "Saved"];

    const filteredTips = Tips.TIPS.filter((t) => {
      if (state.tipsFilter === "all") return true;
      if (state.tipsFilter === "Saved") return bookmarks.includes(t.id);
      return t.group === state.tipsFilter;
    });

    const pledgeSavedKg = Tips.DAILY_PLEDGES
      .filter((p) => pledgeState.completed.includes(p.id))
      .reduce((s, p) => s + p.savingKg, 0);

    el.innerHTML = `
      <!-- Daily Eco Pledges Interactive Card -->
      <div class="card mb-5" style="background:var(--gradient-soft);border-color:var(--green-200);">
        <div class="card-header">
          <div>
            <h3 class="card-title">Today's Eco Pledge Checklist</h3>
            <p class="card-subtitle">Check off green habits completed today (${pledgeState.completed.length}/${Tips.DAILY_PLEDGES.length} done)</p>
          </div>
          <span class="tag green">Est. Saved Today: ${Calc.formatKg(pledgeSavedKg, 2)} kg CO2e</span>
        </div>
        <div class="grid grid-2" style="gap:10px;">
          ${Tips.DAILY_PLEDGES.map((p) => {
            const done = pledgeState.completed.includes(p.id);
            return `
              <label class="pledge-item ${done ? "done" : ""}">
                <input type="checkbox" data-pledge-id="${p.id}" ${done ? "checked" : ""} />
                <div class="pledge-info">
                  <div class="pledge-title">${UI.escapeHtml(p.title)}</div>
                  <div class="pledge-sub">${UI.escapeHtml(p.desc)}</div>
                </div>
                <span class="tag green">-${p.savingKg} kg</span>
              </label>
            `;
          }).join("")}
        </div>
      </div>

      <!-- Filter Pills -->
      <div class="card mb-5" style="padding:14px 18px;">
        <div style="display:flex;flex-wrap:wrap;gap:8px;">
          ${groups.map((g) => `
            <button type="button" class="btn btn-sm ${state.tipsFilter === g ? "btn-primary" : "btn-secondary"}" data-tip-filter="${UI.escapeHtml(g)}">
              ${g === "all" ? "All Tips" : g === "Saved" ? `Saved (${bookmarks.length})` : g}
            </button>
          `).join("")}
        </div>
      </div>

      <!-- Tips Grid -->
      ${filteredTips.length ? `
        <div class="grid grid-3">
          ${filteredTips.map((t) => {
            const saved = bookmarks.includes(t.id);
            return `
              <div class="tip-card">
                <div class="tip-card-top">
                  <span class="cat-badge ${t.category}">${UI.escapeHtml(t.group)}</span>
                  <button type="button" class="bookmark-btn ${saved ? "saved" : ""}" data-bm-id="${t.id}" title="Save tip">
                    <span style="width:16px;height:16px;display:flex;">${saved ? UI.icon("bookmarkFilled") : UI.icon("bookmark")}</span>
                  </button>
                </div>
                <h4>${UI.escapeHtml(t.title)}</h4>
                <p>${UI.escapeHtml(t.body)}</p>
                <div class="tip-card-footer">
                  <span>${UI.escapeHtml(t.impact)}</span>
                  <span class="tag">${UI.escapeHtml(t.difficulty)}</span>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      ` : `
        <div class="card empty-state">
          ${UI.EMPTY_ILLUSTRATION}
          <h4>No saved tips yet</h4>
          <p>Click the bookmark icon on any recommendation to save it for later.</p>
          <button type="button" class="btn btn-secondary btn-sm" id="resetTipFilterBtn">Show All Tips</button>
        </div>
      `}
    `;

    $$("[data-pledge-id]", el).forEach((cb) => {
      cb.addEventListener("change", () => {
        Store.togglePledge(cb.dataset.pledgeId);
        UI.showToast(cb.checked ? "Awesome! Eco pledge completed." : "Pledge unchecked.", "success", 2000);
        renderTipsView();
      });
    });

    $$("[data-tip-filter]", el).forEach((b) => {
      b.addEventListener("click", () => {
        state.tipsFilter = b.dataset.tipFilter;
        renderTipsView();
      });
    });

    $$("[data-bm-id]", el).forEach((b) => {
      b.addEventListener("click", () => {
        const next = Store.toggleBookmark(b.dataset.bmId);
        UI.showToast(next.includes(b.dataset.bmId) ? "Saved to your eco bookmarks!" : "Removed from bookmarks.", "info", 2000);
        renderTipsView();
      });
    });

    $("#resetTipFilterBtn")?.addEventListener("click", () => {
      state.tipsFilter = "all";
      renderTipsView();
    });
  }

  /* ========================================================================
     MODALS: Edit Activity, Delete Confirmation, Goal Settings, Factors Guide
     ======================================================================== */
  function confirmDeleteActivity(id, onDone) {
    const rec = Store.getActivities().find((a) => a.id === id);
    if (!rec) return;
    UI.openModal({
      title: "Delete Activity Record?",
      bodyHtml: `<p style="font-size:0.9rem;color:var(--text-secondary);">Remove <strong>${UI.escapeHtml(rec.title)}</strong> (${Calc.formatKg(rec.emissions)} kg CO2e on ${Calc.formatShortDate(rec.date)})?</p>`,
      footerHtml: `
        <button type="button" class="btn btn-secondary" data-close-modal>Cancel</button>
        <button type="button" class="btn btn-danger" id="confirmDelSingleBtn">Delete</button>
      `
    });
    $("#confirmDelSingleBtn").addEventListener("click", () => {
      Store.deleteActivity(id);
      UI.closeModal();
      UI.showToast("Activity deleted.", "info");
      if (onDone) onDone();
    });
  }

  function openEditActivityModal(id) {
    const rec = Store.getActivities().find((a) => a.id === id);
    if (!rec) return;
    const d = rec.details || {};
    let extraFields = "";

    if (rec.category === "transport") {
      extraFields = `
        <div class="form-group">
          <label class="form-label">Mode</label>
          <select id="edMode" class="form-control">
            ${Object.values(F.TRANSPORT).map((m) => `<option value="${m.id}" ${m.id === d.mode ? "selected" : ""}>${m.label}</option>`).join("")}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Distance (km)</label>
          <input type="number" id="edDist" class="form-control" min="0.1" step="0.1" value="${d.distanceKm || 0}" required />
        </div>
        <div class="form-group" id="edPaxGroup">
          <label class="form-label">Passengers</label>
          <input type="number" id="edPax" class="form-control" min="1" max="8" value="${d.passengers || 1}" />
        </div>
        <div class="form-group">
          <label class="checkbox-row" style="margin-top:22px;"><input type="checkbox" id="edRt" ${d.roundTrip ? "checked" : ""} /> Round trip</label>
        </div>
      `;
    } else if (rec.category === "food") {
      extraFields = `
        <div class="form-group">
          <label class="form-label">Food Category</label>
          <select id="edFood" class="form-control">
            ${Object.values(F.FOOD).map((m) => `<option value="${m.id}" ${m.id === d.foodType ? "selected" : ""}>${m.label}</option>`).join("")}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Servings</label>
          <input type="number" id="edSrv" class="form-control" min="0.25" step="0.25" value="${d.servings || 1}" required />
        </div>
        <div class="form-group full">
          <label class="form-label">Food Waste (grams)</label>
          <input type="number" id="edWasteG" class="form-control" min="0" step="10" value="${d.wasteGrams || 0}" />
        </div>
      `;
    } else if (rec.category === "electricity") {
      extraFields = `
        <div class="form-group">
          <label class="form-label">Electricity (kWh)</label>
          <input type="number" id="edKwh" class="form-control" min="0.1" step="0.1" value="${d.kwh || 0}" required />
        </div>
        <div class="form-group">
          <label class="form-label">Grid Mix</label>
          <select id="edGrid" class="form-control">
            ${Object.values(F.ELECTRICITY_GRIDS).map((g) => `<option value="${g.id}" ${g.id === d.gridType ? "selected" : ""}>${g.label}</option>`).join("")}
          </select>
        </div>
      `;
    } else if (rec.category === "waste") {
      extraFields = `
        <div class="form-group">
          <label class="form-label">Waste Type</label>
          <select id="edWasteType" class="form-control">
            ${Object.values(F.WASTE_TYPES).map((w) => `<option value="${w.id}" ${w.id === d.wasteType ? "selected" : ""}>${w.label}</option>`).join("")}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Disposal Method</label>
          <select id="edDisposal" class="form-control">
            ${Object.values(F.DISPOSAL_METHODS).map((m) => `<option value="${m.id}" ${m.id === d.disposal ? "selected" : ""}>${m.label}</option>`).join("")}
          </select>
        </div>
        <div class="form-group full">
          <label class="form-label">Weight (kg)</label>
          <input type="number" id="edWeight" class="form-control" min="0.05" step="0.05" value="${d.weightKg || 0.5}" required />
        </div>
      `;
    }

    UI.openModal({
      title: `Edit ${F.CATEGORIES[rec.category].shortLabel} Record`,
      bodyHtml: `
        <form id="editRecordForm" class="form-grid">
          <div class="form-group full">
            <label class="form-label">Title</label>
            <input type="text" id="edTitle" class="form-control" value="${UI.escapeHtml(rec.title)}" required />
          </div>
          <div class="form-group full">
            <label class="form-label">Date</label>
            <input type="date" id="edDate" class="form-control" value="${rec.date}" max="${Calc.toDateKey()}" required />
          </div>
          ${extraFields}
          <div class="form-group full">
            <label class="form-label">Notes</label>
            <input type="text" id="edNotes" class="form-control" value="${UI.escapeHtml(rec.notes || "")}" />
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" data-close-modal>Cancel</button>
        <button type="button" class="btn btn-primary" id="saveEditBtn">Save Changes</button>
      `
    });

    if (rec.category === "transport") {
      const edModeEl = $("#edMode");
      const edPaxGroup = $("#edPaxGroup");
      const syncPaxVisibility = () => {
        if (edPaxGroup && edModeEl) {
          edPaxGroup.style.display = F.TRANSPORT[edModeEl.value]?.supportsCarpool ? "flex" : "none";
        }
      };
      syncPaxVisibility();
      edModeEl?.addEventListener("change", syncPaxVisibility);
    }

    $("#saveEditBtn").addEventListener("click", () => {
      const title = $("#edTitle").value.trim();
      const date = $("#edDate").value;
      const notes = $("#edNotes").value.trim();
      if (!title || !date) {
        UI.showToast("Title and date are required.", "error");
        return;
      }
      if (date > Calc.toDateKey()) {
        UI.showToast("Date cannot be in the future.", "error");
        return;
      }

      let updatedDetails = { ...d };
      let emissions = rec.emissions;

      if (rec.category === "transport") {
        const dist = Number($("#edDist").value);
        if (isNaN(dist) || dist <= 0 || dist > 25000) { UI.showToast("Distance must be between 0.1 and 25,000 km.", "error"); return; }
        const mode = $("#edMode").value;
        const rawPax = Number($("#edPax").value);
        if (F.TRANSPORT[mode]?.supportsCarpool && (isNaN(rawPax) || rawPax < 1 || rawPax > 8)) {
          UI.showToast("Passengers must be between 1 and 8.", "error");
          return;
        }
        const rt = $("#edRt").checked;
        const calc = Calc.calcTransport({ mode, distanceKm: dist, passengers: rawPax, roundTrip: rt });
        emissions = calc.emissions;
        updatedDetails = { mode, distanceKm: dist, passengers: calc.passengers, roundTrip: rt };
      } else if (rec.category === "food") {
        const srv = Number($("#edSrv").value);
        const wg = Math.max(0, Number($("#edWasteG").value) || 0);
        if (isNaN(srv) || srv < 0 || srv > 20 || (srv === 0 && wg === 0)) {
          UI.showToast("Enter valid servings (or food waste > 0g).", "error");
          return;
        }
        const foodType = $("#edFood").value;
        emissions = Calc.calcFood({ foodType, servings: srv, wasteGrams: wg }).emissions;
        updatedDetails = { ...d, foodType, servings: srv, wasteGrams: wg };
      } else if (rec.category === "electricity") {
        const kwh = Number($("#edKwh").value);
        if (isNaN(kwh) || kwh <= 0) { UI.showToast("kWh must be greater than 0.", "error"); return; }
        const gridType = $("#edGrid").value;
        emissions = Calc.calcElectricity({ kwh, gridType }).emissions;
        updatedDetails = { kwh, gridType };
      } else if (rec.category === "waste") {
        const weightKg = Number($("#edWeight").value);
        if (isNaN(weightKg) || weightKg <= 0) { UI.showToast("Weight must be greater than 0.", "error"); return; }
        const wasteType = $("#edWasteType").value;
        const disposal = $("#edDisposal").value;
        emissions = Calc.calcWaste({ wasteType, weightKg, disposal }).emissions;
        updatedDetails = { wasteType, weightKg, disposal };
      }

      Store.updateActivity(id, { title, date, notes, emissions, details: updatedDetails });
      UI.closeModal();
      UI.showToast(`Updated record (${Calc.formatKg(emissions)} kg CO2e)!`);
      renderCurrentView();
    });
  }

  function openGoalSettingsModal() {
    const s = Store.getSettings();
    UI.openModal({
      title: "Personal Carbon Goal & Preferences",
      bodyHtml: `
        <div class="form-grid">
          <div class="form-group full">
            <label class="form-label">Display Name</label>
            <input type="text" id="setUserName" class="form-control" maxlength="40" value="${UI.escapeHtml(s.userName)}" />
          </div>
          <div class="form-group full">
            <label class="form-label">Daily Carbon Budget (kg CO2e / day)</label>
            <input type="number" id="setDailyGoal" class="form-control" min="1" max="100" step="0.5" value="${s.dailyGoalKg}" />
            <span class="form-hint">Reference: Global avg ≈ ${F.BENCHMARKS.globalDailyAvgKg} kg/day · 1.5°C target ≈ ${F.BENCHMARKS.parisTargetDailyKg} kg/day</span>
          </div>
          <div class="form-group full">
            <label class="form-label">Default Electricity Grid</label>
            <select id="setDefaultGrid" class="form-control">
              ${Object.values(F.ELECTRICITY_GRIDS).map((g) => `<option value="${g.id}" ${g.id === s.defaultGrid ? "selected" : ""}>${g.label} (${g.factor} kg/kWh)</option>`).join("")}
            </select>
          </div>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" data-close-modal>Cancel</button>
        <button type="button" class="btn btn-primary" id="saveSettingsBtn">Save Preferences</button>
      `
    });

    $("#saveSettingsBtn").addEventListener("click", () => {
      const goal = Number($("#setDailyGoal").value);
      if (isNaN(goal) || goal < 1 || goal > 100) {
        UI.showToast("Daily goal must be between 1 and 100 kg CO2e.", "error");
        return;
      }
      Store.updateSettings({
        userName: $("#setUserName").value.trim() || "Eco Explorer",
        dailyGoalKg: goal,
        defaultGrid: $("#setDefaultGrid").value
      });
      UI.closeModal();
      UI.showToast("Preferences saved!");
      renderCurrentView();
    });
  }

  function openFactorsGuideModal() {
    UI.openModal({
      title: "Documented Emission Factors Methodology",
      size: "modal-lg",
      bodyHtml: `
        <p style="font-size:0.84rem;color:var(--text-secondary);margin-bottom:16px;">
          EcoTrack AI calculates estimates in <strong>kg CO2e</strong> using representative factors sourced from
          <strong>UK DESNZ/DEFRA (2024)</strong>, <strong>US EPA GHG Hub / WARM</strong>, <strong>IEA</strong>, <strong>IPCC AR6</strong>, and <strong>Poore &amp; Nemecek (2018)</strong>.
        </p>

        <h4 style="font-size:0.9rem;margin:14px 0 8px;color:var(--cat-transport-dark);">1. Transportation (kg CO2e per passenger-km)</h4>
        <div class="table-scroll mb-4">
          <table class="data-table" style="min-width:480px;">
            <thead><tr><th>Mode</th><th>Factor</th><th>Source</th></tr></thead>
            <tbody>
              ${Object.values(F.TRANSPORT).map((m) => `<tr><td>${m.label}</td><td class="emission-cell">${m.factor} kg/km</td><td class="table-sub">${m.source}</td></tr>`).join("")}
            </tbody>
          </table>
        </div>

        <h4 style="font-size:0.9rem;margin:14px 0 8px;color:var(--cat-food-dark);">2. Food &amp; Food Waste (kg CO2e per serving / per kg waste)</h4>
        <div class="table-scroll mb-4">
          <table class="data-table" style="min-width:480px;">
            <thead><tr><th>Food Category</th><th>Factor</th><th>Unit</th></tr></thead>
            <tbody>
              ${Object.values(F.FOOD).map((m) => `<tr><td>${m.label}</td><td class="emission-cell">${m.factor} kg</td><td>${m.unit}</td></tr>`).join("")}
              <tr style="background:var(--cat-food-soft);"><td><strong>Uneaten Food Waste</strong></td><td class="emission-cell">${F.FOOD_WASTE_FACTOR.perKg} kg</td><td>per kg wasted</td></tr>
            </tbody>
          </table>
        </div>

        <h4 style="font-size:0.9rem;margin:14px 0 8px;color:var(--cat-electricity-dark);">3. Electricity Grids (kg CO2e per kWh)</h4>
        <div class="table-scroll mb-4">
          <table class="data-table" style="min-width:480px;">
            <thead><tr><th>Grid Mix</th><th>Factor</th><th>Source</th></tr></thead>
            <tbody>
              ${Object.values(F.ELECTRICITY_GRIDS).map((g) => `<tr><td>${g.label}</td><td class="emission-cell">${g.factor} kg/kWh</td><td class="table-sub">${g.source}</td></tr>`).join("")}
            </tbody>
          </table>
        </div>

        <h4 style="font-size:0.9rem;margin:14px 0 8px;color:var(--cat-waste-dark);">4. Waste Materials by Disposal Method (kg CO2e per kg)</h4>
        <div class="table-scroll">
          <table class="data-table" style="min-width:520px;">
            <thead><tr><th>Material</th><th>Landfill</th><th>Recycled</th><th>Composted</th><th>Incinerated</th></tr></thead>
            <tbody>
              ${Object.values(F.WASTE_TYPES).map((w) => `
                <tr>
                  <td>${w.label}</td>
                  <td>${w.factors.landfill}</td>
                  <td style="color:var(--green-700);font-weight:700;">${w.factors.recycled}</td>
                  <td>${w.factors.composted}</td>
                  <td>${w.factors.incinerated}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      `
    });
  }

  /* ========================================================================
     BOOTSTRAP & GLOBAL EVENT LISTENERS
     ======================================================================== */
  function init() {
    Store.ensureInitialized();
    hydrateIcons(document);
    $("#menuToggleBtn").innerHTML = UI.icon("menu");
    $("#sidebarCloseBtn").innerHTML = UI.icon("close");
    $("#modalCloseBtn").innerHTML = UI.icon("close");

    // Navigation clicks
    $$(".nav-item, .mobile-nav-btn").forEach((btn) => {
      btn.addEventListener("click", () => navigateTo(btn.dataset.view));
    });

    // Mobile drawer
    $("#menuToggleBtn").addEventListener("click", () => {
      $("#sidebar").classList.add("open");
      $("#sidebarBackdrop").classList.add("open");
    });
    const closeDrawer = () => {
      $("#sidebar").classList.remove("open");
      $("#sidebarBackdrop").classList.remove("open");
    };
    $("#sidebarCloseBtn").addEventListener("click", closeDrawer);
    $("#sidebarBackdrop").addEventListener("click", closeDrawer);

    // Quick buttons & modals
    $("#quickAddTopBtn").addEventListener("click", () => navigateTo("transport"));
    $("#editGoalMiniBtn").addEventListener("click", openGoalSettingsModal);
    $("#openFactorsBtn").addEventListener("click", openFactorsGuideModal);
    $("#openFactorsTopBtn").addEventListener("click", openFactorsGuideModal);

    // Close modal delegation
    $("#appModalOverlay").addEventListener("click", (e) => {
      if (e.target === $("#appModalOverlay") || e.target.closest("[data-close-modal]")) {
        UI.closeModal();
      }
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") UI.closeModal();
    });

    // Initial render from URL hash if present
    const initialView = (window.location.hash || "").replace(/^#/, "");
    navigateTo(VIEW_META[initialView] ? initialView : "dashboard", false);

    window.addEventListener("hashchange", () => {
      const target = (window.location.hash || "").replace(/^#/, "");
      if (VIEW_META[target] && target !== state.currentView) {
        navigateTo(target, false);
      }
    });
  }

  document.addEventListener("DOMContentLoaded", init);
})();
