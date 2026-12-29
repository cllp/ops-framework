// ⛔ EN KOMPAKT RAD I BIBLIOTEKET (0.165.0). CP 2026-10-31: "html-filernas listning i bibliotek lite ful och rörig".
// Titeln utan filändelse, en grå rad "HTML · 68 kB · 31 okt 10:00" (tidsstämpel sedan 0.194.0, i ord sedan #1840), och ingen "Lägg till tagg" på ett kort utan taggar.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";
import { OpsBibliotek, byggPost } from "../index.js";
import { kortTidpunkt, kortTyp } from "../components/OpsBibliotek.jsx";
import { kortRubrik } from "../lib/bibliotek.js";

const s = { uid: "uid-1", namn: "CP", typ: "manniska", kalla: "bibliotek" };
const tid = new Date(2026, 9, 31, 10).getTime();
const html = (id, rubrik, taggar) => ({ ...byggPost({ groupId: "g", typ: "fil", rubrik, fil: { sokvag: `grupper/g/bibliotek/${id}/${rubrik}`, namn: "sang-v1.html", mime: "text/html", byte: 69632 }, taggar, skapadAv: s, skapad: tid, andrad: tid }), id });

// Klockan är ställd: årtalet och "i går" i en tid i ord beror på dagen (cllp/lifehub.app#1840), och ett prov med riktig klocka blir rött vid årsskiftet.
beforeEach(() => void vi.useFakeTimers({ now: Date.UTC(2026, 11, 29, 11, 0), toFake: ["Date"] }));
afterEach(() => void vi.useRealTimers());

describe("⛔ kompakt rad i Biblioteket", () => {
  it("rubriken tappar filens ändelse bara när rubriken är filens namn", () => {
    expect(kortRubrik({ typ: "fil", rubrik: "sang-v1.html", fil: { namn: "sang-v1.html" } })).toBe("sang-v1");
    expect(kortRubrik({ typ: "fil", rubrik: "Rapport.PDF", fil: { namn: "x.pdf" } })).toBe("Rapport");
    expect(kortRubrik({ typ: "fil", rubrik: "Version 1.2", fil: { namn: "x.pdf" } })).toBe("Version 1.2");
    expect(kortRubrik({ typ: "anteckning", rubrik: "a.html" })).toBe("a.html");
    expect(kortRubrik({ typ: "fil", rubrik: ".html", fil: { namn: ".html" } })).toBe(".html");
  });
  // ⛔ 0.194.0: kortet bär tidsstämpeln och inte bara datumet (CP 2026-11-06: "Även dokument finns bara datum på. Det räcker inte.").
  // I ord sedan cllp/lifehub.app#1840, med klockslaget kvar och årtalet när det inte är i år.
  it("typen är ändelsen för ett dokument och tiden är en tidsstämpel i svensk tid", () => {
    expect(kortTyp({ typ: "fil", fil: { namn: "a.html", mime: "text/html" } })).toBe("HTML");
    expect(kortTidpunkt(Date.UTC(2026, 9, 31, 9, 7))).toBe("31 okt 10:07");
    expect(kortTidpunkt(Date.UTC(2025, 9, 31, 9, 7))).toBe("31 okt 2025 10:07");
    expect(kortTidpunkt(Date.UTC(2026, 9, 31, 9, 7), "en")).toBe("31 Oct 10:07");
    expect(kortTidpunkt(undefined)).toBe("");
  });
  it("kortet är en rad: titel, och HTML · 68 kB · datum; ingen taggrad utan taggar", () => {
    render(<OpsBibliotek poster={[html("a", "sang-v1.html"), html("b", "ide.html", ["musik"])]} jag={{ uid: "uid-1", roll: "admin" }} onOppna={() => {}} onStang={() => {}} onSpara={() => {}} hubHref="/" />);
    const kort = [...document.querySelectorAll("[data-bibliotek-kort]")];
    const a = kort.find((k) => k.textContent?.includes("sang-v1"));
    const b = kort.find((k) => k.textContent?.includes("ide"));
    expect(a?.querySelector("[data-bibliotek-metarad]")?.textContent).toMatch(/^HTML·68 kB·31 okt \d{2}:\d{2}$/);
    expect(a?.textContent).not.toContain(".html");
    expect(a?.querySelector("[data-bibliotek-taggar]")).toBeNull();
    expect(b?.querySelector("[data-bibliotek-taggar]")).not.toBeNull();
  });
});
