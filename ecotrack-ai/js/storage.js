/* ==========================================================================
   EcoTrack AI — localStorage Persistence, Sample Data & Exports
   ========================================================================== */

window.EcoStorage = (function () {
  const Calc = window.EcoCalc;
  const KEYS = {
    activities: "ecotrack_ai_activities_v1",
    settings: "ecotrack_ai_settings_v1",
    bookmarks: "ecotrack_ai_bookmarked_tips_v1",
    pledges: "ecotrack_ai_pledges_v1",
    seeded: "ecotrack_ai_seeded_v1"
  };

  const DEFAULT_SETTINGS = {
    dailyGoalKg: 10.0,
    userName: "Eco Explorer",
    defaultGrid: "global_avg"
  };

  function generateId() {
    return "act_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
  }

  // Deterministic pseudo-random helper so initial sample data looks natural & realistic
  function seededRandom(seed) {
    let s = seed;
    return () => {
      s = (s * 1664525 + 1013904223) % 4294967296;
      return s / 4294967296;
    };
  }

  function buildSampleData() {
    const rand = seededRandom(202604);
    const items = [];

    for (let dayOffset = 29; dayOffset >= 0; dayOffset--) {
      const date = Calc.daysAgoKey(dayOffset);
      const dt = Calc.parseDateKey(date);
      const isWeekend = dt.getDay() === 0 || dt.getDay() === 6;

      // 1. Transportation (almost every day)
      if (!isWeekend) {
        const modeRoll = rand();
        if (modeRoll < 0.42) {
          const dist = Math.round(8 + rand() * 14);
          const calc = Calc.calcTransport({ mode: "petrol_car", distanceKm: dist, passengers: 1, roundTrip: false });
          items.push({
            id: `sample_t_${dayOffset}`,
            category: "transport",
            title: "Office Commute (Petrol Car)",
            date,
            emissions: calc.emissions,
            notes: "Weekday commute across town",
            details: { mode: "petrol_car", distanceKm: dist, passengers: 1, roundTrip: false }
          });
        } else if (modeRoll < 0.72) {
          const dist = Math.round(12 + rand() * 12);
          const calc = Calc.calcTransport({ mode: "bus", distanceKm: dist, passengers: 1, roundTrip: false });
          items.push({
            id: `sample_t_${dayOffset}`,
            category: "transport",
            title: "City Bus Commute",
            date,
            emissions: calc.emissions,
            notes: "Public transit round trip",
            details: { mode: "bus", distanceKm: dist, passengers: 1, roundTrip: false }
          });
        } else if (modeRoll < 0.90) {
          const dist = Math.round(14 + rand() * 16);
          const calc = Calc.calcTransport({ mode: "train", distanceKm: dist, passengers: 1, roundTrip: false });
          items.push({
            id: `sample_t_${dayOffset}`,
            category: "transport",
            title: "Metro / Rail Ride",
            date,
            emissions: calc.emissions,
            notes: "Low-carbon rail commute",
            details: { mode: "train", distanceKm: dist, passengers: 1, roundTrip: false }
          });
        } else {
          const dist = Math.round(4 + rand() * 6);
          const calc = Calc.calcTransport({ mode: "bicycle", distanceKm: dist, passengers: 1, roundTrip: false });
          items.push({
            id: `sample_t_${dayOffset}`,
            category: "transport",
            title: "Bicycle Ride",
            date,
            emissions: calc.emissions,
            notes: "Active zero-carbon commute",
            details: { mode: "bicycle", distanceKm: dist, passengers: 1, roundTrip: false }
          });
        }
      } else if (rand() < 0.75) {
        const dist = Math.round(10 + rand() * 24);
        const mode = rand() < 0.55 ? "hybrid_car" : "petrol_car";
        const passengers = rand() < 0.65 ? 2 : 1;
        const calc = Calc.calcTransport({ mode, distanceKm: dist, passengers, roundTrip: false });
        items.push({
          id: `sample_t_${dayOffset}`,
          category: "transport",
          title: passengers > 1 ? "Weekend Carpool Trip" : "Weekend Errands Drive",
          date,
          emissions: calc.emissions,
          notes: "Market & family visit",
          details: { mode, distanceKm: dist, passengers, roundTrip: false }
        });
      }

      // 2. Food (1-2 realistic logs per day)
      const foodChoices = [
        { foodType: "poultry", title: "Grilled Chicken Bowl", mealTime: "Lunch", srv: 1 },
        { foodType: "vegetarian", title: "Veggie Grain & Egg Plate", mealTime: "Lunch", srv: 1 },
        { foodType: "vegan", title: "Lentil & Roasted Veg Curry", mealTime: "Dinner", srv: 1 },
        { foodType: "dairy", title: "Cheese Pasta & Salad", mealTime: "Dinner", srv: 1 },
        { foodType: "fish", title: "Baked Salmon & Rice", mealTime: "Dinner", srv: 1 },
        { foodType: "beef", title: "Steak / Beef Burger", mealTime: "Dinner", srv: 1 }
      ];
      const fPick = foodChoices[Math.floor(rand() * (rand() < 0.22 ? 6 : 5))];
      const wasteG = rand() < 0.45 ? Math.round(40 + rand() * 140) : 0;
      const fCalc = Calc.calcFood({ foodType: fPick.foodType, servings: fPick.srv, wasteGrams: wasteG });
      items.push({
        id: `sample_f1_${dayOffset}`,
        category: "food",
        title: fPick.title,
        date,
        emissions: fCalc.emissions,
        notes: wasteG > 0 ? `Includes ${wasteG}g leftover waste` : "Zero food waste!",
        details: { foodType: fPick.foodType, mealTime: fPick.mealTime, servings: fPick.srv, wasteGrams: wasteG }
      });

      if (dayOffset <= 9 || rand() < 0.55) {
        const bfType = rand() < 0.5 ? "vegan" : "dairy";
        const bfTitle = bfType === "vegan" ? "Oatmeal & Seasonal Fruit" : "Yogurt, Eggs & Toast";
        const bfCalc = Calc.calcFood({ foodType: bfType, servings: 1, wasteGrams: 0 });
        items.push({
          id: `sample_f2_${dayOffset}`,
          category: "food",
          title: bfTitle,
          date,
          emissions: bfCalc.emissions,
          notes: "Home-prepared breakfast",
          details: { foodType: bfType, mealTime: "Breakfast", servings: 1, wasteGrams: 0 }
        });
      }

      // 3. Electricity (daily meter estimate)
      const kwh = Calc.round((isWeekend ? 6.5 : 5.0) + rand() * 4.5, 1);
      const gridType = rand() < 0.72 ? "global_avg" : "low_carbon";
      const eCalc = Calc.calcElectricity({ kwh, gridType });
      items.push({
        id: `sample_e_${dayOffset}`,
        category: "electricity",
        title: isWeekend ? "Home Electricity (Weekend)" : "Home Electricity (Daily Meter)",
        date,
        emissions: eCalc.emissions,
        notes: "Lighting, fridge, laptop & appliances",
        details: { kwh, gridType, sourceLabel: isWeekend ? "Weekend appliances & cooling" : "Daily home usage" }
      });

      // 4. Waste (logged every 2-3 days + today)
      if (dayOffset === 0 || dayOffset === 2 || dayOffset % 3 === 0) {
        const wOptions = [
          { wasteType: "plastic", disposal: rand() < 0.55 ? "recycled" : "landfill", weightKg: Calc.round(0.2 + rand() * 0.5, 2), title: "Household Plastic Packaging" },
          { wasteType: "paper", disposal: "recycled", weightKg: Calc.round(0.3 + rand() * 0.8, 2), title: "Paper & Delivery Cardboard" },
          { wasteType: "organic", disposal: rand() < 0.5 ? "composted" : "landfill", weightKg: Calc.round(0.4 + rand() * 0.9, 2), title: "Kitchen Organic Scraps" },
          { wasteType: "other", disposal: "landfill", weightKg: Calc.round(0.4 + rand() * 0.7, 2), title: "General Household Trash" }
        ];
        const wPick = wOptions[Math.floor(rand() * wOptions.length)];
        const wCalc = Calc.calcWaste({ wasteType: wPick.wasteType, weightKg: wPick.weightKg, disposal: wPick.disposal });
        items.push({
          id: `sample_w_${dayOffset}`,
          category: "waste",
          title: wPick.title,
          date,
          emissions: wCalc.emissions,
          notes: `Disposed via ${wPick.disposal}`,
          details: { wasteType: wPick.wasteType, weightKg: wPick.weightKg, disposal: wPick.disposal }
        });
      }
    }

    // Sort newest first
    items.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.id.localeCompare(a.id)));
    return items;
  }

  const memoryStore = {};

  function storageGet(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return Object.prototype.hasOwnProperty.call(memoryStore, key) ? memoryStore[key] : null;
    }
  }

  function storageSet(key, value) {
    try {
      localStorage.setItem(key, value);
      return true;
    } catch {
      memoryStore[key] = value;
      return false;
    }
  }

  function safeRead(key, fallback) {
    try {
      const raw = storageGet(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function safeWrite(key, value) {
    try {
      return storageSet(key, JSON.stringify(value));
    } catch {
      return false;
    }
  }

  function sortActivitiesNewestFirst(list) {
    return list.sort((a, b) => {
      if (a.date < b.date) return 1;
      if (a.date > b.date) return -1;
      const aTime = a.createdAt || a.id || "";
      const bTime = b.createdAt || b.id || "";
      return bTime.localeCompare(aTime);
    });
  }

  function ensureInitialized() {
    const wasSeeded = storageGet(KEYS.seeded);
    if (!wasSeeded) {
      safeWrite(KEYS.activities, buildSampleData());
      safeWrite(KEYS.settings, DEFAULT_SETTINGS);
      safeWrite(KEYS.bookmarks, []);
      safeWrite(KEYS.pledges, { date: Calc.toDateKey(), completed: ["reusable_bottle"] });
      storageSet(KEYS.seeded, "1");
    }
  }

  function getActivities() {
    ensureInitialized();
    const list = safeRead(KEYS.activities, []);
    return Array.isArray(list) ? list : [];
  }

  function saveActivities(list) {
    return safeWrite(KEYS.activities, list);
  }

  function addActivity(activity) {
    const list = getActivities();
    const record = {
      id: generateId(),
      createdAt: new Date().toISOString(),
      ...activity
    };
    list.unshift(record);
    sortActivitiesNewestFirst(list);
    saveActivities(list);
    return record;
  }

  function updateActivity(id, patch) {
    const list = getActivities();
    const idx = list.findIndex((item) => item.id === id);
    if (idx === -1) return null;
    list[idx] = { ...list[idx], ...patch, updatedAt: new Date().toISOString() };
    sortActivitiesNewestFirst(list);
    saveActivities(list);
    return list[idx];
  }

  function deleteActivity(id) {
    const list = getActivities().filter((item) => item.id !== id);
    saveActivities(list);
    return list;
  }

  function clearAllActivities() {
    saveActivities([]);
  }

  function restoreSampleData() {
    const samples = buildSampleData();
    saveActivities(samples);
    return samples;
  }

  function getSettings() {
    ensureInitialized();
    return { ...DEFAULT_SETTINGS, ...safeRead(KEYS.settings, {}) };
  }

  function updateSettings(patch) {
    const next = { ...getSettings(), ...patch };
    safeWrite(KEYS.settings, next);
    return next;
  }

  function getBookmarks() {
    ensureInitialized();
    const list = safeRead(KEYS.bookmarks, []);
    return Array.isArray(list) ? list : [];
  }

  function toggleBookmark(tipId) {
    const list = getBookmarks();
    const exists = list.includes(tipId);
    const next = exists ? list.filter((id) => id !== tipId) : [...list, tipId];
    safeWrite(KEYS.bookmarks, next);
    return next;
  }

  function getPledgesState() {
    ensureInitialized();
    const today = Calc.toDateKey();
    const saved = safeRead(KEYS.pledges, { date: today, completed: [] });
    if (!saved || saved.date !== today || !Array.isArray(saved.completed)) {
      return { date: today, completed: [] };
    }
    return saved;
  }

  function togglePledge(pledgeId) {
    const state = getPledgesState();
    const exists = state.completed.includes(pledgeId);
    const completed = exists
      ? state.completed.filter((id) => id !== pledgeId)
      : [...state.completed, pledgeId];
    const next = { date: Calc.toDateKey(), completed };
    safeWrite(KEYS.pledges, next);
    return next;
  }

  function exportCSV(records) {
    const headers = ["Date", "Category", "Activity", "Emissions (kg CO2e)", "Details", "Notes"];
    const escape = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = records.map((r) => [
      r.date,
      r.category,
      r.title,
      Number(r.emissions).toFixed(2),
      JSON.stringify(r.details || {}),
      r.notes || ""
    ].map(escape).join(","));
    return [headers.join(","), ...rows].join("\n");
  }

  function triggerDownload(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  return {
    ensureInitialized,
    getActivities,
    addActivity,
    updateActivity,
    deleteActivity,
    clearAllActivities,
    restoreSampleData,
    getSettings,
    updateSettings,
    getBookmarks,
    toggleBookmark,
    getPledgesState,
    togglePledge,
    exportCSV,
    triggerDownload
  };
})();
