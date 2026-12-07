import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { SKISS_QA_MEDDELANDE } from "../lib/ritning.js";
import { RITNING_MIME, byggPost } from "../lib/bibliotek.js";
import { RitningForhandsvisning } from "../components/RitningForhandsvisning.jsx";
import { OpsBibliotek } from "../components/OpsBibliotek.jsx";

/*
 * QA-rapporten får en väg ut ur webbläsaren (cllp/lifehub.app#989, steg 3c, "QA-rapporten på versionen"). Appens callable `sparaRitningskontroll` sparar den på
 * ritningens nuvarande version, så att agenten kan läsa den. Här prövas ramverkets halva: när visningen lämnar rapporten (`onKontroll`), och att Biblioteket ger den
 * vidare med postens id, version och fil (`sparaRitningskontroll`), bara för den nuvarande versionen.
 *
 * jsdom kör inte rutans skript, så provet skickar meddelandet som rutan hade skickat, från rutans eget fönster.
 *
 * ⛔ EN IKON SOM ALDRIG BLIR LÄST: Lucides `House` ritas här som ingenting, så att `IkonKalla` inte hittar någon SVG att läsa och namnet står kvar i `attLasa`.
 * Annars är väntan på ikonerna för kort för att ett prov ska kunna hålla den, och ett prov som tävlar mot en hämtning är ingen mätning (regel 14).
 */
vi.mock("lucide-react", async (importOriginal) => {
  const m = /** @type {Record<string, any>} */ (await importOriginal());
  return { ...m, icons: { ...m.icons, House: () => null } };
});

const SPEC = { profil: "lifehub", yta: "ljus", title: "Prov", pages: [{ title: "Katalogerna", blocks: [{ type: "rows", cols: 2, items: [{ title: "Entra" }, { title: "LDAP" }] }] }] };
const MED_IKON = { ...SPEC, pages: [{ title: "Kort", blocks: [{ type: "cards", cols: 2, items: [{ title: "Hem", icon: "house" }, { title: "Stjärna", icon: "star" }] }] }] };
const TRASIG = { ...SPEC, pages: [{ title: "Trasig", blocks: [{ type: "finns-inte" }] }] };
const RAPPORT = [{ sida: 1, fel: ["Klipps: Entra"] }];
const ANNAN = [{ sida: 1, fel: ["Klipps: LDAP"] }];
const hamta = (/** @type {unknown} */ spec) => async () => new Blob([JSON.stringify(spec)], { type: "application/json" });

/**
 * Skickar rapporten från rutan tills visningen har tagit emot den: lyssnaren sätts i en effekt, och raden ovanför rutan visar rapporten när den kommit fram.
 * Samma mönster som `ritning-989.test.jsx` (mätt där: grön ensam, röd bland 470 utan omsändningen).
 * @param {Element} rot @param {{ sida: number, fel: string[] }[]} rapport
 */
async function skicka(rot, rapport) {
  const text = `${rapport.reduce((n, r) => n + r.fel.length, 0)} fel att rätta.`;
  await waitFor(async () => {
    const ruta = /** @type {HTMLIFrameElement | null} */ (rot.querySelector("[data-html-dokument-ruta]"));
    expect(ruta).not.toBeNull();
    await act(async () => {
      window.dispatchEvent(new MessageEvent("message", { source: /** @type {HTMLIFrameElement} */ (ruta).contentWindow, data: { typ: SKISS_QA_MEDDELANDE, rapport } }));
    });
    expect(rot.querySelector('[data-ritning-qa="fel"]')?.textContent).toBe(text);
    expect(rot.textContent).toContain(`Sida 1: ${rapport[0].fel[0]}`);
  });
}

const klar = () => waitFor(() => expect(document.querySelector('[data-ritning="klar"]')).not.toBeNull());

