import { act, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RITNINGSSTILAR, SKISS_QA_MEDDELANDE, arRitning, medStil, ritningensStil, tolkaRitning, tolkaSkissRapport } from "../lib/ritning.js";
import { RitningForhandsvisning } from "../components/RitningForhandsvisning.jsx";
import { Skiss, SKISSRAMVERK_COMMIT } from "../vendor/skiss-webb.js";

/**
 * En ritning i Biblioteket (cllp/lifehub.app#989, steg 2). CP 2026-11-30: "Ser jättebra ut. Vi testar och kommer igång", om prototypen där en sida i skissramverkets
 * stil växer fram och stilen byts i en lista. Här ritas en `.skiss.json` i Biblioteket med skissramverkets egen kärna. Att sidan SER rätt ut och att QA:n kör mäts i
 * Chromium; jsdom kör inga skript i rutan.
 */

const SPEC = { profil: "lifehub", yta: "ljus", title: "Prov", pages: [{ title: "Katalogerna", yta: "mork", lede: "Var inloggningen går.", blocks: [{ type: "rows", cols: 2, items: [{ title: "Entra" }, { title: "LDAP" }] }] }] };
const fil = (namn, mime = "application/json") => ({ typ: "fil", fil: { namn, mime, sokvag: "grupper/g/bibliotek/p/x" } });

describe("arRitning och tolkaRitning", () => {
  it("en ritning är en .skiss.json med typen JSON; en vanlig JSON är det inte, inte heller med fältet pages", () => {
    expect(arRitning(fil("inloggning.skiss.json"))).toBe(true);
    expect(arRitning(fil("Inloggning.SKISS.JSON"))).toBe(true);
    expect(arRitning(fil("inloggning.skiss.json", ""))).toBe(true);
    expect(arRitning(fil("data.json"))).toBe(false);
    expect(arRitning(fil("inloggning.skiss.json", "text/plain"))).toBe(false);
    expect(arRitning({ typ: "anteckning" })).toBe(false);
  });
  it("tolkar en spec med sidor, och säger nej med skäl till trasig JSON och fel form", () => {
    expect(tolkaRitning(JSON.stringify(SPEC))).toMatchObject({ ok: true });
    expect(tolkaRitning("{inte json")).toEqual({ ok: false, skal: "json" });
    expect(tolkaRitning("[]")).toEqual({ ok: false, skal: "form" });
    expect(tolkaRitning(JSON.stringify({ pages: [] }))).toEqual({ ok: false, skal: "form" });
    expect(tolkaRitning(JSON.stringify({ pages: ["x"] }))).toEqual({ ok: false, skal: "form" });
  });
});

describe("stilen byts bara i visningen", () => {
  it("förvalet är specens egen stil", () => {
    expect(ritningensStil(SPEC)).toBe("lifehub-ljus");
    expect(ritningensStil({ profil: "lifehub" })).toBe("lifehub-mork");
    expect(ritningensStil({})).toBe("redaktionell");
  });
  it("medStil sätter profil och yta på dokumentet och tar bort sidornas yta, utan att ändra originalet", () => {
    const r = medStil(SPEC, "redaktionell");
    expect(r.profil).toBe("redaktionell");
    expect(r.yta).toBeUndefined();
    expect(r.pages[0].yta).toBeUndefined();
    expect(SPEC.pages[0].yta).toBe("mork");
    expect(medStil(SPEC, "lifehub-mork")).toMatchObject({ profil: "lifehub", yta: "mork" });
  });
  it("varje stil ritar specen med skissramverkets kärna utan fel", () => {
    expect(SKISSRAMVERK_COMMIT).toMatch(/^[0-9a-f]{40}$/);
    for (const s of RITNINGSSTILAR) {
      const html = Skiss.html(medStil(SPEC, s.id), {});
      expect(html).toContain('<section class="page');
      expect(html).toContain(`data-profil="${s.profil}"`);
    }
  });
});

describe("QA-meddelandet från rutan prövas", () => {
  it("bara rätt typ och form, och allt kapas", () => {
    expect(tolkaSkissRapport({ typ: "annat", rapport: [] })).toBeNull();
    expect(tolkaSkissRapport({ typ: SKISS_QA_MEDDELANDE })).toBeNull();
    expect(tolkaSkissRapport(null)).toBeNull();
    const r = tolkaSkissRapport({ typ: SKISS_QA_MEDDELANDE, rapport: [{ sida: 1, fel: ["Klipps: x", 7, "y".repeat(500)] }, { sida: "två", fel: "nej" }] });
    expect(r).toEqual([{ sida: 1, fel: ["Klipps: x", "y".repeat(300)] }, { sida: 2, fel: [] }]);
  });
});

