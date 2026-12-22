/* ==========================================================================
   EcoTrack AI — Eco-Friendly Tips & Daily Environmental Pledges
   ========================================================================== */

window.EcoTips = (function () {
  const TIPS = [
    {
      id: "tip_transit_1",
      category: "transport",
      group: "Public Transportation",
      title: "Swap two solo car trips for bus or rail",
      body: "Taking a train instead of driving a petrol car cuts emissions per kilometer by roughly 80% while saving fuel and parking stress.",
      impact: "Save ~3.5 kg CO2e / week",
      difficulty: "Easy"
    },
    {
      id: "tip_transit_2",
      category: "transport",
      group: "Public Transportation",
      title: "Walk or cycle errands under 3 km",
      body: "Short cold-start car trips burn disproportionately more fuel per km. Walking or cycling emits zero direct carbon and boosts daily health.",
      impact: "Save ~1.8 kg CO2e / week",
      difficulty: "Easy"
    },
    {
      id: "tip_transit_3",
      category: "transport",
      group: "Public Transportation",
      title: "Carpool for work or weekend outings",
      body: "Sharing a single car with just one other passenger immediately cuts your personal commute emissions in half.",
      impact: "Save ~4.2 kg CO2e / week",
      difficulty: "Medium"
    },
    {
      id: "tip_elec_1",
      category: "electricity",
      group: "Saving Electricity",
      title: "Eliminate vampire standby power",
      body: "Chargers, monitors, TVs, and game consoles draw idle power 24/7. Switching off smart power strips overnight saves 5–10% on electricity.",
      impact: "Save ~2.1 kg CO2e / week",
      difficulty: "Easy"
    },
    {
      id: "tip_elec_2",
      category: "electricity",
      group: "Saving Electricity",
      title: "Shift laundry to cold water & air dry",
      body: "Heating water uses nearly 90% of a washing machine's energy. Washing cold and line-drying protects fabrics and cuts carbon sharply.",
      impact: "Save ~3.4 kg CO2e / week",
      difficulty: "Easy"
    },
    {
      id: "tip_elec_3",
      category: "electricity",
      group: "Saving Electricity",
      title: "Adjust heating & AC by just 1–2°C",
      body: "Lowering winter heating or raising summer AC by 2°C reduces HVAC electricity demand by roughly 10–14% with minimal comfort change.",
      impact: "Save ~4.8 kg CO2e / week",
      difficulty: "Easy"
    },
    {
      id: "tip_elec_4",
      category: "electricity",
      group: "Saving Electricity",
      title: "Switch to LED bulbs & daylighting",
      body: "LEDs consume up to 80% less electricity than halogen or incandescent bulbs and last far longer.",
      impact: "Save ~1.6 kg CO2e / week",
      difficulty: "Easy"
    },
    {
      id: "tip_food_1",
      category: "food",
      group: "Reducing Food Waste",
      title: "Plan meals around your fridge first",
      body: "Checking what expires soon before shopping stops edible food from entering landfill, where it decomposes into potent methane.",
      impact: "Save ~3.0 kg CO2e / week",
      difficulty: "Easy"
    },
    {
      id: "tip_food_2",
      category: "food",
      group: "Reducing Food Waste",
      title: "Freeze leftovers in labeled portions",
      body: "Portioning cooked rice, curries, or bread into freezer containers extends shelf life by weeks and prevents last-minute takeout.",
      impact: "Save ~2.4 kg CO2e / week",
      difficulty: "Easy"
    },
    {
      id: "tip_food_3",
      category: "food",
      group: "Low-Carbon Diet",
      title: "Try two plant-forward dinners a week",
      body: "Swapping red meat for lentils, beans, tofu, or seasonal veggies can slash a single dinner's carbon footprint by over 85%.",
      impact: "Save ~11.5 kg CO2e / week",
      difficulty: "Medium"
    },
    {
      id: "tip_waste_1",
      category: "waste",
      group: "Reusable Products",
      title: "Carry a reusable bottle & coffee cup",
      body: "One stainless-steel bottle replaces hundreds of single-use plastic bottles every year, lowering plastic waste and manufacturing emissions.",
      impact: "Save ~1.1 kg CO2e / week",
      difficulty: "Easy"
    },
    {
      id: "tip_waste_2",
      category: "waste",
      group: "Reusable Products",
      title: "Bring cloth totes for grocery runs",
      body: "Keeping foldable cloth bags in your backpack or car trunk avoids single-use carrier bags and cuts household plastic volume.",
      impact: "Save ~0.7 kg CO2e / week",
      difficulty: "Easy"
    },
    {
      id: "tip_waste_3",
      category: "waste",
      group: "Smart Waste",
      title: "Compost kitchen scraps instead of binning",
      body: "Composting organic waste turns fruit peels and coffee grounds into rich soil while cutting landfill methane emissions by over 90%.",
      impact: "Save ~2.6 kg CO2e / week",
      difficulty: "Medium"
    },
    {
      id: "tip_waste_4",
      category: "waste",
      group: "Smart Waste",
      title: "Rinse & flatten cardboard before recycling",
      body: "Clean, dry paper and flattened boxes recycle reliably without contaminating batches — keeping fiber out of general landfill.",
      impact: "Save ~1.2 kg CO2e / week",
      difficulty: "Easy"
    }
  ];

  const DAILY_PLEDGES = [
    {
      id: "reusable_bottle",
      title: "Used a reusable water bottle or mug",
      desc: "Avoided single-use plastic cups & bottles today",
      savingKg: 0.25
    },
    {
      id: "unplug_standby",
      title: "Switched off unused lights & power strips",
      desc: "Cut idle standby electricity at home",
      savingKg: 0.45
    },
    {
      id: "zero_food_waste",
      title: "Ate leftovers / produced zero food waste",
      desc: "Prevented organic scraps from reaching landfill",
      savingKg: 0.50
    },
    {
      id: "green_commute",
      title: "Chose public transit, bike, carpool, or walk",
      desc: "Reduced solo fossil-fuel driving distance",
      savingKg: 1.60
    },
    {
      id: "plant_meal",
      title: "Enjoyed at least one plant-based meal",
      desc: "Lower-carbon lunch or dinner today",
      savingKg: 1.30
    },
    {
      id: "sorted_waste",
      title: "Properly sorted recycling or compost",
      desc: "Kept recyclable materials out of general waste",
      savingKg: 0.35
    }
  ];

  function getDailyTip(offset = 0) {
    const dayNumber = Math.floor(Date.now() / (1000 * 60 * 60 * 24));
    const idx = (dayNumber + offset) % TIPS.length;
    return TIPS[(idx + TIPS.length) % TIPS.length];
  }

  return { TIPS, DAILY_PLEDGES, getDailyTip };
})();
