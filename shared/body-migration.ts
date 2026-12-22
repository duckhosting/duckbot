/** The bodies a bot can wear, and the one each body id saved by an older version now draws as. */

import { PIXEL_BODY_IDS, type PixelBodyId } from "./pixel-bodies.ts";
import { DUCK_BODY_IDS, DUCK_BODY_NAMES, DEFAULT_DUCK_BODY, type DuckBodyId } from "./duck-bodies.ts";

export const DUSK_BODY_IDS = PIXEL_BODY_IDS;

export type DuskBodyId = PixelBodyId;

/** What a body is called in a picker and its accessible name. */
export const DUSK_BODY_NAMES: Record<DuskBodyId, string> = {
  ...DUCK_BODY_NAMES,
  kit: "Kit", pip: "Pip", hop: "Hop", bruin: "Bruin", boo: "Boo", mochi: "Mochi", loaf: "Loaf", cheep: "Cheep",
  ribbit: "Ribbit", goo: "Goo", puff: "Puff", sprout: "Sprout", drip: "Drip", hearty: "Hearty", starry: "Starry",
  hoot: "Hoot", boxo: "Boxo", egg: "Egg", wisp: "Wisp", tofu: "Tofu",
};

/** The body a new bot wears, and what an unknown or missing id draws as: DuckBot's own default clay shape. */
export const DEFAULT_BOT_BODY: DuskBodyId = DEFAULT_DUCK_BODY;

/** The clay shapes and mini-bots a picker offers, with their readable names. */
export { DUCK_BODY_IDS, DUCK_BODY_NAMES };
export type { DuckBodyId };

/**
 * Every body id an older version saved, in stored bots, synced bots, backups, team files and server data, and the body
 * it draws as now. Never remove an entry: a bot saved with it would lose its look. (The older shape names that now
 * name a clay shape or mini-bot — cloud, clover, pebble, dome — keep that name and draw as the new shape.)
 */
export const BODY_MIGRATION = {
  circle: "pip",
  squircle: "loaf",
  pill: "mochi",
  hex: "boxo",
  star: "starry",
  heart: "hearty",
  drop: "drip",
  moon: "wisp",
  pixel: "tofu",
  cursor: "kit",
  blob: "pip",
  capsule: "mochi",
  shield: "boxo",
  hexagon: "boxo",
  diamond: "starry",
  tablet: "tofu",
  flower: "sprout",
  sparkle: "starry",
  wedge: "wisp",
  fruit: "cheep",
  square: "loaf",
  teardrop: "drip",
  bean: "mochi",
  cylinder: "tofu",
  gem: "boxo",
  crystal: "starry",
  arch: "boo",
  leaf: "sprout",
  house: "boxo",
  crescent: "wisp",
  // the ten clay ducks that came before the clay shapes and mini-bots
  quack: "pebble",
  puddle: "cloud",
  duckling: "cat",
  mallard: "headset",
  splash: "dome",
  nest: "cube",
  rubber: "orb",
  plop: "pebble",
  pond: "clover",
  fluff: "cloudbot",
} as const satisfies Record<string, DuskBodyId>;

export type LegacyBodyId = keyof typeof BODY_MIGRATION;

export const LEGACY_BODY_IDS = Object.keys(BODY_MIGRATION) as LegacyBodyId[];

export function isDuskBody(value: unknown): value is DuskBodyId {
  return (DUSK_BODY_IDS as readonly unknown[]).includes(value);
}

/** The Halloween costumes a bot can still be saved in. Each draws as its nearest body. */
export const HALLOWEEN_BODY_IDS = ["pumpkin", "ghost", "witch", "bat", "blackcat", "skull", "monster", "mummy", "vampire", "spider"] as const;

export type HalloweenBodyId = (typeof HALLOWEEN_BODY_IDS)[number];

export const COSTUME_BODY: Record<HalloweenBodyId, DuskBodyId> = {
  pumpkin: "pip", ghost: "boo", witch: "drip", bat: "wisp", blackcat: "kit", skull: "egg", monster: "ribbit", mummy: "tofu", vampire: "hoot", spider: "bruin",
};

/** One of our bodies for an id we draw or used to draw, else null. */
export function migrateBodyId(value: unknown): DuskBodyId | null {
  if (isDuskBody(value)) return value;
  return typeof value === "string" && Object.hasOwn(BODY_MIGRATION, value) ? BODY_MIGRATION[value as LegacyBodyId] : null;
}

/** The body a stored id draws as; unknown and missing ids wear the default. */
export function duskBody(value: unknown): DuskBodyId {
  if (typeof value === "string" && Object.hasOwn(COSTUME_BODY, value)) return COSTUME_BODY[value as HalloweenBodyId];
  return migrateBodyId(value) ?? DEFAULT_BOT_BODY;
}
