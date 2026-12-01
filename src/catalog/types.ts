export const COLOR_FAMILIES = ['red', 'orange', 'yellow', 'green', 'purple', 'white', 'brown'] as const;
export const GROUPS = ['citrus', 'berries', 'stone', 'pome', 'tropical', 'melons', 'vines', 'figs', 'exotic'] as const;
export const REGIONS = [
  'americas',
  'europe-med',
  'africa',
  'mideast-central-asia',
  'south-asia',
  'east-se-asia',
  'oceania',
] as const;
export const SEASONS = ['spring', 'summer', 'autumn', 'winter', 'year-round'] as const;
export const TASTES = [
  'sweet',
  'tart',
  'tangy',
  'juicy',
  'creamy',
  'crunchy',
  'floral',
  'aromatic',
  'mild',
  'rich',
  'bitter',
] as const;
export const RARITIES = ['common', 'uncommon', 'rare', 'exotic', 'legendary'] as const;
export const SHAPES = [
  'round',
  'oval',
  'pear',
  'banana',
  'berry',
  'strawberry',
  'cluster',
  'bramble',
  'citrus',
  'melon',
  'pineapple',
  'star',
  'spiky',
  'long',
  'pod',
  'dragon',
  'tomato',
  'pepper',
  'pomegranate',
  'cherry',
  'pumpkin',
  'persimmon',
  'stone',
  'date',
  'kiwi',
  'mangosteen',
] as const;

export type ColorFamily = (typeof COLOR_FAMILIES)[number];
export type Group = (typeof GROUPS)[number];
export type Region = (typeof REGIONS)[number];
export type Season = (typeof SEASONS)[number];
export type Taste = (typeof TASTES)[number];
export type Rarity = (typeof RARITIES)[number];
export type Shape = (typeof SHAPES)[number];

export interface FruitArtSpec {
  shape: Shape;
  /** Main skin colour (hex). */
  body: string;
  /** Flesh / highlight / stripe colour (hex). */
  accent: string;
  /** Draw a leaf and stem on top. */
  leaf: boolean;
}

export interface FruitData {
  /** Permanent kebab-case slug. Never rename; add the old name to aliases instead. */
  id: string;
  name: string;
  aliases: string[];
  colorFamily: ColorFamily;
  group: Group;
  region: Region;
  /** Northern-hemisphere peak seasons. Southern hemisphere is derived by shifting six months. */
  seasons: Season[];
  taste: Taste[];
  rarity: Rarity;
  /** 1 = most commonly eaten. Orders the onboarding picker and default quick-picks. */
  popularity: number;
  /** Culinary vegetables that are botanically fruits (tomato, avocado…). */
  surprise: boolean;
  facts: string[];
  nutrition: string[];
  art: FruitArtSpec;
  /** Set on user-added fruits (not part of the catalog). */
  custom?: true;
}

export const COLOR_LABELS: Record<ColorFamily, string> = {
  red: 'Red',
  orange: 'Orange',
  yellow: 'Yellow',
  green: 'Green',
  purple: 'Blue & purple',
  white: 'White & tan',
  brown: 'Brown',
};

export const GROUP_LABELS: Record<Group, string> = {
  citrus: 'Citrus',
  berries: 'Berries',
  stone: 'Stone fruit',
  pome: 'Apples & pears',
  tropical: 'Tropical',
  melons: 'Melons',
  vines: 'Grapes & vines',
  figs: 'Figs & mulberries',
  exotic: 'Other exotics',
};

export const REGION_LABELS: Record<Region, string> = {
  americas: 'Americas',
  'europe-med': 'Europe & Mediterranean',
  africa: 'Africa',
  'mideast-central-asia': 'Middle East & Central Asia',
  'south-asia': 'South Asia',
  'east-se-asia': 'East & Southeast Asia',
  oceania: 'Oceania',
};

/** Short region names for tight spaces (Atlas card hints). */
export const REGION_SHORT: Record<Region, string> = {
  americas: 'Americas',
  'europe-med': 'Europe',
  africa: 'Africa',
  'mideast-central-asia': 'W. & C. Asia',
  'south-asia': 'S. Asia',
  'east-se-asia': 'E. Asia',
  oceania: 'Oceania',
};

export const RARITY_LABELS: Record<Rarity, string> = {
  common: 'Common',
  uncommon: 'Uncommon',
  rare: 'Rare',
  exotic: 'Exotic',
  legendary: 'Legendary',
};

/** Glyph shown next to the rarity label so rarity is never conveyed by colour alone. */
export const RARITY_GLYPHS: Record<Rarity, string> = {
  common: '●',
  uncommon: '◆',
  rare: '★',
  exotic: '✦',
  legendary: '♛',
};
