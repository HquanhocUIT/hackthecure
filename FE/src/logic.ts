import type { Meal, Report } from '../../catalog.ts'
export const allergens: Record<string, string> = {
  Peanut: 'arachides',
  Milk: 'lait',
  Egg: 'œufs',
  Sesame: 'sésame',
  Soy: 'soja',
  Wheat: 'blé et triticale',
  Mustard: 'moutarde',
  'Tree nuts': 'noix',
  Fish: 'poisson',
  Shellfish: 'crustacés et mollusques',
  Sulphites: 'sulfites',
}
export const diets = [
  'Vegetarian',
  'Vegan',
  'Halal',
  'Pork-free',
  'Beef-free',
  'Dairy-free',
  'Gluten-free',
]
export const orders = [
  'Featured',
  'Lowest price',
  'Protein / $',
  'Fibre / $',
  'Closest',
]
export const initial = {
  allergies: [] as string[],
  diet: [] as string[],
  budget: '',
  sort: 'Featured',
  hide: false,
}
export type Profile = typeof initial
export const currency = (price: number) =>
  price ? '$' + price.toFixed(2) : 'Price unknown'
export function distance(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
) {
  return Math.round(
    Math.hypot((a.lat - b.lat) * 111195, (a.lng - b.lng) * 80360),
  )
}
const terms: Record<string, string> = {
  Peanut: 'peanuts?|groundnuts?|arachides?|cacahuetes?',
  Milk: 'milk|whey|casein(?:ate)?s?|cream|yogurt|butter|cheese|lait|fromage|lactoserum|beurre|creme|caseine',
  Egg: 'eggs?|album[ei]n|mayonnaise|oeufs?|œufs?',
  Sesame: 'sesame|tahini|tahin',
  Soy: 'soy(?:a|beans?)?|soja|tofu|edamame',
  Wheat: 'wheat|triticale|ble|spelt|semolina|semoule|epeautre',
  Mustard: 'mustard|moutarde',
  'Tree nuts':
    'tree nuts?|almonds?|cashews?|walnuts?|pistachios?|pecans?|hazelnuts?|macadamias?|pine nuts?|brazil nuts?|noix|noisettes?|amandes?|pistaches?|cajou|pacanes?',
  Fish: 'fish|cod|tuna|salmon|anchov(?:y|ies)|poissons?|thon|saumon|anchois',
  Shellfish:
    'crustac(?:eans?|es?)|shellfish|mollus(?:ks?|ques?|cs?)|shrimp|prawns?|crabs?|lobsters?|oysters?|clams?|crevettes?|crabes?|homard|huitres?|moules?',
  Sulphites: 'sul(?:ph|f)ites?|metabisul(?:ph|f)ite|sul(?:ph|f)ur dioxide',
}
export const normalize = (v: string) =>
  v
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
const warning =
  /may\s+contain|may\s+include|traces?\s+(?:of|de)|shared\s+(?:equipment|facility|fryer)|processed\s+in|peut\s+contenir|fabrique\s+dans/
export function readLabel(text: string) {
  const found = new Set<string>(),
    possible = new Set<string>()
  let precaution = false
  const lines = text
    .split(/\n|(?=\bmay\s+contain|\bpeut\s+contenir|\btraces?\s+(?:of|de))/i)
    .map((line) => {
      const clean = normalize(line)
      if (warning.test(clean)) precaution = true
      else if (/^(ingredients|contains|contient)\b/.test(clean.trim()))
        precaution = false
      const matches = Object.keys(terms).filter((k) =>
        new RegExp('\\b(?:' + terms[k] + ')\\b').test(
          clean.replaceAll('œ', 'oe'),
        ),
      )
      for (const name of matches) (precaution ? possible : found).add(name)
      return { line, precaution, matches }
    })
  return { lines, found: [...found], possible: [...possible] }
}
export function status(meal: Meal, selected: string[], reports: Report[]) {
  const direct = meal.contains.filter((a) => selected.includes(a))
  if (direct.length)
    return { kind: 'danger', text: 'Contains ' + direct.join(', ') }
  const possible = meal.may.filter((a) => selected.includes(a))
  if (possible.length)
    return { kind: 'caution', text: 'May contain ' + possible.join(', ') }
  if (
    reports.some(
      (r) =>
        r.meal === meal.id &&
        [
          'Shared fryer',
          'Shared utensils',
          'Ingredients changed',
          'Missing allergen information',
        ].includes(r.kind),
    )
  )
    return { kind: 'caution', text: 'Check community report' }
  if (meal.partial) return { kind: 'caution', text: 'Incomplete allergen data' }
  return { kind: 'neutral', text: 'No declared match · ask staff' }
}
export function matchesDiet(m: Meal, diet: string[]) {
  return diet.every(
    (t) =>
      m.tags.includes(t) ||
      (['Beef-free', 'Pork-free'].includes(t) && m.tags.includes('Vegetarian')),
  )
}
export const nutrientFields = [
  ['calories', 'Energy', 'kcal', 0],
  ['protein', 'Protein', 'g', 0],
  ['carbs', 'Carbohydrate', 'g', 0],
  ['fibre', 'Fibre', 'g', 28],
  ['sodium', 'Sodium', 'mg', 2300],
  ['sugars', 'Sugars', 'g', 100],
  ['iron', 'Iron', '% DV', 0],
  ['calcium', 'Calcium', '% DV', 0],
] as const
export function value(m: Meal, sort: string) {
  const amount = sort === 'Fibre / $' ? m.nutrients.fibre : m.nutrients.protein
  return m.price > 0 && amount !== undefined ? amount / m.price : null
}
export function toggle(list: string[], id: string) {
  return list.includes(id) ? list.filter((v) => v !== id) : [...list, id]
}
