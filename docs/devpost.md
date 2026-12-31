# CanteenMap

**Track** · Nutrition & Food Security

**Elevator pitch**

Seven dollars, twenty minutes and a peanut allergy. CanteenMap helps students compare nearby lunches, scan ingredient labels and ask the right questions before ordering.

## Inspiration

Imagine standing in the lunch line with a friend. The two of you have the same budget. One of you wants more protein. The other needs to ask whether the fryer is shared. The menu board lists prices, the restaurant publishes a separate nutrition guide, and neither tells you what happened in the kitchen today.

That gap shaped CanteenMap. The question we wanted to answer was simple. What can a student work out before reaching the counter, and what still needs a conversation?

## What it does

Choose one of two Toronto schools, set a budget in Canadian dollars and select any dietary preferences or allergens. Compare two lunches by serving size, protein and fibre per dollar. The pilot covers 19 items at three nearby restaurants. Prices are examples you can replace with the price at the counter.

For a packaged snack, scan the ingredient list to highlight declared ingredients and possible traces. For an unlabelled meal, a photo can suggest a dish name. Confirm or correct it to see questions about ingredients and preparation. The Ask Card can show a vendor your questions in English or French.

Students can flag changes for review. Three matching approved reports from distinct browser identifiers within 30 days can corroborate a price. Community reports cannot certify allergy safety.

## How it works

React and Leaflet keep meal cards and map pins in sync. Tesseract.js reads English and French labels. A quantized Swin model trained on Food-101 runs with Transformers.js in the browser. Photos and profiles stay on the device. An Express API and PostgreSQL store submitted reports and ratings. The frontend runs on Vercel and the API on Render.

## Challenges and lessons

A blurred label turned “Milk” into “Mik” in testing. Missing one letter can change which warning appears. On 20 clear synthetic labels the scanner matched every expected allergen and warning category. On 10 blurred labels it matched only one exactly. All ten fell below the confidence threshold we chose on this set. The app now asks for a clearer picture when confidence is low. Real packages still need testing, and users should always read the label and check with staff.

## What's next

Test with students and cafeteria staff, collect dated local prices and evaluate the scanner on curved packages under glare. Measure whether students can find an affordable option and identify which questions remain unanswered.

## Links and credits

- [Try CanteenMap](https://canteenmap-toronto.vercel.app)
- [Source code, data sources, photo credits and AI tools](https://github.com/HquanhocUIT/hackthecure)
- [OCR test results](https://github.com/HquanhocUIT/hackthecure/blob/main/docs/ocr-results.json)

## Gallery captions

| Image | Caption |
| --- | --- |
| explore.png | Explore lunch options near two Toronto schools and see which restaurants are within reach. |
| preferences.png | Set a $7 budget and a peanut alert. Compare the options that fit your preferences. |
| compare.png | Compare two servings side by side, including protein and fibre per Canadian dollar. |
| meal-scan.png | A private, on-device model suggests a dish name you can correct before asking about ingredients. |
| allerguard.png | See which allergens appear as ingredients and which appear in a precautionary warning. |
| ask-card.png | Show your allergy questions at the counter in English or French. |
