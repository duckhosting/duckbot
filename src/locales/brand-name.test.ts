import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { locales } from "./index";

const ROOT = join(fileURLToPath(new URL(".", import.meta.url)), "..", "..");

/** Words people read outside the locale packs: the OS prompt, the site's titles and the Linux installer's lines. */
const SHOWN = [
  "src/lib/user-presence.ts", "apps/site/public/app/index.html", "apps/site/public/dev/index.html",
  "apps/site/public/landing/pages.js", "apps/site/public/landing/waitlist.js", "build/linux-after-install.sh", "build/linux-after-remove.sh",
];
// comments and paths keep working names; only strings people read are checked here
const NOT_SHOWN = /^\s*(?:#|\/\/|\/?\*)/;
// the `duskbot` CLI command and module names stay as they are; this guard looks for the old display name only
// matches the old display names ("dusk bot", "Dusk Bot", "DuskBot") but not the internal `duskbot` CLI command
const OLD_NAME = /\bdusk\s+bot\b|\bDusk\s+Bot\b|\bDuskBot\b/;

describe("the app name is DuckBot", () => {
  it("in every locale, always written DuckBot", () => {
    const offending = Object.entries(locales).flatMap(([code, pack]) => Object.entries(pack)
      .filter(([, value]) => OLD_NAME.test((value ?? "").replace(/`[^`]*`/g, "")))
      .map(([key]) => `${code}:${key}`));
    expect(offending).toEqual([]);
  });

  it("in the OS prompt, the site's titles and the installer's lines", () => {
    const offending = SHOWN.flatMap((file) => readFileSync(join(ROOT, file), "utf8").split("\n")
      .map((line, index) => [line, index + 1] as const)
      .filter(([line]) => OLD_NAME.test(line) && !NOT_SHOWN.test(line))
      .map(([, at]) => `${file}:${at}`));
    expect(offending).toEqual([]);
  });
});