describe("RitningForhandsvisning", () => {
  const hamta = (text) => async () => new Blob([text], { type: "application/json" });
  it("ritar ritningen i den avspärrade rutan, med stilarna och QA-raden, och QA:n visas när rutan svarar", async () => {
    render(<RitningForhandsvisning hamta={hamta(JSON.stringify(SPEC))} sokvag="s" namn="inloggning.skiss.json" />);
    await waitFor(() => expect(document.querySelector('[data-ritning="klar"]')).not.toBeNull());
    expect(screen.getByRole("tab", { name: "LifeHub ljus" }).getAttribute("aria-selected")).toBe("true");
    const ruta = /** @type {HTMLIFrameElement} */ (document.querySelector("[data-html-dokument-ruta]"));
    expect(ruta).not.toBeNull();
    expect(ruta.getAttribute("sandbox")).not.toContain("allow-same-origin");
    expect(ruta.getAttribute("srcdoc")).toContain(SKISS_QA_MEDDELANDE);
    expect(document.querySelector('[data-ritning-qa="kor"]')).not.toBeNull();
    // Rutan svarar med QA:n. jsdom kör inte rutans skript, så provet skickar meddelandet som rutan hade skickat.
    // Skickas tills rutan lyssnar: lyssnaren sätts i en effekt, och i en full svit hinner den ibland inte före första meddelandet (mätt: grön ensam, röd bland 470).
    await waitFor(async () => {
      await act(async () => {
        window.dispatchEvent(new MessageEvent("message", { source: ruta.contentWindow, data: { typ: SKISS_QA_MEDDELANDE, rapport: [{ sida: 1, fel: ["Klipps: Entra"] }] } }));
      });
      expect(document.querySelector('[data-ritning-qa="fel"]')?.textContent).toBe("1 fel att rätta.");
    });
    expect(screen.getByText("Sida 1: Klipps: Entra")).toBeTruthy();
  });
  it("ett meddelande från ett annat fönster räknas inte", async () => {
    render(<RitningForhandsvisning hamta={hamta(JSON.stringify(SPEC))} sokvag="s" namn="r.skiss.json" />);
    await waitFor(() => expect(document.querySelector('[data-ritning="klar"]')).not.toBeNull());
    await act(async () => {
      window.dispatchEvent(new MessageEvent("message", { source: window, data: { typ: SKISS_QA_MEDDELANDE, rapport: [{ sida: 1, fel: ["falskt"] }] } }));
    });
    expect(document.querySelector('[data-ritning-qa="kor"]')).not.toBeNull();
  });
  it("trasig JSON säger det i stället för att rita", async () => {
    render(<RitningForhandsvisning hamta={hamta("{")} sokvag="s" namn="r.skiss.json" />);
    expect(await screen.findByText("Filen är inte giltig JSON, så ritningen kan inte ritas.")).toBeTruthy();
  });
});

describe("ikonerna är Lucides (steg 3c)", () => {
  const hamta = (/** @type {string} */ text) => async () => new Blob([text], { type: "application/json" });
  const MED_IKONER = { title: "Ikoner", pages: [{ title: "Kort", blocks: [{ type: "cards", cols: 2, items: [{ title: "Hem", icon: "house" }, { title: "Okänd", icon: "finns-inte-i-lucide" }] }] }] };
  it("lucideLaddare hämtar en ikon på kebabnamnet, nekar fel form och avslår ett namn som inte finns i Lucide", async () => {
    const { lucideLaddare } = await import("../components/RitningForhandsvisning.jsx");
    expect(typeof lucideLaddare("house")).toBe("function");
    expect(typeof lucideLaddare("arrow-up-right")).toBe("function");
    expect(lucideLaddare("House")).toBeNull();
    expect(lucideLaddare("../house")).toBeNull();
    // Hämtningen ger komponenten. Ett namn som inte finns i Lucide, också ett som finns på Object (constructor), avslås när det hämtas.
    expect((await /** @type {any} */ (lucideLaddare("house"))()).default).toBeTruthy();
    await expect(/** @type {any} */ (lucideLaddare("finns-inte-i-lucide"))()).rejects.toThrow("finns-inte-i-lucide");
    await expect(/** @type {any} */ (lucideLaddare("constructor"))()).rejects.toThrow("constructor");
  });
  it("en ikon som finns ritas in som SVG i rutan, och bara den som saknas står på raden under stilen", async () => {
    const { container } = render(<RitningForhandsvisning hamta={hamta(JSON.stringify(MED_IKONER))} sokvag="s" namn="ikoner.skiss.json" />);
    await waitFor(() => expect(container.querySelector("iframe")?.getAttribute("srcdoc") ?? "").toMatch(/<div class="ic"><svg[^>]*lucide-house/));
    const rad = container.querySelector("[data-ritning-ikoner]");
    expect(rad?.textContent).toContain("finns-inte-i-lucide");
    expect(rad?.textContent).not.toContain("house");
    expect(container.querySelector("iframe")?.getAttribute("srcdoc")).toContain('width="100%"');
  });
});
