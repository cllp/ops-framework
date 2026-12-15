import { afterEach, describe, expect, it } from "vitest";
import { undanMikrofonenPx } from "../lib/undanMikrofonen.js";

// ⛔ cllp/lifehub.app#1360: vid 1024 och 1280 px låg skalets mikrofon nere till höger över Skicka. En rad som når mikrofonen lämnar plats
// till höger, lika mycket som det som annars hade legat under den plus 8 px luft. Var knappen hamnar mäts i Chromium (check-glas avsnitt 14).
/** @param {{ left: number, top: number, right: number, bottom: number }} r */
function mikrofon(r) {
  const yttre = document.createElement("div");
  yttre.setAttribute("data-ops-flytande-talk", "");
  yttre.getBoundingClientRect = () => /** @type {DOMRect} */ ({ ...r, width: r.right - r.left, height: r.bottom - r.top, x: r.left, y: r.top, toJSON: () => ({}) });
  document.body.appendChild(yttre);
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("raden undan mikrofonen (lifehub.app#1360)", () => {
  it("utan mikrofon behövs ingen plats", () => {
    expect(undanMikrofonenPx({ left: 0, right: 1000, top: 700, bottom: 760 })).toBe(0);
  });

  it("en rad som går in under mikrofonen får platsen till höger om mikrofonens vänsterkant, plus luft", () => {
    mikrofon({ left: 952, right: 1008, top: 696, bottom: 752 });
    expect(undanMikrofonenPx({ left: 300, right: 980, top: 704, bottom: 760 })).toBe(980 - (952 - 8));
  });

  it("en rad ovanför mikrofonen, eller till vänster om den, behöver ingen plats", () => {
    mikrofon({ left: 952, right: 1008, top: 696, bottom: 752 });
    expect(undanMikrofonenPx({ left: 300, right: 980, top: 500, bottom: 560 })).toBe(0);
    expect(undanMikrofonenPx({ left: 300, right: 900, top: 704, bottom: 760 })).toBe(0);
  });

  it("en dold mikrofon (telefonen, `hidden md:block`) räknas inte", () => {
    mikrofon({ left: 0, right: 0, top: 0, bottom: 0 });
    expect(undanMikrofonenPx({ left: 300, right: 980, top: 704, bottom: 760 })).toBe(0);
  });
});
