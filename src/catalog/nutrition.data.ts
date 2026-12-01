/**
 * Nutrition per 100 g of the raw edible fruit, from food-composition databases.
 * Generated from USDA FoodData Central (SR Legacy, Foundation Foods) and the Australian Food Composition Database.
 * Fruits without a good raw entry are left out on purpose.
 */
export interface Nutrition {
  kcal?: number;
  carbs?: number;
  sugars?: number;
  fiber?: number;
  protein?: number;
  fat?: number;
  vitC?: number;
  potassium?: number;
  vitA?: number;
  folate?: number;
  source: 'USDA FoodData Central' | 'Australian Food Composition Database';
  /** FDC id or AFCD public food key. */
  sourceId: string;
  /** The database's own name for the entry, e.g. "Apples, raw, with skin". */
  sourceName: string;
}

export const NUTRITION: Readonly<Record<string, Nutrition>> = {
  acerola: { kcal: 32, carbs: 7.7, fiber: 1.1, protein: 0.4, fat: 0.3, vitC: 1677.6, potassium: 146, vitA: 38, folate: 14, source: 'USDA FoodData Central', sourceId: '171686', sourceName: 'Acerola, (west indian cherry), raw' },
  apple: { kcal: 52, carbs: 13.8, sugars: 10.4, fiber: 2.4, protein: 0.3, fat: 0.2, vitC: 4.6, potassium: 107, vitA: 3, folate: 3, source: 'USDA FoodData Central', sourceId: '171688', sourceName: "Apples, raw, with skin (Includes foods for USDA's Food Distribution Program)" },
  apricot: { kcal: 48, carbs: 11.1, sugars: 9.2, fiber: 2, protein: 1.4, fat: 0.4, vitC: 10, potassium: 259, vitA: 96, folate: 9, source: 'USDA FoodData Central', sourceId: '171697', sourceName: 'Apricots, raw' },
  'asian-pear': { kcal: 42, carbs: 10.7, sugars: 7.1, fiber: 3.6, protein: 0.5, fat: 0.2, vitC: 3.8, potassium: 121, vitA: 0, folate: 8, source: 'USDA FoodData Central', sourceId: '168177', sourceName: 'Pears, asian, raw' },
  avocado: { kcal: 160, carbs: 8.5, sugars: 0.7, fiber: 6.7, protein: 2, fat: 14.7, vitC: 10, potassium: 485, vitA: 7, folate: 81, source: 'USDA FoodData Central', sourceId: '171705', sourceName: 'Avocados, raw, all commercial varieties' },
  banana: { kcal: 88, carbs: 23, sugars: 15.8, fiber: 1.7, protein: 0.7, fat: 0.3, vitC: 12.3, potassium: 326, vitA: 1, folate: 14, source: 'USDA FoodData Central', sourceId: '1105314', sourceName: 'Bananas, ripe and slightly ripe, raw' },
  'bell-pepper': { kcal: 26, carbs: 6, sugars: 4.2, protein: 1, fat: 0.3, vitC: 127.7, potassium: 211, vitA: 157, folate: 46, source: 'USDA FoodData Central', sourceId: '170108', sourceName: 'Peppers, sweet, red, raw' },
  blackberry: { kcal: 43, carbs: 9.6, sugars: 4.9, fiber: 5.3, protein: 1.4, fat: 0.5, vitC: 21, potassium: 162, vitA: 11, folate: 25, source: 'USDA FoodData Central', sourceId: '173946', sourceName: 'Blackberries, raw' },
  blackcurrant: { kcal: 63, carbs: 15.4, protein: 1.4, fat: 0.4, vitC: 181, potassium: 322, vitA: 12, source: 'USDA FoodData Central', sourceId: '173963', sourceName: 'Currants, european black, raw' },
  blueberry: { kcal: 57, carbs: 14.5, sugars: 10, fiber: 2.4, protein: 0.7, fat: 0.3, vitC: 9.7, potassium: 77, vitA: 3, folate: 6, source: 'USDA FoodData Central', sourceId: '171711', sourceName: 'Blueberries, raw' },
  breadfruit: { kcal: 103, carbs: 27.1, sugars: 11, fiber: 4.9, protein: 1.1, fat: 0.2, vitC: 29, potassium: 490, vitA: 0, folate: 14, source: 'USDA FoodData Central', sourceId: '171714', sourceName: 'Breadfruit, raw' },
  cantaloupe: { kcal: 34, carbs: 8.2, sugars: 7.9, fiber: 0.8, protein: 0.8, fat: 0.2, vitC: 10.9, potassium: 157, vitA: 232, folate: 14, source: 'USDA FoodData Central', sourceId: '746770', sourceName: 'Melons, cantaloupe, raw' },
  cherimoya: { kcal: 75, carbs: 17.7, sugars: 12.9, fiber: 3, protein: 1.6, fat: 0.7, vitC: 12.6, potassium: 287, vitA: 0, folate: 23, source: 'USDA FoodData Central', sourceId: '173953', sourceName: 'Cherimoya, raw' },
  cherry: { kcal: 63, carbs: 16, sugars: 12.8, fiber: 2.1, protein: 1.1, fat: 0.2, vitC: 7, potassium: 222, vitA: 3, folate: 4, source: 'USDA FoodData Central', sourceId: '171719', sourceName: 'Cherries, sweet, raw' },
  clementine: { kcal: 47, carbs: 12, sugars: 9.2, fiber: 1.7, protein: 0.9, fat: 0.2, vitC: 48.8, potassium: 177, folate: 24, source: 'USDA FoodData Central', sourceId: '168195', sourceName: 'Clementines, raw' },
  cloudberry: { kcal: 51, carbs: 8.6, protein: 2.4, fat: 0.8, vitC: 158, source: 'USDA FoodData Central', sourceId: '169802', sourceName: 'Cloudberries, raw (Alaska Native)' },
  coconut: { kcal: 354, carbs: 15.2, sugars: 6.2, fiber: 9, protein: 3.3, fat: 33.5, vitC: 3.3, potassium: 356, vitA: 0, folate: 26, source: 'USDA FoodData Central', sourceId: '170169', sourceName: 'Nuts, coconut meat, raw' },
  'concord-grape': { kcal: 67, carbs: 17.2, sugars: 16.3, protein: 0.6, fat: 0.4, vitC: 4, potassium: 191, vitA: 5, folate: 4, source: 'USDA FoodData Central', sourceId: '174682', sourceName: 'Grapes, american type (slip skin), raw' },
  cranberry: { kcal: 46, carbs: 12, sugars: 4.3, fiber: 3.6, protein: 0.5, fat: 0.1, vitC: 14, potassium: 80, vitA: 3, folate: 1, source: 'USDA FoodData Central', sourceId: '171722', sourceName: 'Cranberries, raw' },
  cucumber: { kcal: 15, carbs: 3.6, sugars: 1.7, fiber: 0.5, protein: 0.7, fat: 0.1, vitC: 2.8, potassium: 147, vitA: 5, folate: 7, source: 'USDA FoodData Central', sourceId: '168409', sourceName: 'Cucumber, with peel, raw' },
  date: { kcal: 277, carbs: 75, sugars: 66.5, fiber: 6.7, protein: 1.8, fat: 0.2, vitC: 0, potassium: 696, vitA: 7, folate: 15, source: 'USDA FoodData Central', sourceId: '168191', sourceName: 'Dates, medjool' },
  'davidson-plum': { sugars: 3.9, protein: 1, fat: 0.2, vitC: 30, potassium: 364, folate: 29, source: 'Australian Food Composition Database', sourceId: 'F006828', sourceName: 'Plum, davidson (native), flesh' },
  durian: { kcal: 147, carbs: 27.1, fiber: 3.8, protein: 1.5, fat: 5.3, vitC: 19.7, potassium: 436, vitA: 2, folate: 36, source: 'USDA FoodData Central', sourceId: '168192', sourceName: 'Durian, raw or frozen' },
  eggplant: { kcal: 25, carbs: 5.9, sugars: 3.5, fiber: 3, protein: 1, fat: 0.2, vitC: 2.2, potassium: 229, vitA: 1, folate: 22, source: 'USDA FoodData Central', sourceId: '169228', sourceName: 'Eggplant, raw' },
  elderberry: { kcal: 73, carbs: 18.4, fiber: 7, protein: 0.7, fat: 0.5, vitC: 36, potassium: 280, vitA: 30, folate: 6, source: 'USDA FoodData Central', sourceId: '171727', sourceName: 'Elderberries, raw' },
  feijoa: { kcal: 61, carbs: 15.2, sugars: 8.2, fiber: 6.4, protein: 0.7, fat: 0.4, vitC: 32.9, potassium: 172, vitA: 0, folate: 23, source: 'USDA FoodData Central', sourceId: '168176', sourceName: 'Feijoa, raw' },
  fig: { kcal: 74, carbs: 19.2, sugars: 16.3, protein: 0.8, fat: 0.3, vitC: 2, potassium: 232, vitA: 7, folate: 6, source: 'USDA FoodData Central', sourceId: '173021', sourceName: 'Figs, raw' },
  'gold-kiwi': { kcal: 63, carbs: 15.8, sugars: 12.3, fiber: 1.4, protein: 1, fat: 0.3, vitC: 161.3, potassium: 315, vitA: 1, folate: 31, source: 'USDA FoodData Central', sourceId: '168211', sourceName: 'Kiwifruit, ZESPRI SunGold, raw' },
  gooseberry: { kcal: 44, carbs: 10.2, fiber: 4.3, protein: 0.9, fat: 0.6, vitC: 27.7, potassium: 198, vitA: 15, folate: 6, source: 'USDA FoodData Central', sourceId: '173030', sourceName: 'Gooseberries, raw' },
  grape: { kcal: 69, carbs: 18.1, sugars: 15.5, fiber: 0.9, protein: 0.7, fat: 0.2, vitC: 3.2, potassium: 191, vitA: 3, folate: 2, source: 'USDA FoodData Central', sourceId: '174683', sourceName: 'Grapes, red or green (European type, such as Thompson seedless), raw' },
  grapefruit: { kcal: 32, carbs: 8.1, sugars: 7, fiber: 1.1, protein: 0.6, fat: 0.1, vitC: 34.4, potassium: 139, vitA: 46, folate: 10, source: 'USDA FoodData Central', sourceId: '173033', sourceName: 'Grapefruit, raw, pink and red and white, all areas' },
  guava: { kcal: 68, carbs: 14.3, sugars: 8.9, fiber: 5.4, protein: 2.6, fat: 1, vitC: 228.3, potassium: 417, vitA: 31, folate: 49, source: 'USDA FoodData Central', sourceId: '173044', sourceName: 'Guavas, common, raw' },
  honeydew: { kcal: 36, carbs: 9.1, sugars: 8.1, fiber: 0.8, protein: 0.5, fat: 0.1, vitC: 18, potassium: 228, vitA: 3, folate: 19, source: 'USDA FoodData Central', sourceId: '169911', sourceName: 'Melons, honeydew, raw' },
  'horned-melon': { kcal: 44, carbs: 7.6, protein: 1.8, fat: 1.3, vitC: 5.3, potassium: 123, vitA: 7, folate: 3, source: 'USDA FoodData Central', sourceId: '167791', sourceName: 'Horned melon (Kiwano)' },
  huckleberry: { kcal: 37, carbs: 8.7, protein: 0.4, fat: 0.1, vitC: 2.8, source: 'USDA FoodData Central', sourceId: '169808', sourceName: 'Huckleberries, raw (Alaska Native)' },
  jackfruit: { kcal: 95, carbs: 23.3, sugars: 19.1, fiber: 1.5, protein: 1.7, fat: 0.6, vitC: 13.7, potassium: 448, vitA: 5, folate: 24, source: 'USDA FoodData Central', sourceId: '174687', sourceName: 'Jackfruit, raw' },
  jamun: { kcal: 60, carbs: 15.6, protein: 0.7, fat: 0.2, vitC: 14.3, potassium: 79, vitA: 0, source: 'USDA FoodData Central', sourceId: '168150', sourceName: 'Java-plum, (jambolan), raw' },
  jujube: { kcal: 79, carbs: 20.2, protein: 1.2, fat: 0.2, vitC: 69, potassium: 250, vitA: 2, source: 'USDA FoodData Central', sourceId: '168151', sourceName: 'Jujube, raw' },
  kiwi: { kcal: 61, carbs: 14.7, sugars: 9, fiber: 3, protein: 1.1, fat: 0.5, vitC: 92.7, potassium: 312, vitA: 4, folate: 25, source: 'USDA FoodData Central', sourceId: '168153', sourceName: 'Kiwifruit, green, raw' },
  kumquat: { kcal: 71, carbs: 15.9, sugars: 9.4, fiber: 6.5, protein: 1.9, fat: 0.9, vitC: 43.9, potassium: 186, vitA: 15, folate: 17, source: 'USDA FoodData Central', sourceId: '168154', sourceName: 'Kumquats, raw' },
  lemon: { kcal: 29, carbs: 9.3, sugars: 2.5, fiber: 2.8, protein: 1.1, fat: 0.3, vitC: 53, potassium: 138, vitA: 1, folate: 11, source: 'USDA FoodData Central', sourceId: '167746', sourceName: 'Lemons, raw, without peel' },
  lime: { kcal: 30, carbs: 10.5, fiber: 2.8, protein: 0.7, fat: 0.2, vitC: 29.1, potassium: 102, folate: 8, source: 'USDA FoodData Central', sourceId: '168155', sourceName: 'Limes, raw' },
  lingonberry: { kcal: 55, carbs: 12.2, protein: 0.4, fat: 0.5, vitC: 21, source: 'USDA FoodData Central', sourceId: '169805', sourceName: 'Cranberry, low bush or lingenberry, raw (Alaska Native)' },
  longan: { kcal: 60, carbs: 15.1, fiber: 1.1, protein: 1.3, fat: 0.1, vitC: 84, potassium: 266, source: 'USDA FoodData Central', sourceId: '169089', sourceName: 'Longans, raw' },
  loquat: { kcal: 47, carbs: 12.1, fiber: 1.7, protein: 0.4, fat: 0.2, vitC: 1, potassium: 266, vitA: 76, folate: 14, source: 'USDA FoodData Central', sourceId: '169908', sourceName: 'Loquats, raw' },
  lychee: { kcal: 66, carbs: 16.5, sugars: 15.2, fiber: 1.3, protein: 0.8, fat: 0.4, vitC: 71.5, potassium: 171, vitA: 0, folate: 14, source: 'USDA FoodData Central', sourceId: '169086', sourceName: 'Litchis, raw' },
  'mamey-sapote': { kcal: 124, carbs: 32.1, sugars: 20.1, fiber: 5.4, protein: 1.5, fat: 0.5, vitC: 23, potassium: 454, vitA: 7, folate: 7, source: 'USDA FoodData Central', sourceId: '167760', sourceName: 'Sapote, mamey, raw' },
  mandarin: { kcal: 53, carbs: 13.3, sugars: 10.6, fiber: 1.8, protein: 0.8, fat: 0.3, vitC: 26.7, potassium: 166, vitA: 34, folate: 16, source: 'USDA FoodData Central', sourceId: '169105', sourceName: 'Tangerines, (mandarin oranges), raw' },
  mango: { kcal: 60, carbs: 15, sugars: 13.7, fiber: 1.6, protein: 0.8, fat: 0.4, vitC: 36.4, potassium: 168, vitA: 54, folate: 43, source: 'USDA FoodData Central', sourceId: '169910', sourceName: 'Mangos, raw' },
  mulberry: { kcal: 43, carbs: 9.8, sugars: 8.1, fiber: 1.7, protein: 1.4, fat: 0.4, vitC: 36.4, potassium: 194, vitA: 1, folate: 6, source: 'USDA FoodData Central', sourceId: '169913', sourceName: 'Mulberries, raw' },
  muscadine: { kcal: 57, carbs: 13.9, fiber: 3.9, protein: 0.8, fat: 0.5, vitC: 6.5, potassium: 203, vitA: 3, folate: 2, source: 'USDA FoodData Central', sourceId: '173040', sourceName: 'Grapes, muscadine, raw' },
  nectarine: { kcal: 39, carbs: 9.2, sugars: 7.9, fiber: 1.5, protein: 1.1, fat: 0.3, vitC: 2.9, potassium: 131, vitA: 21, folate: 6, source: 'USDA FoodData Central', sourceId: '327357', sourceName: 'Nectarines, raw' },
  olive: { kcal: 145, carbs: 3.8, sugars: 0.5, fiber: 3.3, protein: 1, fat: 15.3, vitC: 0, potassium: 42, vitA: 20, folate: 3, source: 'USDA FoodData Central', sourceId: '169096', sourceName: 'Olives, pickled, canned or bottled, green' },
  orange: { kcal: 47, carbs: 11.8, sugars: 9.4, fiber: 2.4, protein: 0.9, fat: 0.1, vitC: 53.2, potassium: 181, vitA: 11, folate: 30, source: 'USDA FoodData Central', sourceId: '169097', sourceName: 'Oranges, raw, all commercial varieties' },
  papaya: { kcal: 43, carbs: 10.8, sugars: 7.8, fiber: 1.7, protein: 0.5, fat: 0.3, vitC: 60.9, potassium: 182, vitA: 47, folate: 37, source: 'USDA FoodData Central', sourceId: '169926', sourceName: 'Papayas, raw' },
  'passion-fruit': { kcal: 97, carbs: 23.4, sugars: 11.2, fiber: 10.4, protein: 2.2, fat: 0.7, vitC: 30, potassium: 348, vitA: 64, folate: 14, source: 'USDA FoodData Central', sourceId: '169108', sourceName: 'Passion-fruit, (granadilla), purple, raw' },
  pawpaw: { sugars: 14.1, fiber: 3.3, protein: 1.2, vitC: 27.6, potassium: 221, folate: 116, source: 'USDA FoodData Central', sourceId: '2727577', sourceName: 'Pawpaw, peeled, seeded, raw' },
  peach: { kcal: 42, carbs: 10.1, sugars: 8.4, fiber: 1.5, protein: 0.9, fat: 0.3, vitC: 4.1, potassium: 122, vitA: 24, folate: 6, source: 'USDA FoodData Central', sourceId: '325430', sourceName: 'Peaches, yellow, raw' },
  pear: { kcal: 57, carbs: 15.2, sugars: 9.8, fiber: 3.1, protein: 0.4, fat: 0.1, vitC: 4.3, potassium: 116, vitA: 1, folate: 7, source: 'USDA FoodData Central', sourceId: '169118', sourceName: 'Pears, raw' },
  persimmon: { kcal: 70, carbs: 18.6, sugars: 12.5, fiber: 3.6, protein: 0.6, fat: 0.2, vitC: 7.5, potassium: 161, vitA: 81, folate: 8, source: 'USDA FoodData Central', sourceId: '169941', sourceName: 'Persimmons, japanese, raw' },
  physalis: { kcal: 53, carbs: 11.2, protein: 1.9, fat: 0.7, vitC: 11, vitA: 36, source: 'USDA FoodData Central', sourceId: '173043', sourceName: 'Groundcherries, (cape-gooseberries or poha), raw' },
  pineapple: { kcal: 50, carbs: 13.1, sugars: 9.9, fiber: 1.4, protein: 0.5, fat: 0.1, vitC: 47.8, potassium: 109, vitA: 3, folate: 18, source: 'USDA FoodData Central', sourceId: '169124', sourceName: 'Pineapple, raw, all varieties' },
  plantain: { kcal: 152, carbs: 36.7, sugars: 2.3, fiber: 2.2, protein: 1.3, fat: 0.1, vitC: 20.2, potassium: 431, folate: 28, source: 'USDA FoodData Central', sourceId: '168215', sourceName: 'Plantains, green, raw' },
  plum: { kcal: 46, carbs: 11.4, sugars: 9.9, fiber: 1.4, protein: 0.7, fat: 0.3, vitC: 9.5, potassium: 157, vitA: 17, folate: 5, source: 'USDA FoodData Central', sourceId: '169949', sourceName: 'Plums, raw' },
  pomegranate: { kcal: 83, carbs: 18.7, sugars: 13.7, fiber: 4, protein: 1.7, fat: 1.2, vitC: 10.2, potassium: 236, vitA: 0, folate: 38, source: 'USDA FoodData Central', sourceId: '169134', sourceName: 'Pomegranates, raw' },
  pomelo: { kcal: 38, carbs: 9.6, fiber: 1, protein: 0.8, fat: 0, vitC: 61, potassium: 216, vitA: 0, source: 'USDA FoodData Central', sourceId: '167754', sourceName: 'Pummelo, raw' },
  'prickly-pear': { kcal: 41, carbs: 9.6, fiber: 3.6, protein: 0.7, fat: 0.5, vitC: 14, potassium: 220, vitA: 2, folate: 6, source: 'USDA FoodData Central', sourceId: '167750', sourceName: 'Prickly pears, raw' },
  pumpkin: { kcal: 26, carbs: 6.5, fiber: 0.5, protein: 1, fat: 0.1, vitC: 9, potassium: 340, vitA: 426, folate: 16, source: 'USDA FoodData Central', sourceId: '168448', sourceName: 'Pumpkin, raw' },
  quandong: { sugars: 8.1, fiber: 4.2, protein: 2.5, fat: 0, vitC: 20, potassium: 747, folate: 191, source: 'Australian Food Composition Database', sourceId: 'F007571', sourceName: 'Quandong, fruit, flesh' },
  quince: { kcal: 57, carbs: 15.3, fiber: 1.9, protein: 0.4, fat: 0.1, vitC: 15, potassium: 197, vitA: 2, folate: 3, source: 'USDA FoodData Central', sourceId: '168163', sourceName: 'Quinces, raw' },
  rambutan: { sugars: 15.7, fiber: 2.8, protein: 1, fat: 0.4, vitC: 70, potassium: 140, source: 'Australian Food Composition Database', sourceId: 'F007612', sourceName: 'Rambutan, raw' },
  raspberry: { kcal: 52, carbs: 11.9, sugars: 4.4, fiber: 6.5, protein: 1.2, fat: 0.7, vitC: 26.2, potassium: 151, vitA: 2, folate: 21, source: 'USDA FoodData Central', sourceId: '167755', sourceName: 'Raspberries, raw' },
  redcurrant: { kcal: 56, carbs: 13.8, sugars: 7.4, fiber: 4.3, protein: 1.4, fat: 0.2, vitC: 41, potassium: 275, vitA: 2, folate: 8, source: 'USDA FoodData Central', sourceId: '173964', sourceName: 'Currants, red and white, raw' },
  sapodilla: { kcal: 83, carbs: 20, fiber: 5.3, protein: 0.4, fat: 1.1, vitC: 14.7, potassium: 193, vitA: 3, folate: 14, source: 'USDA FoodData Central', sourceId: '167759', sourceName: 'Sapodilla, raw' },
  'sour-cherry': { kcal: 50, carbs: 12.2, sugars: 8.5, fiber: 1.6, protein: 1, fat: 0.3, vitC: 10, potassium: 173, vitA: 64, folate: 8, source: 'USDA FoodData Central', sourceId: '173954', sourceName: 'Cherries, sour, red, raw' },
  soursop: { kcal: 66, carbs: 16.8, sugars: 13.5, fiber: 3.3, protein: 1, fat: 0.3, vitC: 20.6, potassium: 278, vitA: 0, folate: 14, source: 'USDA FoodData Central', sourceId: '167761', sourceName: 'Soursop, raw' },
  starfruit: { kcal: 31, carbs: 6.7, sugars: 4, fiber: 2.8, protein: 1, fat: 0.3, vitC: 34.4, potassium: 133, vitA: 3, folate: 12, source: 'USDA FoodData Central', sourceId: '171715', sourceName: 'Carambola, (starfruit), raw' },
  strawberry: { kcal: 32, carbs: 7.7, sugars: 4.9, fiber: 2, protein: 0.7, fat: 0.3, vitC: 58.8, potassium: 153, vitA: 1, folate: 24, source: 'USDA FoodData Central', sourceId: '167762', sourceName: 'Strawberries, raw' },
  'sugar-apple': { kcal: 94, carbs: 23.6, fiber: 4.4, protein: 2.1, fat: 0.3, vitC: 36.3, potassium: 247, vitA: 0, folate: 14, source: 'USDA FoodData Central', sourceId: '168175', sourceName: 'Sugar-apples, (sweetsop), raw' },
  tamarillo: { sugars: 3.4, fiber: 4.7, protein: 2, fat: 0.1, vitC: 15, potassium: 280, folate: 4, source: 'Australian Food Composition Database', sourceId: 'F009080', sourceName: 'Tamarillo, peeled, raw' },
  tamarind: { kcal: 239, carbs: 62.5, sugars: 38.8, fiber: 5.1, protein: 2.8, fat: 0.6, vitC: 3.5, potassium: 628, vitA: 2, folate: 14, source: 'USDA FoodData Central', sourceId: '167763', sourceName: 'Tamarinds, raw' },
  tomato: { kcal: 18, carbs: 3.9, sugars: 2.6, fiber: 1.2, protein: 0.9, fat: 0.2, vitC: 13.7, potassium: 237, vitA: 42, folate: 15, source: 'USDA FoodData Central', sourceId: '170457', sourceName: 'Tomatoes, red, ripe, raw, year round average' },
  watermelon: { kcal: 30, carbs: 7.6, sugars: 6.2, fiber: 0.4, protein: 0.6, fat: 0.2, vitC: 8.1, potassium: 112, vitA: 28, folate: 3, source: 'USDA FoodData Central', sourceId: '167765', sourceName: 'Watermelon, raw' },
  'white-currant': { kcal: 56, carbs: 13.8, sugars: 7.4, fiber: 4.3, protein: 1.4, fat: 0.2, vitC: 41, potassium: 275, vitA: 2, folate: 8, source: 'USDA FoodData Central', sourceId: '173964', sourceName: 'Currants, red and white, raw' },
};
