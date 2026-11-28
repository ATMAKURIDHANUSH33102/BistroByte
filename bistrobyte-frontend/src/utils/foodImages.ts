import type { Category } from '../types/api'

/**
 * Food photography (Unsplash, hot-linked per their guidelines). The backend has no
 * image field, so dishes are matched to illustrative photos by keyword, falling back
 * to a photo for the item's category. Photos never influence price or availability.
 */
const UNSPLASH = 'https://images.unsplash.com/photo-'

export const PHOTOS = {
  biryani: '1563379091339-03b21ab4a4f8',
  biryaniBowl: '1631515243349-e0cb75fb8d3a',
  paneerCurry: '1631452180519-c014fe946bc7',
  curries: '1585937421612-70a008356fbe',
  creamyCurry: '1606471191009-63994c53433b',
  naanCurry: '1565557623262-b51c2513a641',
  samosa: '1601050690597-df0568f70950',
  tandoori: '1626074353765-517a681e40be',
  kebabs: '1599487488170-d11ec9c172f0',
  momos: '1534422298391-e4f8c172dddb',
  idli: '1630383249896-424e482df921',
  pavBhaji: '1606491956689-2ea866880c84',
  burger: '1551782450-a2132b4ba21d',
  pasta: '1621996346565-e3dbc646d9a9',
  salad: '1505253716362-afaea1d3d1af',
  sushi: '1615361200141-f45040f367be',
  friedChicken: '1626082927389-6cd097cdc6ec',
  sundae: '1563805042-7684c019e1cb',
  tiramisu: '1571877227200-a0d98ea607e9',
  donuts: '1551024601-bec78aea704b',
  parfait: '1488477181946-6428a0291777',
  pancakes: '1567620905732-2d1ec7ab7445',
  coolers: '1497534446932-c925b458314e',
  icedTea: '1556679343-c7306c1976bc',
  cocktails: '1544145945-f90425340c7e',
  tableSpread: '1600891964599-f61ba0e24092',
  overheadSpread: '1476224203421-9ac39bcb3327',
  thaliSpices: '1626777552726-4a6b54c97e46',
  fineDining: '1414235077428-338989a2e8c0',
  diningRoom: '1517248135467-4c7edcad34c4',
  guestDining: '1592861956120-e524fc739696',
  chefPlating: '1577219491135-ce391730fb2c',
  chefFlame: '1600565193348-f74bd3c7ccdf',
  wok: '1528712306091-ed0763094c98',
} as const

export type PhotoKey = keyof typeof PHOTOS

export function photoUrl(key: PhotoKey, width = 800, height?: number): string {
  const size = height ? `&h=${height}&fit=crop` : ''
  return `${UNSPLASH}${PHOTOS[key]}?auto=format&q=70&w=${width}${size}`
}

const KEYWORD_PHOTOS: Array<[RegExp, PhotoKey]> = [
  [/biryani|pulao|fried rice/i, 'biryani'],
  [/paneer|butter masala|tikka masala|korma|makhani/i, 'paneerCurry'],
  [/naan|\broti\b|kulcha|paratha|bread/i, 'naanCurry'],
  [/curry|\bdal\b|masala|sabzi/i, 'curries'],
  [/samosa|pakora|bhaji|chaat/i, 'samosa'],
  [/tandoor|tikka|wings/i, 'tandoori'],
  [/kebab|kabab|skewer|seekh/i, 'kebabs'],
  [/momo|dumpling|dim sum/i, 'momos'],
  [/idli|dosa|vada|uttapam/i, 'idli'],
  [/\bpav\b|\bbuns?\b/i, 'pavBhaji'],
  [/burger|sandwich|wrap/i, 'burger'],
  [/pasta|penne|spaghetti|noodle/i, 'pasta'],
  [/salad/i, 'salad'],
  [/sushi|maki/i, 'sushi'],
  [/fried chicken|chicken 65|popcorn/i, 'friedChicken'],
  [/sundae|brownie|chocolate|ice cream/i, 'sundae'],
  [/tiramisu|cake|cheesecake|pastry/i, 'tiramisu'],
  [/donut|doughnut/i, 'donuts'],
  [/kheer|pudding|parfait|yogurt|shrikhand/i, 'parfait'],
  [/pancake|waffle/i, 'pancakes'],
  [/\b(iced tea|tea|chai|coffee)\b/i, 'icedTea'],
  [/mocktail|cocktail|mojito/i, 'cocktails'],
  [/lassi|juice|cooler|lemonade|shake|smoothie|soda/i, 'coolers'],
]

const CATEGORY_PHOTOS: Record<Category, PhotoKey> = {
  STARTER: 'samosa',
  MAIN_COURSE: 'curries',
  BEVERAGE: 'coolers',
  DESSERT: 'sundae',
  SIDE: 'naanCurry',
}

export function photoKeyForDish(name: string, category: Category): PhotoKey {
  const match = KEYWORD_PHOTOS.find(([pattern]) => pattern.test(name))
  return match ? match[1] : CATEGORY_PHOTOS[category]
}

export function dishImageUrl(name: string, category: Category, width = 640, height = 480): string {
  return photoUrl(photoKeyForDish(name, category), width, height)
}
