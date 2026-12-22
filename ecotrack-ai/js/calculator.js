/* ==========================================================================
   EcoTrack AI — Carbon Calculation & Aggregation Engine
   ========================================================================== */

window.EcoCalc = (function () {
  const F = window.EcoFactors;

  function round(num, decimals = 2) {
    const p = Math.pow(10, decimals);
    return Math.round((Number(num) || 0) * p) / p;
  }

  function formatKg(num, decimals = 2) {
    const val = Number(num) || 0;
    return val.toLocaleString(undefined, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });
  }

  // Date helpers using local calendar date YYYY-MM-DD (avoids timezone shift bugs)
  function toDateKey(dateObj = new Date()) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, "0");
    const d = String(dateObj.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function parseDateKey(key) {
    const [y, m, d] = key.split("-").map(Number);
    return new Date(y, m - 1, d);
  }

  function daysAgoKey(n) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - n);
    return toDateKey(d);
  }

  function formatShortDate(key) {
    const d = parseDateKey(key);
    return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  }

  function formatFullDate(key) {
    const d = parseDateKey(key);
    return d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" });
  }

  // Individual category calculators
  function calcTransport({ mode, distanceKm, passengers = 1, roundTrip = false }) {
    const meta = F.TRANSPORT[mode] || F.TRANSPORT.petrol_car;
    const dist = Math.max(0, Number(distanceKm) || 0);
    const effectiveDist = roundTrip ? dist * 2 : dist;
    const occ = meta.supportsCarpool ? Math.max(1, Math.min(8, Math.floor(Number(passengers) || 1))) : 1;
    const emissions = (effectiveDist * meta.factor) / occ;
    return {
      emissions: round(emissions, 2),
      effectiveDist: round(effectiveDist, 1),
      factor: meta.factor,
      passengers: occ,
      meta
    };
  }

  function calcFood({ foodType, servings = 1, wasteGrams = 0 }) {
    const meta = F.FOOD[foodType] || F.FOOD.vegetarian;
    const srv = Math.max(0, Number(servings) || 0);
    const wasteG = Math.max(0, Number(wasteGrams) || 0);
    const mealEmissions = srv * meta.factor;
    const wasteEmissions = (wasteG / 1000) * F.FOOD_WASTE_FACTOR.perKg;
    return {
      emissions: round(mealEmissions + wasteEmissions, 2),
      mealEmissions: round(mealEmissions, 2),
      wasteEmissions: round(wasteEmissions, 2),
      factor: meta.factor,
      wasteFactor: F.FOOD_WASTE_FACTOR.perKg,
      meta
    };
  }

  function calcElectricity({ kwh, gridType = "global_avg" }) {
    const meta = F.ELECTRICITY_GRIDS[gridType] || F.ELECTRICITY_GRIDS.global_avg;
    const energy = Math.max(0, Number(kwh) || 0);
    const emissions = energy * meta.factor;
    return {
      emissions: round(emissions, 2),
      factor: meta.factor,
      kwh: round(energy, 2),
      meta
    };
  }

  function calcWaste({ wasteType, weightKg, disposal = "landfill" }) {
    const meta = F.WASTE_TYPES[wasteType] || F.WASTE_TYPES.other;
    const method = F.DISPOSAL_METHODS[disposal] ? disposal : "landfill";
    const weight = Math.max(0, Number(weightKg) || 0);
    const factor = meta.factors[method];
    const emissions = weight * factor;
    return {
      emissions: round(emissions, 2),
      factor,
      weightKg: round(weight, 2),
      method,
      meta
    };
  }

  // Largest-remainder percentage distribution so displayed percentages always sum to 100.0%
  function computePercentages(valuesObj, decimals = 1) {
    const keys = Object.keys(valuesObj);
    const total = keys.reduce((sum, k) => sum + (Number(valuesObj[k]) || 0), 0);
    const result = {};
    if (total <= 0) {
      keys.forEach((k) => { result[k] = 0; });
      return result;
    }

    const scale = Math.pow(10, decimals);
    const target = 100 * scale;
    const parts = keys.map((k) => {
      const exact = ((Number(valuesObj[k]) || 0) / total) * target;
      const floored = Math.floor(exact);
      return { key: k, floored, remainder: exact - floored };
    });

    let remainderUnits = target - parts.reduce((s, p) => s + p.floored, 0);
    parts.sort((a, b) => b.remainder - a.remainder);
    for (let i = 0; i < remainderUnits; i++) {
      parts[i % parts.length].floored += 1;
    }
    parts.forEach((p) => {
      result[p.key] = p.floored / scale;
    });
    return result;
  }

  function summarizeRecords(records) {
    const totals = { transport: 0, food: 0, electricity: 0, waste: 0 };
    const counts = { transport: 0, food: 0, electricity: 0, waste: 0 };
    let grandTotal = 0;

    records.forEach((r) => {
      const val = Number(r.emissions) || 0;
      if (totals[r.category] !== undefined) {
        totals[r.category] += val;
        counts[r.category] += 1;
      }
      grandTotal += val;
    });

    Object.keys(totals).forEach((k) => { totals[k] = round(totals[k], 2); });
    const percentages = computePercentages(totals, 1);

    return {
      total: round(grandTotal, 2),
      count: records.length,
      totals,
      counts,
      percentages
    };
  }

  function filterByRange(records, startKey, endKey) {
    return records.filter((r) => r.date >= startKey && r.date <= endKey);
  }

  function getRangeSeries(records, days = 7) {
    const byDate = {};
    for (let i = days - 1; i >= 0; i--) {
      const key = daysAgoKey(i);
      byDate[key] = {
        date: key,
        label: days <= 7
          ? parseDateKey(key).toLocaleDateString(undefined, { weekday: "short" })
          : formatShortDate(key),
        total: 0,
        transport: 0,
        food: 0,
        electricity: 0,
        waste: 0
      };
    }

    records.forEach((r) => {
      if (byDate[r.date]) {
        const val = Number(r.emissions) || 0;
        byDate[r.date].total += val;
        if (byDate[r.date][r.category] !== undefined) {
          byDate[r.date][r.category] += val;
        }
      }
    });

    return Object.values(byDate).map((d) => ({
      ...d,
      total: round(d.total, 2),
      transport: round(d.transport, 2),
      food: round(d.food, 2),
      electricity: round(d.electricity, 2),
      waste: round(d.waste, 2)
    }));
  }

  function getWeeklyBuckets(records, weeks = 4) {
    const buckets = [];
    for (let w = weeks - 1; w >= 0; w--) {
      const endOffset = w * 7;
      const startOffset = endOffset + 6;
      const startKey = daysAgoKey(startOffset);
      const endKey = daysAgoKey(endOffset);
      const slice = filterByRange(records, startKey, endKey);
      const sum = summarizeRecords(slice);
      buckets.push({
        label: w === 0 ? "This Week" : w === 1 ? "Last Week" : `${formatShortDate(startKey)}`,
        rangeLabel: `${formatShortDate(startKey)} – ${formatShortDate(endKey)}`,
        total: sum.total,
        transport: sum.totals.transport,
        food: sum.totals.food,
        electricity: sum.totals.electricity,
        waste: sum.totals.waste
      });
    }
    return buckets;
  }

  function getWeekdayAverages(records) {
    const names = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const sums = Array(7).fill(0);
    const daySets = Array.from({ length: 7 }, () => new Set());
    records.forEach((r) => {
      const d = parseDateKey(r.date).getDay();
      sums[d] += Number(r.emissions) || 0;
      daySets[d].add(r.date);
    });
    // Order Mon -> Sun for natural reading
    const order = [1, 2, 3, 4, 5, 6, 0];
    return order.map((idx) => {
      const daysCount = Math.max(1, daySets[idx].size);
      return {
        label: names[idx],
        total: round(sums[idx] / daysCount, 2),
        daysObserved: daySets[idx].size
      };
    });
  }

  function getEquivalents(kg) {
    const val = Math.max(0, Number(kg) || 0);
    return {
      treesPerYear: round(val / F.BENCHMARKS.treeAbsorbsKgPerYear, 2),
      phoneCharges: Math.round(val / F.BENCHMARKS.smartphoneChargeKg),
      carKm: round(val / F.BENCHMARKS.petrolCarPerKmKg, 1),
      annualizedTonnes: round((val * 365) / 1000, 2)
    };
  }

  function pctChange(current, previous) {
    if (!previous || previous <= 0) {
      return current > 0 ? null : 0;
    }
    return round(((current - previous) / previous) * 100, 1);
  }

  return {
    round,
    formatKg,
    toDateKey,
    parseDateKey,
    daysAgoKey,
    formatShortDate,
    formatFullDate,
    calcTransport,
    calcFood,
    calcElectricity,
    calcWaste,
    computePercentages,
    summarizeRecords,
    filterByRange,
    getRangeSeries,
    getWeeklyBuckets,
    getWeekdayAverages,
    getEquivalents,
    pctChange
  };
})();
