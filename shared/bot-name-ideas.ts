/** Creative bot names DuckBot's Surprise me button picks from when naming a new bot. */
export const BOT_NAME_IDEAS = [
  // DuckHost / Duck AI flavoured
  "DuckBot", "Duck AI", "DuckHost", "QuackAI", "NovaDuck", "MallardX", "ByteBeak", "CloudQuack",
  "PingDuck", "TurboWaddle", "DuckPulse", "SoraDuck", "ChefDuck", "PixelBill", "DuckSpark",
  "OrbitDuck", "ZenithDuck", "DuckPilot", "QuackOps", "DuckStack", "MallardMind", "PondPilot",
  "Pondwise", "DuckTape", "Quackers", "Waddles", "Duckling", "Splashy", "Drake", "Webfoot",
  "Pondside", "Quacko", "DuckDuck", "QuackStack", "Feather", "Puddle", "BeakBot", "WaddleWise",
  // witty tech / assistant names
  "ByteBill", "CodeQuack", "ShipItDuck", "BugDuck", "DebugDrake", "StackQuack", "RootDuck",
  "CloudWaddle", "APIquack", "CronDuck", "PatchDuck", "QueryQuack", "GitWaddle", "DeployDuck",
  "TerminalDuck", "NanoBeak", "BitWaddle", "GeoDuck", "MacroDuck", "LoopDuck", "ZeroQuack",
  "SwiftBill", "DataDrake", "PromptQuack", "ChipDuck", "NeoDuck", "ClippyPro", "TaskDuck",
  // catchy short names
  "Momo", "Kairo", "Breeze", "Flash", "Nori", "Pebble", "Quill", "Rivet", "Echo", "Juno",
  "Basil", "Moss", "Tally", "Ziggy", "Pico", "Milo", "Tofu", "Bubbles", "Sprout", "Nimbus",
  "Kiki", "Lumo", "Mochi", "Waffle", "Bean", "Sushi", "Coco", "Pepper", "Doodle", "Fizz",
] as const;

/** A creative name that no existing bot wears yet, or the first "Name 2", "Name 3"… free one. Never the name
 * the field already shows, so tapping Surprise me twice always changes it. */
export function surpriseBotName(taken: readonly string[] = [], current = "", random: () => number = Math.random): string {
  const used = new Set(taken.map((name) => name.trim().toLowerCase()));
  const currentKey = current.trim().toLowerCase();
  const otherThanCurrent = BOT_NAME_IDEAS.filter((idea) => idea.toLowerCase() !== currentKey);
  const free = otherThanCurrent.filter((idea) => !used.has(idea.toLowerCase()));
  // when every idea is already taken, pick another taken one and number it, never repeating the current name
  const pool = free.length ? free : otherThanCurrent.length ? otherThanCurrent : BOT_NAME_IDEAS;
  const index = Math.min(pool.length - 1, Math.floor(random() * pool.length));
  const picked = pool[Math.max(0, index)] ?? BOT_NAME_IDEAS[0];
  if (!used.has(picked.toLowerCase())) return picked;
  for (let next = 2; ; next++) {
    const candidate = `${picked} ${next}`;
    if (!used.has(candidate.toLowerCase())) return candidate;
  }
}
