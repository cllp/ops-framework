import { describe, expect, it } from "vitest";

import * as huvud from "../index.js";
import * as nod from "../node/index.js";

/*
 * ⛔ #772: servern i lifehub.app (`functions/ramverkskopior.js`) bar kopior av `ordnaEfter` och
 * `normaliseraTaggar`, eftersom `ops-framework/node` inte exporterade dem. Rött utan exporten:
 * namnen saknas på nodingången. Grönt när de är samma funktioner som huvudingångens (regel 2)
 * och ger samma svar.
 */
describe("ordnaEfter och normaliseraTaggar på nodsidan (#772)", () => {
  it("exporteras från nodingången och är samma funktioner som huvudingångens", () => {
    expect(nod.ordnaEfter, "ordnaEfter saknas i ops-framework/node").toBe(huvud.ordnaEfter);
    expect(nod.normaliseraTaggar, "normaliseraTaggar saknas i ops-framework/node").toBe(huvud.normaliseraTaggar);
  });

  it("ordnaEfter lägger korten med en plats först, i den ordningen, sedan resten som de kom", () => {
    const kort = [{ id: "a" }, { id: "b" }, { id: "c" }, { id: "d" }];
    expect(nod.ordnaEfter(kort, ["c", "a"], (k) => k.id).map((k) => k.id)).toEqual(["c", "a", "b", "d"]);
    expect(nod.ordnaEfter(kort, [], (k) => k.id).map((k) => k.id)).toEqual(["a", "b", "c", "d"]);
  });

  it("normaliseraTaggar skriver om till gemener, utan #, utan dubbletter, och NFC först", () => {
    expect(nod.normaliseraTaggar(["#Kvitto", "kvitto", "  Bil   2024 ", "", "BIL 2024"])).toEqual(["kvitto", "bil 2024"]);
    const nfd = "a\u030Ar";
    expect(nfd).not.toBe("år");
    expect(nod.normaliseraTaggar([nfd])).toEqual(["år"]);
    expect(nod.normaliseraTaggar(null)).toEqual([]);
  });
});
