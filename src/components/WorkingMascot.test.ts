// @vitest-environment happy-dom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { WORKING_MOODS, type WorkingMood } from "@/lib/working-mood";
import { DUCK_BODY_IDS } from "../../shared/duck-bodies";
import { MOOD_STATE, WorkingMascot } from "./WorkingMascot";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLDivElement;
let root: Root;
const bot = { id: "nova", name: "Nova", color: "green" as const };
const reduce = (on: boolean) => vi.spyOn(window, "matchMedia").mockImplementation((query: string) => ({
  matches: on && query.includes("reduce"), media: query, addEventListener: () => {}, removeEventListener: () => {},
}) as unknown as MediaQueryList);

const draw = (mood?: WorkingMood, extra: Record<string, unknown> = {}) =>
  act(() => root.render(createElement(WorkingMascot, { bot: { ...bot, ...extra }, size: 26, seed: "s", mood })));
const mascot = () => host.querySelector<HTMLElement>("[data-working-mascot]")!;
const clay = () => mascot().querySelector<SVGElement>("svg.clay-duck-svg");

beforeEach(() => {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.restoreAllMocks();
});

describe("the working mascot", () => {
  it("draws the bot's own clay shape, never an old pixel sprite", () => {
    reduce(false);
    draw("thinking");
    expect(clay()).not.toBeNull();
    expect(mascot().querySelector("[data-dusk-mark]")).toBeNull();
    expect(mascot().querySelector('[shape-rendering="crispEdges"]')).toBeNull();
    expect(mascot().querySelector(".working-mascot-bob")).toBeNull();
  });

  it("wears a face for every mood, and rests without one", () => {
    reduce(false);
    for (const mood of WORKING_MOODS) {
      draw(mood);
      expect(mascot().dataset.mood).toBe(mood);
      expect(mascot().dataset.face).toBe(MOOD_STATE[mood]);
    }
    draw();
    expect(mascot().dataset.mood).toBeUndefined();
    expect(mascot().dataset.face).toBeUndefined();
  });

  it("bobs gently while it has a mood and holds still under reduced motion", () => {
    reduce(false);
    draw("thinking");
    expect(mascot().classList.contains("working-mascot-clay-bob")).toBe(true);
    reduce(true);
    draw("thinking");
    expect(mascot().classList.contains("working-mascot-clay-bob")).toBe(false);
  });

  it("draws each of the ten clay shapes the same way the rest of the app does", () => {
    reduce(false);
    const seen = new Set<string>();
    for (const body of DUCK_BODY_IDS) {
      draw("searching", { mascotBody: body });
      const d = clay()?.querySelector("path")?.getAttribute("d") ?? "";
      expect(d).toMatch(/^M/);
      seen.add(d);
    }
    expect(seen.size).toBe(DUCK_BODY_IDS.length);
  });

  it("shows the bot's uploaded picture when it has one, and the clay shape for the mascot crop", () => {
    reduce(false);
    draw("thinking", { avatarUrl: "/api/attachments/nova.png", avatarCrop: "circle" });
    expect(mascot().querySelector("img")?.getAttribute("src")).toBe("/api/attachments/nova.png");
    expect(clay()).toBeNull();
    draw("thinking", { avatarUrl: "/api/attachments/nova.png", avatarCrop: "mascot" });
    expect(clay()).not.toBeNull();
    expect(mascot().querySelector("img")).toBeNull();
  });
});