describe("onKontroll på ritningens visning", () => {
  it("ges rapporten när stilen är specens, ritningen ritades utan fel och alla ikoner är lästa", async () => {
    const onKontroll = vi.fn();
    render(<RitningForhandsvisning hamta={hamta(SPEC)} sokvag="v2" namn="r.skiss.json" onKontroll={onKontroll} />);
    await klar();
    await skicka(document.body, RAPPORT);
    expect(onKontroll).toHaveBeenCalledTimes(1);
    expect(onKontroll).toHaveBeenCalledWith(RAPPORT);
  });

  it("ges rapporten också när ritningens ikoner har lästs in (Lucides star)", async () => {
    const onKontroll = vi.fn();
    const spec = { ...SPEC, pages: [{ title: "Kort", blocks: [{ type: "cards", cols: 1, items: [{ title: "Stjärna", icon: "star" }] }] }] };
    render(<RitningForhandsvisning hamta={hamta(spec)} sokvag="v2" namn="r.skiss.json" onKontroll={onKontroll} />);
    await waitFor(() => expect(document.querySelector("iframe")?.getAttribute("srcdoc") ?? "").toMatch(/lucide-star/));
    await skicka(document.body, RAPPORT);
    expect(onKontroll).toHaveBeenCalledTimes(1);
  });

  it("ges inte rapporten när en annan stil än specens visas", async () => {
    const onKontroll = vi.fn();
    render(<RitningForhandsvisning hamta={hamta(SPEC)} sokvag="v2" namn="r.skiss.json" onKontroll={onKontroll} />);
    await klar();
    fireEvent.click(screen.getByRole("tab", { name: "Redaktionell" }));
    await waitFor(() => expect(screen.getByRole("tab", { name: "Redaktionell" }).getAttribute("aria-selected")).toBe("true"));
    await skicka(document.body, RAPPORT);
    expect(onKontroll).not.toHaveBeenCalled();
  });

  it("ges inte rapporten medan en ikon inte är läst", async () => {
    const onKontroll = vi.fn();
    render(<RitningForhandsvisning hamta={hamta(MED_IKON)} sokvag="v2" namn="r.skiss.json" onKontroll={onKontroll} />);
    // Stjärnan är läst och ritad, huset står kvar oläst (se mocken överst).
    await waitFor(() => expect(document.querySelector("iframe")?.getAttribute("srcdoc") ?? "").toMatch(/lucide-star/));
    await skicka(document.body, RAPPORT);
    expect(onKontroll).not.toHaveBeenCalled();
  });

  it("ges ingen rapport när ritningen inte gick att rita: då finns ingen ruta som kan svara", async () => {
    const onKontroll = vi.fn();
    render(<RitningForhandsvisning hamta={hamta(TRASIG)} sokvag="v2" namn="r.skiss.json" onKontroll={onKontroll} />);
    expect(await screen.findByText(/Ritningen gick inte att rita: Okänd komponent: finns-inte/)).toBeTruthy();
    expect(document.querySelector("[data-html-dokument-ruta]")).toBeNull();
    expect(onKontroll).not.toHaveBeenCalled();
  });

  it("ges samma rapport för samma fil en gång, också efter en omritning; en ny rapport eller en ny fil ges igen", async () => {
    const onKontroll = vi.fn();
    const { rerender } = render(<RitningForhandsvisning hamta={hamta(SPEC)} sokvag="v2" namn="r.skiss.json" onKontroll={onKontroll} />);
    await klar();
    await skicka(document.body, RAPPORT);
    await skicka(document.body, RAPPORT);
    expect(onKontroll).toHaveBeenCalledTimes(1);
    // Stilen fram och tillbaka ritar om dokumentet, och QA:n svarar på nytt med samma rapport.
    fireEvent.click(screen.getByRole("tab", { name: "Redaktionell" }));
    await waitFor(() => expect(document.querySelector('[data-ritning-qa="kor"]')).not.toBeNull());
    fireEvent.click(screen.getByRole("tab", { name: "LifeHub ljus" }));
    await waitFor(() => expect(screen.getByRole("tab", { name: "LifeHub ljus" }).getAttribute("aria-selected")).toBe("true"));
    await skicka(document.body, RAPPORT);
    expect(onKontroll).toHaveBeenCalledTimes(1);
    // En annan rapport för samma fil är ett nytt svar.
    await skicka(document.body, ANNAN);
    expect(onKontroll).toHaveBeenCalledTimes(2);
    expect(onKontroll).toHaveBeenLastCalledWith(ANNAN);
    // En ny version är en ny fil, och samma rapport gäller den.
    rerender(<RitningForhandsvisning hamta={hamta(SPEC)} sokvag="v3" namn="r.skiss.json" onKontroll={onKontroll} />);
    await waitFor(() => expect(document.querySelector('[data-ritning-qa="kor"]')).not.toBeNull());
    await skicka(document.body, ANNAN);
    expect(onKontroll).toHaveBeenCalledTimes(3);
  });
});

