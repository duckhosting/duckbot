/** Creative bot names DuckBot's Surprise me button picks from when naming a new bot. */
export const BOT_NAME_IDEAS = [
  "DuckBot", "Duck CLI", "QuackAI", "Mallard", "DuckHost", "Puddle", "Feather", "QuackOps",
  "Quackers", "Waddles", "Duckling", "PondPilot", "Splashy", "Drake", "Webfoot", "Pondside",
  "DuckTape", "Quacko", "Bill", "Breadcrumb", "DuckDuck", "QuackStack", "MallardMind", "Pondwise",
] as const;

/** A creative name that no existing bot wears yet, or the first "Name 2", "Name 3"… free one. */
export function surpriseBotName(taken: readonly string[] = [], current = "", random: () => number = Math.random): string {
  const used = new Set(taken.map((name) => name.trim().toLowerCase()));
  const free = BOT_NAME_IDEAS.filter((idea) => !used.has(idea.toLowerCase()) && idea.toLowerCase() !== current.trim().toLowerCase());
  const pool = free.length ? free : BOT_NAME_IDEAS;
  const picked = pool[Math.floor(random() * pool.length)] ?? BOT_NAME_IDEAS[0];
  if (!used.has(picked.toLowerCase())) return picked;
  for (let next = 2; ; next++) {
    const candidate = `${picked} ${next}`;
    if (!used.has(candidate.toLowerCase())) return candidate;
  }
}
