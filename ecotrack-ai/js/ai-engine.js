/* ==========================================================================
   EcoTrack AI — Client-Side AI Carbon Analysis Engine
   Analyses real user records to identify hotspots, compute Eco Score,
   detect trends, and produce quantified personalized recommendations.
   ========================================================================== */

window.EcoAI = (function () {
  const F = window.EcoFactors;
  const Calc = window.EcoCalc;

  function analyze(records, settings, windowDays = 7) {
    const startKey = Calc.daysAgoKey(windowDays - 1);
    const endKey = Calc.daysAgoKey(0);
    const periodRecords = Calc.filterByRange(records, startKey, endKey);

    const prevStart = Calc.daysAgoKey(windowDays * 2 - 1);
    const prevEnd = Calc.daysAgoKey(windowDays);
    const prevRecords = Calc.filterByRange(records, prevStart, prevEnd);

    const summary = Calc.summarizeRecords(periodRecords);
    const prevSummary = Calc.summarizeRecords(prevRecords);

    // Distinct active days in period
    const activeDays = Math.max(1, new Set(periodRecords.map((r) => r.date)).size);
    const avgDailyKg = Calc.round(summary.total / windowDays, 2);
    const activeAvgDailyKg = Calc.round(summary.total / activeDays, 2);
    const trendPct = Calc.pctChange(summary.total, prevSummary.total);

    // Compute Eco Score (0 - 100): 100 at <= Paris daily target, scales smoothly downward
    const target = F.BENCHMARKS.parisTargetDailyKg;
    const globalAvg = F.BENCHMARKS.globalDailyAvgKg;
    let ecoScore = 100;
    if (periodRecords.length === 0) {
      ecoScore = 0;
    } else if (avgDailyKg <= target) {
      ecoScore = 94 + Math.min(6, ((target - avgDailyKg) / target) * 6);
    } else if (avgDailyKg <= globalAvg) {
      ecoScore = 94 - ((avgDailyKg - target) / (globalAvg - target)) * 32;
    } else {
      ecoScore = 62 - Math.min(48, ((avgDailyKg - globalAvg) / globalAvg) * 42);
    }
    ecoScore = Math.round(Math.max(0, Math.min(100, ecoScore)));

    let scoreLabel = "No Data Yet";
    if (periodRecords.length > 0) {
      if (ecoScore >= 85) scoreLabel = "Eco Leader";
      else if (ecoScore >= 70) scoreLabel = "Low-Carbon Track";
      else if (ecoScore >= 52) scoreLabel = "Moderate Impact";
      else scoreLabel = "High Reduction Potential";
    }

    // Top emitting category
    const rankedCategories = Object.keys(summary.totals)
      .map((key) => ({
        key,
        label: F.CATEGORIES[key].label,
        total: summary.totals[key],
        pct: summary.percentages[key],
        count: summary.counts[key]
      }))
      .sort((a, b) => b.total - a.total);

    const topCategory = rankedCategories[0];

    // Top 5 highest individual emission activities
    const hotspots = [...periodRecords]
      .sort((a, b) => (b.emissions || 0) - (a.emissions || 0))
      .slice(0, 5);

    // Generate personalized recommendations based on actual activity details
    const recommendations = [];

    if (periodRecords.length === 0) {
      recommendations.push({
        priority: "low",
        category: "transport",
        title: "Log your first day of activities",
        description: "Add transportation, food, electricity, and waste entries to unlock tailored AI insights and weekly reduction projections.",
        weeklySavingKg: 0,
        annualSavingKg: 0,
        actionLabel: "Open Transportation Tracker",
        targetView: "transport"
      });
    } else {
      // 1. Transport analysis
      const petrolTrips = periodRecords.filter(
        (r) => r.category === "transport" && ["petrol_car", "diesel_car"].includes(r.details?.mode)
      );
      const flightTrips = periodRecords.filter(
        (r) => r.category === "transport" && r.details?.mode === "flight_short"
      );

      if (flightTrips.length > 0) {
        const flightCo2 = flightTrips.reduce((s, r) => s + r.emissions, 0);
        const railEquivalent = flightCo2 * 0.14;
        const saving = Calc.round(flightCo2 - railEquivalent, 1);
        recommendations.push({
          priority: "high",
          category: "transport",
          title: "Short-haul flight detected — consider rail",
          description: `Flights generated ${Calc.formatKg(flightCo2)} kg CO2e in this period. Switching short-haul trips under 600 km to train can cut ~86% of travel emissions.`,
          weeklySavingKg: Calc.round((saving / windowDays) * 7, 1),
          annualSavingKg: Calc.round(saving, 0),
          actionLabel: "Compare Transport Modes",
          targetView: "transport"
        });
      }

      if (petrolTrips.length > 0) {
        const carCo2 = petrolTrips.reduce((s, r) => s + r.emissions, 0);
        const carKm = petrolTrips.reduce((s, r) => s + ((r.details?.distanceKm || 0) * (r.details?.roundTrip ? 2 : 1)), 0);
        const savedByRailOrBus = carCo2 * 0.50; // replacing half of solo drives with bus/rail
        const weeklySave = Calc.round((savedByRailOrBus / windowDays) * 7, 1);
        recommendations.push({
          priority: summary.percentages.transport >= 35 ? "high" : "medium",
          category: "transport",
          title: `Shift ${Math.max(1, Math.round(petrolTrips.length / 2))} car trips to public transit or carpool`,
          description: `You logged ${Calc.round(carKm, 1)} km in petrol/diesel cars (${Calc.formatKg(carCo2)} kg CO2e). Swapping half of these for train, bus, or carpooling cuts travel emissions dramatically.`,
          weeklySavingKg: weeklySave,
          annualSavingKg: Calc.round(weeklySave * 52, 0),
          actionLabel: "Log Green Commute",
          targetView: "transport"
        });
      }

      // 2. Food & Food Waste analysis
      const beefMeals = periodRecords.filter(
        (r) => r.category === "food" && r.details?.foodType === "beef"
      );
      const totalFoodWasteG = periodRecords
        .filter((r) => r.category === "food")
        .reduce((s, r) => s + (Number(r.details?.wasteGrams) || 0), 0);

      if (beefMeals.length > 0) {
        const beefServings = beefMeals.reduce((s, r) => s + Math.max(0, Number(r.details?.servings) || 1), 0);
        const beefMealCo2 = beefServings * F.FOOD.beef.factor;
        const swappedCo2 = beefServings * F.FOOD.vegetarian.factor;
        const saving = Math.max(0, beefMealCo2 - swappedCo2);
        const weeklySave = Calc.round((saving / windowDays) * 7, 1);
        recommendations.push({
          priority: "high",
          category: "food",
          title: `Swap ${beefMeals.length} red-meat meal${beefMeals.length > 1 ? "s" : ""} for plant-rich options`,
          description: `Beef/lamb accounted for ${Calc.formatKg(beefMealCo2)} kg CO2e. Choosing lentil, bean, or vegetarian plates lowers meal carbon footprint by up to 89%.`,
          weeklySavingKg: weeklySave,
          annualSavingKg: Calc.round(weeklySave * 52, 0),
          actionLabel: "Track Plant-Based Meal",
          targetView: "food"
        });
      }

      if (totalFoodWasteG >= 150) {
        const wasteCo2 = (totalFoodWasteG / 1000) * F.FOOD_WASTE_FACTOR.perKg;
        const weeklySave = Calc.round((wasteCo2 * 0.8 / windowDays) * 7, 1);
        recommendations.push({
          priority: "medium",
          category: "food",
          title: "Reduce leftover food waste with meal planning",
          description: `You logged ${(totalFoodWasteG / 1000).toFixed(2)} kg of food waste (${Calc.formatKg(wasteCo2)} kg CO2e). Storing leftovers and portioning meals can avoid ~80% of this methane impact.`,
          weeklySavingKg: weeklySave,
          annualSavingKg: Calc.round(weeklySave * 52, 0),
          actionLabel: "Log Food & Waste",
          targetView: "food"
        });
      }

      // 3. Electricity analysis
      const elecLogs = periodRecords.filter((r) => r.category === "electricity");
      const totalKwh = elecLogs.reduce((s, r) => s + (Number(r.details?.kwh) || 0), 0);
      const gridCo2 = elecLogs.reduce((s, r) => s + r.emissions, 0);
      const highCarbonGrid = elecLogs.some((r) => ["global_avg", "coal_heavy", "gas_heavy"].includes(r.details?.gridType));

      if (totalKwh > 0) {
        const efficiencySave = gridCo2 * 0.15;
        const weeklySave = Calc.round((efficiencySave / windowDays) * 7, 1);
        recommendations.push({
          priority: summary.percentages.electricity >= 30 ? "high" : "medium",
          category: "electricity",
          title: highCarbonGrid
            ? "Cut peak electricity 15% & consider a green tariff"
            : "Optimize home appliances for deeper kWh savings",
          description: `Electricity usage reached ${Calc.round(totalKwh, 1)} kWh (${Calc.formatKg(gridCo2)} kg CO2e). Using LED lighting, cold-water laundry, smart power strips, and +2°C AC adjustments typically saves ~15%.`,
          weeklySavingKg: weeklySave,
          annualSavingKg: Calc.round(weeklySave * 52, 0),
          actionLabel: "Open Electricity Tracker",
          targetView: "electricity"
        });
      }

      // 4. Waste analysis
      const landfillWaste = periodRecords.filter(
        (r) => r.category === "waste" && r.details?.disposal === "landfill"
      );
      if (landfillWaste.length > 0) {
        const lwCo2 = landfillWaste.reduce((s, r) => s + r.emissions, 0);
        const potentialDivert = lwCo2 * 0.65;
        const weeklySave = Calc.round((potentialDivert / windowDays) * 7, 1);
        recommendations.push({
          priority: summary.percentages.waste >= 15 ? "medium" : "low",
          category: "waste",
          title: "Divert landfill waste via recycling & composting",
          description: `${landfillWaste.length} waste entries went to general landfill (${Calc.formatKg(lwCo2)} kg CO2e). Recycling plastics/paper and composting organic scraps cuts waste emissions by ~65–90%.`,
          weeklySavingKg: weeklySave,
          annualSavingKg: Calc.round(weeklySave * 52, 0),
          actionLabel: "Log Recycled Waste",
          targetView: "waste"
        });
      }

      // Positive reinforcement if user has great habits
      const zeroCarbonTrips = periodRecords.filter(
        (r) => r.category === "transport" && ["bicycle", "train"].includes(r.details?.mode)
      ).length;
      if (zeroCarbonTrips >= 2) {
        recommendations.push({
          priority: "low",
          category: "transport",
          title: "Great momentum on low-carbon travel!",
          description: `You logged ${zeroCarbonTrips} bicycle or rail journeys recently. Keep stacking clean commutes to stay below your ${settings.dailyGoalKg} kg/day goal.`,
          weeklySavingKg: 0,
          annualSavingKg: 0,
          actionLabel: "Explore More Eco Tips",
          targetView: "tips"
        });
      }
    }

    // Sort high -> medium -> low by weekly saving
    const priorityRank = { high: 0, medium: 1, low: 2 };
    recommendations.sort((a, b) => {
      if (priorityRank[a.priority] !== priorityRank[b.priority]) {
        return priorityRank[a.priority] - priorityRank[b.priority];
      }
      return b.weeklySavingKg - a.weeklySavingKg;
    });

    // Dynamic natural-language executive summary
    let narrative = "";
    if (periodRecords.length === 0) {
      narrative = "Start logging your daily activities so EcoTrack AI can analyze your emission hotspots and craft a personalized reduction plan.";
    } else {
      const goalDelta = avgDailyKg - settings.dailyGoalKg;
      const goalText = goalDelta <= 0
        ? `you are ${Calc.formatKg(Math.abs(goalDelta))} kg CO2e/day under your personal goal`
        : `you are ${Calc.formatKg(goalDelta)} kg CO2e/day above your personal goal`;
      const trendText = trendPct === null
        ? ""
        : trendPct < 0
          ? ` That's a ${Math.abs(trendPct)}% drop vs the previous ${windowDays} days.`
          : trendPct > 0
            ? ` That's up ${trendPct}% vs the previous ${windowDays} days.`
            : ` That's steady compared to the previous ${windowDays} days.`;
      narrative = `Over the last ${windowDays} days, ${topCategory.label} is your largest emission driver at ${topCategory.pct.toFixed(1)}% (${Calc.formatKg(topCategory.total)} kg CO2e). At ${Calc.formatKg(avgDailyKg)} kg/day, ${goalText}.${trendText}`;
    }

    const totalPotentialWeeklySave = Calc.round(
      recommendations.reduce((s, r) => s + (r.weeklySavingKg || 0), 0),
      1
    );

    return {
      windowDays,
      summary,
      prevSummary,
      avgDailyKg,
      activeAvgDailyKg,
      trendPct,
      ecoScore,
      scoreLabel,
      rankedCategories,
      topCategory,
      hotspots,
      recommendations,
      narrative,
      totalPotentialWeeklySave,
      annualPotentialSave: Calc.round(totalPotentialWeeklySave * 52, 0)
    };
  }

  return { analyze };
})();
