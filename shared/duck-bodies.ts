/** DuckBot's own clay duck bodies: smooth 3D-style rounded ducks drawn by src/components/ClayDuck.tsx.
 * Every id also has a pixel fallback in shared/pixel-bodies.ts, so the live-activity widget, the dashboard
 * and tiny OS surfaces can still draw it. */

export const DUCK_BODY_IDS = [
  "quack", "puddle", "duckling", "mallard", "splash", "nest", "rubber", "plop", "pond", "fluff",
] as const;

export type DuckBodyId = (typeof DUCK_BODY_IDS)[number];

/** What a duck body is called in a picker and its accessible name. */
export const DUCK_BODY_NAMES: Record<DuckBodyId, string> = {
  quack: "Quack", puddle: "Puddle", duckling: "Duckling", mallard: "Mallard", splash: "Splash",
  nest: "Nest", rubber: "Rubber", plop: "Plop", pond: "Pond", fluff: "Fluff",
};

/** The duck body a new bot wears. */
export const DEFAULT_DUCK_BODY: DuckBodyId = "quack";

export function isDuckBodyId(value: unknown): value is DuckBodyId {
  return typeof value === "string" && (DUCK_BODY_IDS as readonly string[]).includes(value);
}
