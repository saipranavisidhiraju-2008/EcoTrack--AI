/* ==========================================================================
   EcoTrack AI — Documented Carbon Emission Factors
   Units: kg CO2e per specified unit (documented per category)
   Sources: UK DESNZ/DEFRA Conversion Factors (2024), US EPA GHG Hub (2024),
            IPCC AR6, Poore & Nemecek (Science 2018) / Our World in Data.
   Note: Factors are rounded representative averages for educational &
         personal carbon tracking estimates.
   ========================================================================== */

window.EcoFactors = (function () {
  const CATEGORIES = {
    transport: {
      id: "transport",
      label: "Transportation",
      shortLabel: "Transport",
      color: "#0284c7",
      softColor: "#e0f2fe",
      description: "Commuting, road trips, public transit, and flights"
    },
    food: {
      id: "food",
      label: "Food & Food Waste",
      shortLabel: "Food",
      color: "#d97706",
      softColor: "#fef3c7",
      description: "Daily meals, beverages, and uneaten food waste"
    },
    electricity: {
      id: "electricity",
      label: "Electricity",
      shortLabel: "Electricity",
      color: "#7c3aed",
      softColor: "#ede9fe",
      description: "Home and workspace electricity usage in kWh"
    },
    waste: {
      id: "waste",
      label: "Waste",
      shortLabel: "Waste",
      color: "#0d9488",
      softColor: "#ccfbf1",
      description: "Plastic, paper, organic, metal, glass, and other waste"
    }
  };

  // kg CO2e per passenger-km (unless vehicle occupancy is applied)
  const TRANSPORT = {
    petrol_car: {
      id: "petrol_car",
      label: "Car (Petrol)",
      factor: 0.171,
      unit: "km",
      supportsCarpool: true,
      source: "UK DESNZ / DEFRA 2024 (avg. petrol passenger car)",
      altTip: "Switch short trips to bus, rail, cycling, or carpool."
    },
    diesel_car: {
      id: "diesel_car",
      label: "Car (Diesel)",
      factor: 0.168,
      unit: "km",
      supportsCarpool: true,
      source: "UK DESNZ / DEFRA 2024 (avg. diesel passenger car)",
      altTip: "Combine errands and share rides to cut per-person emissions."
    },
    hybrid_car: {
      id: "hybrid_car",
      label: "Car (Hybrid)",
      factor: 0.120,
      unit: "km",
      supportsCarpool: true,
      source: "UK DESNZ / DEFRA 2024 (avg. petrol hybrid car)",
      altTip: "Use electric-only mode in city traffic whenever possible."
    },
    electric_car: {
      id: "electric_car",
      label: "Car (Electric EV)",
      factor: 0.053,
      unit: "km",
      supportsCarpool: true,
      source: "UK DESNZ / DEFRA 2024 (grid-charged BEV avg.)",
      altTip: "Charge during off-peak or solar-heavy hours to lower impact further."
    },
    motorcycle: {
      id: "motorcycle",
      label: "Motorcycle / Scooter",
      factor: 0.113,
      unit: "km",
      supportsCarpool: true,
      source: "UK DESNZ / DEFRA 2024 (avg. motorbike)",
      altTip: "Electric scooters or transit cut urban commute emissions dramatically."
    },
    bus: {
      id: "bus",
      label: "Bus (Public Transit)",
      factor: 0.089,
      unit: "km",
      supportsCarpool: false,
      source: "UK DESNZ / DEFRA 2024 (local bus per passenger-km)",
      altTip: "Great choice! Taking the bus cuts emissions ~48% vs driving solo."
    },
    train: {
      id: "train",
      label: "Train / Metro / Rail",
      factor: 0.035,
      unit: "km",
      supportsCarpool: false,
      source: "UK DESNZ / DEFRA 2024 (national rail per passenger-km)",
      altTip: "Rail is one of the cleanest motorized ways to travel."
    },
    flight_short: {
      id: "flight_short",
      label: "Flight (Short-haul)",
      factor: 0.255,
      unit: "km",
      supportsCarpool: false,
      source: "UK DESNZ / DEFRA 2024 (short-haul incl. radiative forcing)",
      altTip: "Consider rail for trips under 600 km to cut up to 85% of CO2e."
    },
    bicycle: {
      id: "bicycle",
      label: "Bicycle / Walking",
      factor: 0.0,
      unit: "km",
      supportsCarpool: false,
      source: "Zero direct operational emissions",
      altTip: "Zero-carbon champion! Keep it up for health and the planet."
    }
  };

  // kg CO2e per standard serving (servingWeightKg documented alongside)
  const FOOD = {
    beef: {
      id: "beef",
      label: "Beef / Lamb",
      factor: 6.80,
      servingWeightKg: 0.15,
      unit: "serving (150g)",
      source: "Poore & Nemecek (2018) / OWID avg. red meat",
      altTip: "Swapping beef for chicken or legumes cuts meal emissions by 75–92%."
    },
    pork: {
      id: "pork",
      label: "Pork",
      factor: 1.72,
      servingWeightKg: 0.15,
      unit: "serving (150g)",
      source: "Poore & Nemecek (2018) / OWID",
      altTip: "Try plant-based protein bowls twice a week to lower food impact."
    },
    poultry: {
      id: "poultry",
      label: "Poultry (Chicken / Turkey)",
      factor: 1.15,
      servingWeightKg: 0.15,
      unit: "serving (150g)",
      source: "Poore & Nemecek (2018) / OWID",
      altTip: "Much lower than beef; pair with local seasonal veggies."
    },
    fish: {
      id: "fish",
      label: "Fish / Seafood",
      factor: 1.35,
      servingWeightKg: 0.15,
      unit: "serving (150g)",
      source: "Poore & Nemecek (2018) / OWID",
      altTip: "Choose sustainably caught local fish or low-impact mussels/sardines."
    },
    dairy: {
      id: "dairy",
      label: "Dairy & Cheese",
      factor: 1.48,
      servingWeightKg: 0.12,
      unit: "serving (120g)",
      source: "Poore & Nemecek (2018) (cheese/milk weighted avg.)",
      altTip: "Oat or soy milk uses ~70% less CO2e than cow's milk."
    },
    vegetarian: {
      id: "vegetarian",
      label: "Vegetarian (Eggs / Grains / Veg)",
      factor: 0.72,
      servingWeightKg: 0.30,
      unit: "meal (~300g)",
      source: "IPCC / OWID balanced vegetarian meal estimate",
      altTip: "Great low-carbon meal choice compared to meat-heavy plates."
    },
    vegan: {
      id: "vegan",
      label: "Plant-Based / Vegan",
      factor: 0.45,
      servingWeightKg: 0.35,
      unit: "meal (~350g)",
      source: "Poore & Nemecek (2018) legume/grain/veg meal",
      altTip: "Lowest-carbon meal category — ideal for daily climate impact."
    },
    snacks: {
      id: "snacks",
      label: "Processed / Packaged Snacks",
      factor: 0.58,
      servingWeightKg: 0.10,
      unit: "serving (100g)",
      source: "Composite food LCA avg. incl. packaging",
      altTip: "Whole fruits, nuts, and unpackaged snacks save both CO2e and plastic."
    },
    beverages: {
      id: "beverages",
      label: "Coffee / Bottled Beverages",
      factor: 0.38,
      servingWeightKg: 0.25,
      unit: "cup / bottle",
      source: "OWID coffee/milk/bottled drink composite",
      altTip: "Tap water in a reusable bottle beats bottled drinks by >99%."
    }
  };

  // Food waste emission factor: kg CO2e per kg of wasted food (supply chain + landfill methane)
  const FOOD_WASTE_FACTOR = {
    perKg: 2.50,
    source: "FAO Food Wastage Footprint & EPA WARM composite (2.5 kg CO2e / kg wasted food)"
  };

  // Electricity grid emission factors: kg CO2e per kWh
  const ELECTRICITY_GRIDS = {
    global_avg: {
      id: "global_avg",
      label: "Global / National Avg. Grid",
      factor: 0.436,
      unit: "kWh",
      source: "IEA Global Electricity Carbon Intensity (2023–2024)"
    },
    coal_heavy: {
      id: "coal_heavy",
      label: "Coal-Heavy Grid",
      factor: 0.820,
      unit: "kWh",
      source: "IPCC AR6 coal-dominant grid avg."
    },
    gas_heavy: {
      id: "gas_heavy",
      label: "Natural Gas Mix",
      factor: 0.490,
      unit: "kWh",
      source: "US EPA eGRID / IPCC gas-heavy mix"
    },
    low_carbon: {
      id: "low_carbon",
      label: "Mixed Green Tariff (Hydro/Wind/Solar)",
      factor: 0.180,
      unit: "kWh",
      source: "Representative certified green utility mix"
    },
    renewable: {
      id: "renewable",
      label: "100% Solar / Renewable",
      factor: 0.041,
      unit: "kWh",
      source: "IPCC AR6 lifecycle solar PV emissions"
    }
  };

  // Waste emission factors: kg CO2e per kg of waste by material and disposal method
  // (Conservative lifecycle emission factors kept >= 0 for intuitive personal reporting)
  const WASTE_TYPES = {
    plastic: {
      id: "plastic",
      label: "Plastic Waste",
      factors: { landfill: 0.58, recycled: 0.18, incinerated: 2.40, composted: 0.58 },
      source: "US EPA WARM / DEFRA 2024 plastic disposal estimates",
      note: "Plastic cannot be composted; recycling avoids virgin resin emissions."
    },
    paper: {
      id: "paper",
      label: "Paper / Cardboard",
      factors: { landfill: 1.04, recycled: 0.21, incinerated: 0.45, composted: 0.30 },
      source: "UK DESNZ / DEFRA 2024 paper & board waste",
      note: "Landfilled paper releases methane; recycling lowers impact by ~80%."
    },
    organic: {
      id: "organic",
      label: "Organic / Garden & Food Waste",
      factors: { landfill: 1.90, recycled: 0.25, incinerated: 0.35, composted: 0.16 },
      source: "IPCC / DEFRA 2024 organic landfill methane vs composting",
      note: "Composting prevents anaerobic methane release from landfills."
    },
    glass: {
      id: "glass",
      label: "Glass",
      factors: { landfill: 0.20, recycled: 0.09, incinerated: 0.22, composted: 0.20 },
      source: "UK DESNZ / DEFRA 2024 glass waste",
      note: "Glass is infinitely recyclable — rinse and sort whenever possible."
    },
    metal: {
      id: "metal",
      label: "Metal / Cans / Foil",
      factors: { landfill: 0.31, recycled: 0.08, incinerated: 0.25, composted: 0.31 },
      source: "UK DESNZ / DEFRA 2024 mixed cans & scrap metal",
      note: "Recycling aluminum uses ~95% less energy than producing new metal."
    },
    ewaste: {
      id: "ewaste",
      label: "E-Waste (Electronics)",
      factors: { landfill: 3.10, recycled: 0.45, incinerated: 2.80, composted: 3.10 },
      source: "UNEP / LCA composite estimate for small electronics",
      note: "Always drop off electronics at certified e-waste recyclers."
    },
    other: {
      id: "other",
      label: "Other / General Landfill",
      factors: { landfill: 0.92, recycled: 0.26, incinerated: 0.85, composted: 0.50 },
      source: "UK DESNZ / DEFRA 2024 municipal solid waste avg.",
      note: "Sorting recyclables and organics sharply reduces general waste."
    }
  };

  const DISPOSAL_METHODS = {
    landfill: { id: "landfill", label: "Landfill (General Bin)" },
    recycled: { id: "recycled", label: "Recycled" },
    composted: { id: "composted", label: "Composted" },
    incinerated: { id: "incinerated", label: "Incinerated" }
  };

  // Global benchmarks for comparisons & Eco Score
  const BENCHMARKS = {
    globalDailyAvgKg: 13.0,     // ~4.7 t CO2e / person / year
    parisTargetDailyKg: 5.5,    // ~2.0 t CO2e / person / year (1.5°C aligned target)
    treeAbsorbsKgPerYear: 21.7, // Mature tree avg kg CO2/year (EPA/Arbor Day estimate)
    smartphoneChargeKg: 0.0082, // ~0.0082 kg CO2e per full smartphone charge
    petrolCarPerKmKg: 0.171     // Used to translate emissions into "km driven"
  };

  return {
    CATEGORIES,
    TRANSPORT,
    FOOD,
    FOOD_WASTE_FACTOR,
    ELECTRICITY_GRIDS,
    WASTE_TYPES,
    DISPOSAL_METHODS,
    BENCHMARKS
  };
})();
