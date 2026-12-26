import { describe, expect, it } from "vitest";
import { ChevronDown, CircleStop, Repeat, RotateCcw, ShieldCheck, SquareDashed, User } from "lucide-react";
import { IKON_FOR } from "../index.js";

/**
 * Betydelserna appen saknade för projekt och process (cllp/lifehub.app#1763, #1759). ⛔ RÖTT UTAN ÄNDRINGEN: nycklarna fanns inte.
 */
describe("IKON_FOR för projekt och process", () => {
  it.each([
    ["granskat", ShieldCheck],
    ["aterkommande", Repeat],
    ["tomBorjan", SquareDashed],
    ["stopp", CircleStop],
    ["aterstall", RotateCcw],
    ["person", User],
    ["fallUt", ChevronDown],
  ])("%s har sin bild", (nyckel, ikon) => {
    expect(/** @type {any} */ (IKON_FOR)[nyckel]).toBe(ikon);
  });
});
