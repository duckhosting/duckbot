import { describe, expect, it } from "vitest";

import { BOT_NAME_IDEAS, surpriseBotName } from "./bot-name-ideas.ts";

describe("Surprise me bot names", () => {
  it("offers a big, varied pool with no duplicates", () => {
    expect(BOT_NAME_IDEAS.length).toBeGreaterThanOrEqual(60);
    expect(new Set(BOT_NAME_IDEAS.map((name) => name.toLowerCase())).size).toBe(BOT_NAME_IDEAS.length);
    for (const wanted of ["QuackOps", "DuckPilot", "NovaDuck", "MallardX", "ByteBeak", "CloudQuack", "PingDuck", "TurboWaddle", "DuckPulse", "SoraDuck", "ChefDuck", "PixelBill", "DuckSpark", "OrbitDuck", "ZenithDuck", "ClippyPro", "Momo", "Kairo", "Breeze", "Flash", "Nori", "Pebble"]) {
      expect(BOT_NAME_IDEAS).toContain(wanted);
    }
  });

  it("never repeats the name the field already shows, even when every idea is taken", () => {
    for (let i = 0; i < 200; i++) {
      const first = surpriseBotName([], "");
      const second = surpriseBotName([], first);
      expect(second).not.toBe(first);
    }
    const allTaken = [...BOT_NAME_IDEAS];
    for (let i = 0; i < 50; i++) {
      expect(surpriseBotName(allTaken, "QuackOps")).not.toBe("QuackOps");
    }
  });

  it("avoids names existing bots wear and numbers a taken pick", () => {
    const taken = ["Momo", "Kairo"];
    for (let i = 0; i < 50; i++) {
      const name = surpriseBotName(taken, "");
      expect(taken).not.toContain(name);
    }
    const onlyFree = BOT_NAME_IDEAS.filter((name) => name !== "Breeze").map((name) => name.toLowerCase());
    // every idea is taken except Breeze; the only free idea is offered
    expect(surpriseBotName(onlyFree, "Flash", () => 0)).toBe("Breeze");
    // every idea is taken: the pick avoids the current name and numbers itself instead of clashing
    expect(surpriseBotName(BOT_NAME_IDEAS, "QuackOps", () => 0)).not.toBe("QuackOps");
  });

  it("falls back to a deterministic pick for a zero random value", () => {
    expect(surpriseBotName([], "", () => 0)).toBe(BOT_NAME_IDEAS[0]);
    expect(surpriseBotName([BOT_NAME_IDEAS[0]!], "", () => 0)).toBe(BOT_NAME_IDEAS[1]);
  });
});
