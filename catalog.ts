import menu from './menu.json' with { type: 'json' }
export const schools = [
  {
    id: 'nt',
    name: 'North Toronto Collegiate Institute',
    lat: 43.70855,
    lng: -79.396455,
    address: '17 Broadway Ave',
    url: 'https://schoolweb.tdsb.on.ca/northtoronto/Home/About-Us/Our-Staff',
  },
  {
    id: 'ns',
    name: 'Northern Secondary School',
    lat: 43.710478,
    lng: -79.390301,
    address: '851 Mount Pleasant Rd',
    url: 'https://schoolweb.tdsb.on.ca/northernss/About-Us',
  },
]
export const venues = [
  {
    id: 'sub',
    name: 'Subway',
    lat: 43.707359,
    lng: -79.399024,
    address: '2300 Yonge St',
    url: 'https://restaurants.subway.com/canada/on/toronto/2300-yonge-st',
  },
  {
    id: 'aw',
    name: 'A&W',
    lat: 43.70686,
    lng: -79.397175,
    address: '35 Eglinton Ave E',
    url: 'https://web.aw.ca/en/locations/4831/toronto/35-eglinton-ave-east-toronto',
  },
  {
    id: 'mc',
    name: 'McDonald’s',
    lat: 43.70643,
    lng: -79.39785,
    address: '20 Eglinton Ave E',
    url: 'https://www.mcdonalds.com/ca/en-ca/location/25002.html',
  },
]
export const sites = [...venues, ...schools]
export const place = (id: string) => sites.find((v) => v.id === id)!
export const issues = [
  'Price update',
  'Shared fryer',
  'Shared utensils',
  'Ingredients changed',
  'Missing allergen information',
  'New dish',
] as const
export type Report = {
  id: number
  meal: string
  venue: string
  kind: string
  note: string
  price: number | null
  created: string
  status: string
  count?: number
}
export type Rating = { meal: string; stars: number; votes: number }
export type Meal = {
  id: string
  venue: string
  name: string
  image: string
  price: number
  nutrients: Partial<
    Record<
      | 'grams'
      | 'calories'
      | 'sodium'
      | 'carbs'
      | 'fibre'
      | 'sugars'
      | 'protein'
      | 'iron'
      | 'calcium',
      number
    >
  >
  tags: string[]
  source: string
  contains: string[]
  may: string[]
  partial: boolean
  priceSource?: string
}
export const meals: Meal[] = menu
export const dateChecked = '31 Dec 2026'
export const extraSources: Record<string, string> = {
  sub: 'https://www.subway.com/en-ca/menunutrition/nutrition',
  aw: 'https://web.aw.ca/i/pdf/AWallergen-en.pdf',
  mc: 'https://www.mcdonalds.com/ca/en-ca/about-our-food/nutrition-calculator-bk.html',
}