const tid = 1_700_000_000_000;
const KIM = { uid: "uid-1", namn: "Kim", typ: "manniska", kalla: "bibliotek" };
const PLATS = "cps-ab";
const SOKVAG = `grupper/${PLATS}/bibliotek/r1/v2-abc-inloggning.skiss.json`;
const ritning = (/** @type {string} */ mime = RITNING_MIME) => ({
  ...byggPost({ groupId: PLATS, typ: "fil", rubrik: "Inloggning", fil: { sokvag: SOKVAG, namn: "inloggning.skiss.json", mime, byte: 20, klar: true }, skapadAv: KIM, skapad: tid, andrad: tid }),
  version: { nr: 2, av: KIM, tid: tid + 10_000 },
  id: "r1",
});
const versioner = async () => ({
  nuvarande: 2,
  versioner: [
    { nr: 2, nuvarande: true, fil: { sokvag: SOKVAG }, av: KIM, tid: tid + 10_000, saknas: false },
    { nr: 1, nuvarande: false, fil: { sokvag: "x1" }, av: KIM, tid, saknas: false },
  ],
  saknas: [],
});

/** @param {Record<string, any>} post @param {Record<string, any>} extra */
function bibliotek(post, extra) {
  return render(
    createElement(OpsBibliotek, {
      poster: [post],
      jag: { uid: "uid-1", roll: "medlem" },
      vald: post,
      onOppna: () => {},
      onStang: () => {},
      onSpara: () => {},
      hubHref: "/hub",
      filUrl: () => "https://lagring.example/fil",
      hamtaFil: hamta(SPEC),
      ...extra,
    }),
  );
}

describe("sparaRitningskontroll på OpsBibliotek", () => {
  it("ges postens id, den nuvarande versionens nummer och fil och rapporten; en äldre version i historiken ger ingenting", async () => {
    const spara = vi.fn(async () => ({ ok: true }));
    bibliotek(ritning(), { sparaRitningskontroll: spara, htmlVersioner: versioner, hamtaHtmlVersion: async () => JSON.stringify(SPEC) });
    await klar();
    // Den äldre versionen öppnas i versionsraden och svarar med sin rapport.
    fireEvent.click(await screen.findByText("Versioner"));
    await screen.findByLabelText("Versioner", { selector: "ul" });
    fireEvent.click(screen.getByRole("button", { name: "Öppna version 1" }));
    await waitFor(() => expect(document.querySelector("[data-html-versioner-oppen] [data-html-dokument-ruta]")).not.toBeNull());
    await skicka(/** @type {Element} */ (document.querySelector("[data-html-versioner-oppen]")), RAPPORT);
    expect(spara).not.toHaveBeenCalled();
    // Den nuvarande versionens ruta svarar.
    const nuvarande = /** @type {Element} */ (document.querySelector('[data-bibliotek-fil] > [data-ritning="klar"]')?.parentElement);
    expect(nuvarande).toBeTruthy();
    await skicka(nuvarande, RAPPORT);
    expect(spara).toHaveBeenCalledTimes(1);
    expect(spara).toHaveBeenCalledWith({ postId: "r1", nr: 2, sokvag: SOKVAG, rapport: RAPPORT });
  });

  it("en ritning från före versionerna (application/json) har ingen version att spara på, och propen anropas inte", async () => {
    const spara = vi.fn(async () => ({ ok: true }));
    // Ett fel som kastas i rutans lyssnare (till exempel `nuvarandeVersion` för en post utan versioner) syns bara som ett fel på fönstret.
    /** @type {unknown[]} */
    const fel = [];
    const ta = (/** @type {ErrorEvent} */ e) => fel.push(e.error);
    window.addEventListener("error", ta);
    bibliotek(ritning("application/json"), { sparaRitningskontroll: spara });
    await klar();
    await skicka(document.body, RAPPORT);
    window.removeEventListener("error", ta);
    expect(spara).not.toHaveBeenCalled();
    expect(fel).toEqual([]);
  });

  it("ett avslag från propen visas inte för användaren", async () => {
    const spara = vi.fn(() => {
      const p = Promise.reject(new Error("nekad av servern"));
      // Appen loggar sitt eget avslag; här fångas det så att provkörningen inte ser ett ohanterat avslag.
      p.catch(() => {});
      return p;
    });
    bibliotek(ritning(), { sparaRitningskontroll: spara });
    await klar();
    await skicka(document.body, RAPPORT);
    expect(spara).toHaveBeenCalledTimes(1);
    expect(document.body.textContent).not.toContain("nekad av servern");
    expect(screen.queryAllByRole("alert")).toHaveLength(0);
  });
});
