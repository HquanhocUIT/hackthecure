# CanteenMap

[Try the app](https://canteenmap-toronto.vercel.app) · [Watch the demo](https://canteenmap-toronto.vercel.app/CanteenMap-Demo.mp4) · [English captions](media/CanteenMap-en.srt) · [Screenshots](media)

**HackTheCure · Nutrition & Food Security**

Imagine having seven dollars, twenty minutes for lunch and a peanut allergy. How would you choose a meal and what would you ask the person serving it?

![Meals near North Toronto Collegiate Institute](media/explore.png)

Health Canada reports more than 600,000 children with self-reported food allergies in Canada. In the 2024 Canadian Income Survey, 24% of Canadians lived in households experiencing some form of food insecurity. CanteenMap lets students consider ingredient uncertainty alongside the cost of a meal. [Health Canada](https://www.canada.ca/en/health-canada/services/seasonal-food-safety/safe-school-lunches.html) · [Statistics Canada](https://www150.statcan.gc.ca/n1/daily-quotidien/260429/dq260429a-eng.htm)

## Try it in a lunch break

1. Open My profile. Select Peanut, set a $7 limit and sort by protein per dollar.
2. Choose a restaurant on the map. Check the serving, ingredients, source and any warnings. Try replacing the illustrative price with a price from the counter.
3. Use the two-arrow buttons to compare two items. Nutrition per dollar uses grams in the published serving divided by price in CAD. The list sorts by alert level first. Missing nutrition is excluded from value rankings.
4. Open Scan. Try the ingredient label and the meal photo. Check how the sample separates milk from possible traces of peanuts and sesame.
5. Show an English or French Ask Card to the vendor. Community accepts price updates, menu suggestions and preparation concerns.

## What the evidence supports

- The pilot covers two Toronto schools and three nearby restaurant locations. The catalog has 19 menu items, including 17 with numeric nutrition. Menu availability and preparation vary. Distances are straight-line estimates using approximate pins.
- All starting prices are **illustrative CAD values**. The price hierarchy is a personal override, then three matching approved reports from distinct browser identifiers in 30 days, then a sample value. Browser identifiers cannot establish unique people. No local price survey or health outcome evaluation has been conducted.
- Ratings describe the clarity of nutrition information. Community reports require moderation. They can raise a concern but cannot clear an allergen alert. A missing match, recipe tag or AI prediction cannot establish that a food is safe. Read the complete current package, check substitutions and ask about shared equipment.
- Ingredient alerts use a finite English/French dictionary. The model estimates a dish category from 101 classes. A picture cannot establish ingredients, quantities or cross-contact. Processing markers are prompts for checking labels. No NOVA score is assigned from a photo.
- The Canadian daily value references used here are 28 g fibre, 2,300 mg sodium and 100 g sugars. Percentages for iron and calcium are from published menus. The 5% and 15% thresholds describe nutrient amounts per serving. [Health Canada daily values](https://www.canada.ca/en/health-canada/services/technical-documents-labelling-requirements/table-daily-values/nutrition-labelling.html) · [Using the nutrition table](https://www.canada.ca/en/health-canada/services/food-nutrition/nutrition-labelling/nutrition-facts-tables.html) · [CFIA](https://inspection.canada.ca/en/food-labels/labelling/consumers/food-allergies) · [Food Allergy Canada](https://foodallergycanada.ca/living-with-allergies/day-to-day-management/dining-out/) · [NOVA](https://pubmed.ncbi.nlm.nih.gov/30744710/)

### OCR evaluation

Chrome desktop, English and French OCR, 10 synthetic ingredient lists rendered in each of three conditions. A raw pass requires exactly matching both the direct and the precautionary sets. One fixture in each group has no allergen terms. The low-confidence cutoff was chosen after examining this set.

| Condition | Raw exact matches | Readings below 90 confidence |
| --- | ---: | ---: |
| Clear, 34 px Arial | 10/10 | 0 |
| Clear, 30 px Georgia, warning on two lines | 10/10 | 0 |
| 24 px, low contrast and 2.3 px blur | 1/10 | 10 |

On the blurred set the OCR sometimes read “milk” as “Mik” or lost a letter in “may contain.” The interface withholds interpretation below 90 confidence. Even a high score can miss a word. Real packaging needs further testing across languages, curved surfaces, glare and different phones. [Raw test output](docs/ocr-results.json)

To reproduce these checks with Chrome installed, start the Vite development server at `http://127.0.0.1:5173` and run `node FE/scripts/ocr.mjs` from the repo root. Add `--save` to replace the test results. The browser and system fonts can affect the output.

## Run locally

Use Node.js 24 and PostgreSQL. Start each service from the repository root in its own terminal.

```sh
npm ci --prefix BE
npm --prefix BE run check
npm --prefix BE test
npm --prefix BE start
```

Set `DATABASE_URL` and a strong private `ADMIN_KEY` in the backend environment first. PostgreSQL tables are created on first use. Open `/#admin` and supply the moderator key to review reports. A missing key disables moderator access.

```sh
npm ci --prefix FE
npm --prefix FE run assets
npm --prefix FE test
npm --prefix FE run dev
```

For local development set `VITE_API_URL=http://localhost:8080` in FE/.env.local. Set `FRONTEND_URL` on the API for another frontend origin. The default production API is [hosted on Render](https://canteenmap-api.onrender.com/health). Vercel uses the root vercel.json. The assets script downloads the pinned model and stages local OCR dependencies before build. A first meal scan downloads about 93 MB of model weights plus the inference runtime. Profiles, price overrides, bookmarks and image processing stay in the browser. Submitting a report shares the entered fields, with a hashed browser identifier used for counting. Map tiles are served by OpenStreetMap.

The pilot uses a [free Render Postgres database](https://render.com/docs/free) with a 30-day lifetime. Back up and migrate community data before expiration. The bundled menu and local scanner remain available if the API is waking or unavailable.

## Data and credits

- [North Toronto Collegiate Institute](https://schoolweb.tdsb.on.ca/northtoronto/Home/About-Us/Our-Staff) and [Northern Secondary School](https://schoolweb.tdsb.on.ca/northernss/About-Us). Public location references only.
- [Subway Canada nutrition and allergen guides](https://www.subway.com/en-ca/menunutrition/nutrition), [A&W Canada](https://web.aw.ca/i/pdf/AWallergen-en.pdf) and [McDonald's Canada](https://www.mcdonalds.com/ca/en-ca/product/cheeseburger.html). The catalog links each record to its source. Brand-level information accessed December 31, 2026. Subway standard portions refer to the October 2026 reference. Salads exclude dressing. Ingredient flags for Subway and McDonald's cover partial component information.
- [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), Leaflet, React, Vite, Tailwind CSS, Motion, Lucide, Plus Jakarta Sans, Express, Zod, Drizzle and PostgreSQL.
- Illustrative food photos from [Pexels](https://www.pexels.com/license/). File names in FE/public/food are the original Pexels photo IDs. [Photo links](docs/photos.md).
- [Food-101 Swin ONNX](https://huggingface.co/onnx-community/swin-finetuned-food101-ONNX) with Transformers.js and ONNX Runtime Web. [Tesseract.js](https://github.com/naptha/tesseract.js) with English and French language models.
- Developed with OpenAI Codex assistance. Demo recorded in Chromium via Playwright and narrated with [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) using a synthetic English voice. Video encoding with FFmpeg.
