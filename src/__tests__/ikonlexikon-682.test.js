import { describe, expect, it } from "vitest";
import { Activity, Monitor } from "lucide-react";
import { IKON_FOR } from "../index.js";

/**
 * StreamHub har en egen bild (#682, CP 2026-12-02 "Activity"). Förut lånade appen `temaSystem` (`Monitor`), och då betydde skärmen både "följ systemet"
 * och StreamHub. ⛔ RÖTT UTAN ÄNDRINGEN: `IKON_FOR.streamhub` fanns inte.
 */
describe("StreamHubs bild i lexikonet", () => {
  it("är pulslinjen, och inte skärmen som betyder följ systemet", () => {
    expect(IKON_FOR.streamhub).toBe(Activity);
    expect(IKON_FOR.temaSystem).toBe(Monitor);
    expect(IKON_FOR.streamhub).not.toBe(IKON_FOR.temaSystem);
  });
});
