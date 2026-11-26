import { z } from 'zod';
import { COLOR_FAMILIES, GROUPS, RARITIES, REGIONS, SEASONS, SHAPES, TASTES } from './types';

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'hex colour #rrggbb');
const BANNED = /calorie|kcal|sugar|carb|macro|fat\b/i;

export const fruitSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'kebab-case id'),
    name: z.string().min(2),
    aliases: z.array(z.string().min(2)),
    colorFamily: z.enum(COLOR_FAMILIES),
    group: z.enum(GROUPS),
    region: z.enum(REGIONS),
    seasons: z.array(z.enum(SEASONS)).min(1),
    taste: z.array(z.enum(TASTES)).min(1).max(3),
    rarity: z.enum(RARITIES),
    popularity: z.number().int().positive(),
    surprise: z.boolean(),
    facts: z.array(z.string().min(10).max(120)).min(2).max(3),
    nutrition: z
      .array(z.string().min(2))
      .min(1)
      .max(3)
      .refine((xs) => xs.every((x) => !BANNED.test(x)), 'nutrition must not mention calories, sugar or macros'),
    art: z.object({ shape: z.enum(SHAPES), body: hex, accent: hex, leaf: z.boolean() }),
  })
  .refine((f) => !(f.seasons.includes('year-round') && f.seasons.length > 1), 'year-round must stand alone');
