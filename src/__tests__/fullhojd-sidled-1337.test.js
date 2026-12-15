import { describe, it, expect } from "vitest";
import { FULL_HEIGHT_CLASSES } from "../lib/fullHeight.js";

// ⛔ lifehub.app#1337 (CP:s inspelning 2026-12-15, v1.0.1945): ytan med full höjd gick att dra åt sidan på en telefon, eftersom
// `overflow-y-auto` ensam gör sidled till `auto`, och radlistans klickyta når 12 px utanför raden. jsdom ritar ingen layout, så provet
// läser klassen. Mätningen i en riktig webbläsare (scrollWidth mot clientWidth på 390 px) gör testsvepet i lifehub.app#1338.
describe("ytan med full höjd rullar bara i höjdled (lifehub.app#1337)", () => {
  it("har overflow-x-hidden bredvid overflow-y-auto", () => {
    const klasser = FULL_HEIGHT_CLASSES.split(/\s+/);
    expect(klasser).toContain("overflow-y-auto");
    expect(klasser).toContain("overflow-x-hidden");
  });
});
