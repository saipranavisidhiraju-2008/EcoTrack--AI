# EcoTrack AI — Personal Carbon Footprint Tracker

> **Track Your Carbon. Protect Our Planet.**

EcoTrack AI is a complete, responsive, client-side web application for tracking everyday greenhouse gas emissions across **Transportation**, **Food & Food Waste**, **Electricity**, and **Waste**. Built with pure **HTML, CSS, and JavaScript** with zero build steps and zero external chart CDN dependencies.

---

## Project Structure

```text
ecotrack-ai/
├── index.html              # App shell, navigation sidebar, mobile bottom nav & modals
├── css/
│   ├── variables.css       # Nature-inspired green/white palette, typography & tokens
│   ├── base.css            # Reset, layout shell, responsive breakpoints & print styles
│   └── components.css      # Cards, KPIs, forms, charts, AI panel, tables, modals & toasts
├── js/
│   ├── factors.js          # Documented emission factors (DEFRA 2024, EPA, IEA, IPCC, OWID)
│   ├── calculator.js       # Calculation engine, largest-remainder percentages & aggregations
│   ├── storage.js          # localStorage persistence, 30-day sample data generator & CSV/JSON export
│   ├── tips.js             # Curated eco-friendly tips & daily pledge checklist
│   ├── ui.js               # SVG icons, nature illustrations, toast notifications & modal helpers
│   ├── charts.js           # Interactive responsive SVG charts (donut, area/line, stacked & bar)
│   ├── ai-engine.js        # AI Carbon Analysis: Eco Score, hotspots, personalized plan & simulator
│   └── app.js              # View routing, trackers, live previews, validation, reports & CRUD
└── README.md               # Project documentation & local run instructions
```

---

## Key Features

- **Dashboard**: Total emissions, today's footprint vs daily goal, 7-day trend delta, daily average, interactive 7/30-day emission trend chart, category share donut chart (always summing to 100.0%), category progress bars, daily rotating eco tip, and recent activity snapshot.
- **Transportation Tracker**: Car (Petrol, Diesel, Hybrid, EV), Motorcycle, Bus, Train/Metro, Short-haul Flight, and Bicycle/Walk with distance (km), carpool passenger split, round-trip toggle, live preview, and input validation.
- **Food & Food Waste Tracker**: Meals by category (Beef/Lamb, Pork, Poultry, Fish, Dairy, Vegetarian, Vegan, Snacks, Beverages), serving count, meal time, and food waste in grams.
- **Electricity Tracker**: Electricity consumption in kWh with selectable grid intensity (Global Avg, Coal-Heavy, Natural Gas, Mixed Green Tariff, 100% Renewable) plus quick presets.
- **Waste Tracker**: Plastic, Paper/Cardboard, Organic, Glass, Metal, E-Waste, and General Landfill with disposal method comparison (Landfill, Recycled, Composted, Incinerated).
- **AI Carbon Analysis**: Computes an Eco Score (0–100), highlights the highest-emitting category and top 5 hotspot entries, generates prioritized personalized reduction recommendations, and includes an interactive **What-If Reduction Simulator**.
- **Reports & Analytics**: Daily, Weekly, and Monthly summaries with stacked category bar charts, donut chart, category comparison table, average emissions by day of week, **CSV/JSON export**, and print-ready styling.
- **Activity History**: Search, filter by category/date range, sort, edit any record with automatic emission recalculation, delete individual entries, clear all, or restore 30-day realistic sample data.
- **Eco Recommendations**: Filterable tips across Public Transportation, Saving Electricity, Reducing Food Waste, Reusable Products, Low-Carbon Diet, and Smart Waste with bookmarking and an interactive daily **Eco Pledge Checklist**.
- **Documented Emission Factors Guide**: Accessible in-app via the **Factors** button in the top bar or sidebar.

---

## Documented Emission Factors Summary

All emissions are calculated and displayed in **kg CO2e**:

- **Transportation** (`kg CO2e / passenger-km`): Petrol Car `0.171`, Diesel Car `0.168`, Hybrid `0.120`, EV `0.053`, Motorcycle `0.113`, Bus `0.089`, Train/Metro `0.035`, Short-haul Flight `0.255`, Bicycle/Walk `0.000`.
- **Food** (`kg CO2e / serving`): Beef/Lamb `6.80`, Pork `1.72`, Poultry `1.15`, Fish `1.35`, Dairy `1.48`, Vegetarian `0.72`, Vegan `0.45`, Processed Snacks `0.58`, Beverages `0.38`.
- **Food Waste**: `2.50 kg CO2e / kg` of uneaten food.
- **Electricity** (`kg CO2e / kWh`): Global Avg `0.436`, Coal-Heavy `0.820`, Natural Gas `0.490`, Mixed Green `0.180`, 100% Solar/Renewable `0.041`.
- **Waste** (`kg CO2e / kg`): Differentiated by material and disposal method (`landfill`, `recycled`, `composted`, `incinerated`).

Sources: UK DESNZ/DEFRA Conversion Factors (2024), US EPA GHG Hub / WARM, IEA, IPCC AR6, and Poore & Nemecek (2018) / Our World in Data.

---

## How to Run Locally

### Option 1: Open directly in your browser
Double-click `index.html` inside the `ecotrack-ai` folder (or drag it into Chrome, Edge, Firefox, or Safari). All features, charts, and `localStorage` persistence work out of the box.

### Option 2: Run with a local web server (recommended)

**Using Python (built-in):**
```bash
cd ecotrack-ai
python -m http.server 8000
```
Then open `http://localhost:8000` in your browser.

**Using VS Code Live Server:**
1. Open the `ecotrack-ai` folder in VS Code.
2. Right-click `index.html` → **Open with Live Server**.

**Using Node.js (`npx serve`):**
```bash
cd ecotrack-ai
npx serve .
```
Then visit the local URL shown in your terminal.
