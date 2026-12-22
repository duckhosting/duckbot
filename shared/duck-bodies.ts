/** DuckBot's own clay shapes and mini-bots: the five soft-clay companions and five sleek mini-bots drawn by
 * src/components/ClayDuck.tsx. Every id also has a pixel fallback in shared/pixel-bodies.ts, so the live-activity
 * widget, the dashboard and tiny OS surfaces can still draw it. */

export const DUCK_BODY_IDS = [
  "pebble", "cloud", "cube", "clover", "cat",
  "orb", "cubebot", "headset", "dome", "cloudbot",
] as const;

export type DuckBodyId = (typeof DUCK_BODY_IDS)[number];

/** What a clay shape is called in a picker and its accessible name. */
export const DUCK_BODY_NAMES: Record<DuckBodyId, string> = {
  pebble: "Pebble", cloud: "Cloud", cube: "Cube", clover: "Clover", cat: "Cat",
  orb: "Orb", cubebot: "CubeBot", headset: "Headset", dome: "Dome", cloudbot: "CloudBot",
};

/** The shape a new bot wears. */
export const DEFAULT_DUCK_BODY: DuckBodyId = "pebble";

export function isDuckBodyId(value: unknown): value is DuckBodyId {
  return typeof value === "string" && (DUCK_BODY_IDS as readonly string[]).includes(value);
}

/** Every body a bot may still be stored with from before the clay shapes, and the shape it draws as now: the ten
 * earlier clay ducks, then the twenty pixel bodies. Older shape names (circle, star, …) first move onto their pixel
 * body in shared/body-migration.ts and arrive here as one of these. */
const BODY_SHAPE: Record<string, DuckBodyId> = {
  // the ten earlier clay ducks
  quack: "pebble", puddle: "cloud", duckling: "cat", mallard: "headset", splash: "dome",
  nest: "cube", rubber: "orb", plop: "pebble", pond: "clover", fluff: "cloudbot",
  // the twenty pixel bodies
  kit: "cat", pip: "orb", hop: "cat", bruin: "cube", boo: "cloudbot", mochi: "pebble", loaf: "cube",
  cheep: "cloud", ribbit: "clover", goo: "pebble", puff: "cloud", sprout: "clover", drip: "dome",
  hearty: "clover", starry: "clover", hoot: "cat", boxo: "cubebot", egg: "pebble", wisp: "cloudbot", tofu: "cube",
};

/** The clay shape any stored body draws as: a clay shape as it is, an older body as the shape nearest it, and an
 * unknown or missing one as the default. */
export function clayDuckFor(body: unknown): DuckBodyId {
  if (isDuckBodyId(body)) return body;
  return typeof body === "string" && Object.hasOwn(BODY_SHAPE, body) ? BODY_SHAPE[body]! : DEFAULT_DUCK_BODY;
}
