import { describe, expect, it } from "vitest";
import { tolkaTalkPaminnelse } from "../lib/talkpaminnelse.js";
const nu = () => new Date("2026-12-05T13:23:00Z");
describe("dag och tid ur TALK utan server, #1118", () => {
  it.each(["Köpa bröd imorgon klockan 11", "Buy bread tomorrow at 11"])("tolkar nästa dag: %s", text => {
    expect(tolkaTalkPaminnelse(text, nu())).toMatchObject({ datum: "2026-12-06", tid: "11:00" });
  });
  it.each(["Ring på fredag 9", "Call on Friday 9"])("tolkar nästa fredag: %s", text => {
    expect(tolkaTalkPaminnelse(text, nu())).toMatchObject({ datum: "2026-12-11", tid: "09:00" });
  });
  it.each(["Ring om två timmar", "Call in two hours", "Ring om 2 timmar"])("räknar tiden från nu: %s", text => {
    expect(tolkaTalkPaminnelse(text, nu())).toMatchObject({ datum: "2026-12-05", tid: "16:23" });
  });
  it("bevarar orden som rubrik och muterar inte klockan", () => {
    const n=nu(), stamp=n.getTime(); expect(tolkaTalkPaminnelse("Köpa bröd", n)).toEqual({ rubrik: "Köpa bröd", datum: "2026-12-05", tid: "15:00" }); expect(n.getTime()).toBe(stamp);
  });
  it("nästa hela timme går över midnatt", () => {
    expect(tolkaTalkPaminnelse("Ring", new Date("2026-12-31T22:10:00Z"))).toMatchObject({ datum:"2027-01-01",tid:"00:00" });
  });
  it("tolkar minuter också", () => {
    expect(tolkaTalkPaminnelse("Ring imorgon klockan 09:45", nu())).toMatchObject({datum:"2026-12-06",tid:"09:45"});
  });
  it("orimlig tid blir det tydliga förvalet, inte ett annat datum", () => {
    expect(tolkaTalkPaminnelse("Ring klockan 29:99", nu())).toMatchObject({datum:"2026-12-05",tid:"15:00"});
  });
});
