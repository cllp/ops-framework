import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { OpsAppShell } from "../components/OpsAppShell.jsx";
import { OpsMeddelanden } from "../components/OpsMeddelanden.jsx";
import { OpsHandelsePanel } from "../components/OpsHandelsePanel.jsx";
import { OpsBibliotek } from "../components/OpsBibliotek.jsx";
import { OpsInstallningar } from "../components/OpsInstallningar.jsx";
import { OpsAgenter } from "../components/OpsAgenter.jsx";
import { OpsBeskrivenApp } from "../components/OpsBeskrivenApp.jsx";
import { OpsGruppSida } from "../components/OpsGruppSida.jsx";
import { OpsCalendar } from "../components/OpsCalendar.jsx";
import { agenterManifest, validateModuler } from "../index.js";
import { createMemorySource } from "../data/adapters.js";
import { createSamtalskalla } from "../data/samtalskalla.js";
import { createBeskrivenAppKalla } from "../data/beskrivenappkalla.js";

/**
 * Detaljläget i varje vy som öppnar en detalj på telefon (cllp/lifehub.app#1473, del av #1468). Ett prov per vy: detaljen registreras när den är öppen
 * (skalets smala rad bär rubriken, bottenraden är borta), vyn ritar ingen egen dubbel "Tillbaka", pilen går tillbaka, och raden släpps när man lämnat
 * detaljen. På dator ändras ingenting: ingen smal rad, och vyns egen "Tillbaka" står kvar.
 */

/** @param {boolean} smal */
function matchMedia(smal) {
  vi.stubGlobal("matchMedia", (/** @type {string} */ q) => ({ matches: smal && q.includes("max-width"), media: q, addEventListener() {}, removeEventListener() {} }));
}
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const FASTA = { idag: { href: "/idag" }, kalender: { href: "/kalender" }, hub: { href: "/verktyg" } };
/** @param {{ children: import("react").ReactNode }} p */
function Skal({ children }) {
  return (
    <OpsAppShell brand="LifeHub" fasta={FASTA} moduler={[]} activeHref="/idag">
      {children}
    </OpsAppShell>
  );
}
const raden = () =>
  waitFor(() => {
    const r = document.querySelector("[data-ops-detaljrad]");
    if (!r) throw new Error("ingen smal rad");
    return /** @type {HTMLElement} */ (r);
  });
const detaljrad = () => /** @type {HTMLElement | null} */ (document.querySelector("[data-ops-detaljrad]"));
const bottenrad = () => document.querySelector("nav[data-ops-bottenrad]");
const tillbaka = () => screen.queryAllByRole("button", { name: /^Tillbaka$/ });

/**
 * Samma tre påståenden för varje vy.
 * @param {{ detalj: (onTillbaka: () => void) => import("react").ReactNode, oversikt: import("react").ReactNode, titel: string, tillbakaEtikett?: string, ar?: () => Promise<void> | void }} v
 */
async function provaVy({ detalj, oversikt, titel, tillbakaEtikett = "Tillbaka", ar }) {
  // Telefon: detaljen registreras, bottenraden är borta, och det finns EN väg tillbaka (skalets).
  matchMedia(true);
  const onTillbaka = vi.fn();
  const ui = render(<Skal>{detalj(onTillbaka)}</Skal>);
  const rad = await raden();
  expect(within(rad).getByText(titel, { selector: "*" })).toBeTruthy();
  expect(bottenrad()).toBeNull();
  const pilar = screen.getAllByRole("button", { name: tillbakaEtikett });
  expect(pilar).toHaveLength(1);
  expect(rad.contains(pilar[0])).toBe(true);
  fireEvent.click(pilar[0]);
  expect(onTillbaka).toHaveBeenCalled();
  // Lämnad: raden släpps och bottenraden kommer tillbaka.
  ui.rerender(<Skal>{oversikt}</Skal>);
  await waitFor(() => expect(detaljrad()).toBeNull());
  expect(bottenrad()).not.toBeNull();
  ui.unmount();
  // Dator: ingen smal rad, bottenraden kvar, och vyns egen väg tillbaka står kvar.
  matchMedia(false);
  render(<Skal>{detalj(vi.fn())}</Skal>);
  await act(async () => {});
  expect(detaljrad()).toBeNull();
  expect(bottenrad()).not.toBeNull();
  void ar;
}

describe("detaljläget i ramverkets vyer (#1473)", () => {
  it("en händelse: titeln i den smala raden och ingen egen Tillbaka, medan rubriken, statusen och pennan står kvar i sidan", async () => {
    const handelse = { id: "h1", titel: "Repetition", status: "pagar", datum: "2026-12-20" };
    matchMedia(true);
    render(
      <Skal>
        <OpsHandelsePanel handelse={handelse} onTillbaka={() => {}} onRedigera={() => {}} statusWords={{ pagar: "Pågår" }} />
      </Skal>,
    );
    const rad = await raden();
    expect(within(rad).getByText("Repetition")).toBeTruthy();
    expect(document.querySelector("[data-handelse-redigera]")).not.toBeNull();
    expect(document.querySelector("[data-handelsestatus]")).not.toBeNull();
    cleanup();
    await provaVy({
      detalj: (onTillbaka) => <OpsHandelsePanel handelse={handelse} onTillbaka={onTillbaka} statusWords={{ pagar: "Pågår" }} />,
      oversikt: <p>Listan</p>,
      titel: "Repetition",
    });
  });

  it("en händelse som laddas eller saknas säger det i den smala raden", async () => {
    matchMedia(true);
    render(
      <Skal>
        <OpsHandelsePanel handelse={null} laddar onTillbaka={() => {}} />
      </Skal>,
    );
    const rad = await raden();
    expect(rad.textContent).toMatch(/Hämtar|Laddar/);
  });

  it("en öppen post i Biblioteket", async () => {
    const post = { id: "p1", typ: "anteckning", rubrik: "Plan", text: "Hej", groupId: "g", skapadAv: { uid: "u1", namn: "Kim" }, skapad: 1, andrad: 1 };
    await provaVy({
      detalj: (onStang) => <OpsBibliotek poster={[post]} vald={post} jag={{ uid: "u1", roll: "medlem" }} onOppna={() => {}} onStang={onStang} onSkapa={() => {}} onSpara={() => {}} hubHref="/hub" />,
      oversikt: <OpsBibliotek poster={[post]} jag={{ uid: "u1", roll: "medlem" }} onOppna={() => {}} onStang={() => {}} onSkapa={() => {}} onSpara={() => {}} hubHref="/hub" />,
      titel: "Plan",
    });
  });

  it("en inställningars undersida", async () => {
    const sektioner = [
      { id: "gruppen", rubrik: "Gruppen", sammanfattning: "Namn", innehall: <p>Formuläret</p> },
      { id: "medlemmar", rubrik: "Medlemmar", innehall: <p>Listan</p> },
    ];
    await provaVy({
      detalj: (onValj) => <OpsInstallningar sektioner={sektioner} vald="medlemmar" onValj={onValj} />,
      oversikt: <OpsInstallningar sektioner={sektioner} vald={null} onValj={() => {}} />,
      titel: "Medlemmar",
    });
  });

  it("ett avsnitt i en agents inställningar", async () => {
    const modul = validateModuler([agenterManifest()])[0];
    const granser = { namn: 40, beskrivning: 200, roll: 120, instruktioner: 4000, minne: 500, skillNamn: 80, skillBeskrivning: 300, skillText: 12000 };
    const agenter = [{ id: "ops", namn: "Ops", status: "aktiv" }];
    const ritaAgent = (/** @type {string} */ href, /** @type {() => void} */ onNavigate) => (
      <OpsAgenter modul={modul} activeHref={href} hubHref="/hub" onNavigate={onNavigate} ram={{ farAndra: true }} agenter={agenter} granser={granser} />
    );
    await provaVy({
      detalj: (onNavigate) => ritaAgent("/agenter?agent=ops&lage=installningar&avsnitt=kan", onNavigate),
      oversikt: ritaAgent("/agenter?agent=ops&lage=installningar", () => {}),
      titel: "Vad den kan",
    });
  });

  it("en öppen rad i en beskriven app", async () => {
    const besk = {
      format: 1,
      id: "utlaning",
      namn: "Utlåning",
      ikon: "book",
      beskrivning: "Vad som är utlånat.",
      listor: [{ id: "saker", namn: "Saker", falt: [{ id: "namn", namn: "Sak", typ: "text", krav: true }], rubrikfalt: "namn" }],
    };
    const kalla = createBeskrivenAppKalla({ source: createMemorySource({ appdata: [] }), collection: "appdata", groupId: "g", beskrivning: besk, skapare: () => ({ uid: "u1", namn: "Kim", typ: "manniska", kalla: "appar" }) });
    matchMedia(true);
    render(
      <Skal>
        <OpsBeskrivenApp beskrivning={besk} kalla={kalla} jag={{ uid: "u1", roll: "medlem" }} medlemmar={[{ userId: "u1", namn: "Kim", typ: "person", status: "aktiv" }]} />
      </Skal>,
    );
    // Listan är översikten: ingen detalj. "Ny" öppnar en rad.
    await screen.findAllByText(/Saker/);
    expect(detaljrad()).toBeNull();
    fireEvent.click(await screen.findByRole("button", { name: /Ny|Lägg till/ }));
    const rad = await raden();
    expect(rad.textContent).toContain("Saker");
    expect(tillbaka()).toHaveLength(1);
    fireEvent.click(within(rad).getByRole("button", { name: "Tillbaka" }));
    await waitFor(() => expect(detaljrad()).toBeNull());
  });

  it("en gruppsida", async () => {
    const grupp = { id: "g", namn: "Alfa AB", roll: "agare" };
    await provaVy({
      detalj: (onTillbaka) => <OpsGruppSida grupp={grupp} medlemmar={[]} onTillbaka={onTillbaka} />,
      oversikt: <p>Grupperna</p>,
      titel: "Alfa AB",
    });
  });

  it("kalenderns dag: en vald dag är detaljen, och Tillbaka rensar urvalet", async () => {
    matchMedia(true);
    const entries = [
      { id: "p1", title: "Möte", date: "2026-10-12", status: "oppet" },
      { id: "p2", title: "Middag", date: "2026-10-12", status: "oppet" },
    ];
    render(
      <Skal>
        <OpsCalendar entries={entries} ariaLabel="Kalender" today={new Date(2026, 9, 5)} statusWords={{ oppet: "Öppet" }} />
      </Skal>,
    );
    expect(detaljrad()).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "12, 2 poster" }));
    const rad = await raden();
    expect(rad.textContent).toContain("2 poster");
    expect(bottenrad()).toBeNull();
    fireEvent.click(within(rad).getByRole("button", { name: "Tillbaka" }));
    await waitFor(() => expect(detaljrad()).toBeNull());
    expect(bottenrad()).not.toBeNull();
    expect(document.querySelector("[data-dagpanel]")).toBeNull();
  });

  it("kalendern på dator: en vald dag ändrar inte skalet", async () => {
    matchMedia(false);
    render(
      <Skal>
        <OpsCalendar entries={[{ id: "p1", title: "Möte", date: "2026-10-12", status: "oppet" }]} ariaLabel="Kalender" today={new Date(2026, 9, 5)} statusWords={{ oppet: "Öppet" }} />
      </Skal>,
    );
    fireEvent.click(screen.getByRole("button", { name: /^12, 1 post/ }));
    await act(async () => {});
    expect(document.querySelector("[data-dagpanel]")).not.toBeNull();
    expect(detaljrad()).toBeNull();
    expect(bottenrad()).not.toBeNull();
  });
});

const MEDLEMMAR = [
  { userId: "anna", namn: "Anna Ek", typ: "person", status: "aktiv" },
  { userId: "bo", namn: "Bo Lind", typ: "person", status: "aktiv" },
  { userId: "ops", namn: "Hugo", typ: "agent", status: "aktiv" },
];

async function underlag() {
  const kalla = createMemorySource({});
  let t = new Date(2026, 9, 14, 9, 0).getTime();
  const s = /** @type {any} */ (createSamtalskalla({ kalla, amnen: true, klocka: () => (t += 60000) }));
  const g = await s.oppnaGrupp({ groupId: "g", uid: "anna" });
  await s.skicka(g.id, { text: "Hej gruppen", av: "bo" });
  const moms = await s.oppnaAmne({ groupId: "g", uid: "anna", agent: "ops", text: "Hur ligger momsen till?" });
  await kalla.update("samtal", moms.samtal.id, { rubrik: "Momsen för augusti" });
  const p = await s.oppnaPrivat({ groupId: "g", uid: "anna", annan: "bo" });
  await s.skicka(p.id, { text: "Lunch?", av: "bo" });
  return { s, moms: moms.samtal, p, g };
}

describe("detaljläget i chattarna (#1473)", () => {
  /** @param {any} s @param {Record<string, any>} p */
  const chatt = (s, p) => (
    <Skal>
      <OpsMeddelanden kalla={s} uid="anna" groupId="g" gruppNamn="Alfa AB" medlemmar={MEDLEMMAR} {...p} />
    </Skal>
  );

  it("det privata samtalet med en agent: ett öppet ämne är en detalj med sök och Mer, Arkivera står i Mer (#1742), och pilen går till agentens lista", async () => {
    matchMedia(true);
    const { s, moms } = await underlag();
    const onValj = vi.fn();
    render(chatt(s, { valt: moms.id, valtAgent: "ops", onValj }));
    const rad = await raden();
    await waitFor(() => expect(within(/** @type {HTMLElement} */ (detaljrad())).getByText("Momsen för augusti")).toBeTruthy());
    expect(within(rad).getByText(/Hugo, /)).toBeTruthy();
    expect(within(rad).getByRole("button", { name: "Sök i samtalet" })).toBeTruthy();
    expect(bottenrad()).toBeNull();
    fireEvent.click(within(rad).getByRole("button", { name: "Mer" }));
    expect(await screen.findByRole("menuitem", { name: "Arkivera" })).toBeTruthy();
    fireEvent.keyDown(screen.getByRole("menu"), { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    // Ingen egen rubrikrad och ingen egen "Tillbaka till agenten": skalets rad har tagit över.
    expect(document.querySelector("[data-ops-samtal] header")).toBeNull();
    expect(document.querySelector("[data-tillbaka-agent]")).toBeNull();
    expect(screen.getAllByRole("button", { name: "Tillbaka" })).toHaveLength(1);
    expect(screen.getByRole("textbox", { name: "Skriv ett meddelande" })).toBeTruthy();
    fireEvent.click(within(rad).getByRole("button", { name: "Tillbaka" }));
    expect(onValj).toHaveBeenLastCalledWith(null, { agent: "ops" });
  });

  it("det privata samtalet med en agent på dator är som förut", async () => {
    matchMedia(false);
    const { s, moms } = await underlag();
    render(chatt(s, { valt: moms.id, valtAgent: "ops" }));
    await screen.findByRole("textbox", { name: "Skriv ett meddelande" });
    expect(detaljrad()).toBeNull();
    expect(document.querySelector("[data-tillbaka-agent]")).not.toBeNull();
    expect(document.querySelector("[data-amnesrubrik]")?.textContent).toBe("Momsen för augusti");
    expect(bottenrad()).not.toBeNull();
  });

  it("agentens lista med Nytt samtal är en detalj, och pilen går tillbaka till inkorgen", async () => {
    matchMedia(true);
    const { s } = await underlag();
    const onValj = vi.fn();
    render(chatt(s, { valtAgent: "ops", onValj }));
    const rad = await raden();
    expect(within(rad).getByText("Hugo")).toBeTruthy();
    await screen.findByRole("button", { name: "Nytt samtal" });
    expect(document.querySelector("[data-agentens-samtal] header")).toBeNull();
    expect(screen.getAllByRole("button", { name: "Tillbaka" })).toHaveLength(1);
    expect(bottenrad()).toBeNull();
    fireEvent.click(within(rad).getByRole("button", { name: "Tillbaka" }));
    expect(/** @type {any} */ (onValj.mock.lastCall)[0]).toBeNull();
  });

  it("agentens lista på dator är som förut", async () => {
    matchMedia(false);
    const { s } = await underlag();
    render(chatt(s, { valtAgent: "ops" }));
    await screen.findByRole("button", { name: "Nytt samtal" });
    expect(detaljrad()).toBeNull();
    expect(document.querySelector("[data-agentens-samtal] header")).not.toBeNull();
  });

  it("ett nytt samtal med agenten är en detalj med bara sök, och pilen går till agentens lista", async () => {
    matchMedia(true);
    const { s } = await underlag();
    const onValj = vi.fn();
    render(chatt(s, { nytt: "agent", valtAgent: "ops", onValj }));
    const rad = await raden();
    expect(within(rad).getByText("Nytt samtal")).toBeTruthy();
    expect(within(rad).queryByRole("button", { name: "Arkivera" })).toBeNull();
    expect(within(rad).getByRole("button", { name: "Sök i samtalet" })).toBeTruthy();
    expect(document.querySelector("[data-tillbaka-agent]")).toBeNull();
    fireEvent.click(within(rad).getByRole("button", { name: "Tillbaka" }));
    expect(onValj).toHaveBeenLastCalledWith(null, { agent: "ops" });
  });

  it("läget Nytt meddelande är en detalj, och pilen går tillbaka till inkorgen", async () => {
    matchMedia(true);
    const { s } = await underlag();
    const onValj = vi.fn();
    render(chatt(s, { nytt: true, onValj }));
    const rad = await raden();
    expect(document.querySelector("[data-ops-nytt] header")).toBeNull();
    expect(screen.getAllByRole("button", { name: "Tillbaka" })).toHaveLength(1);
    fireEvent.click(within(rad).getByRole("button", { name: "Tillbaka" }));
    expect(/** @type {any} */ (onValj.mock.lastCall)[0]).toBeNull();
  });

  it("direktmeddelandet mellan två personer är en detalj, och släpps när man går tillbaka till listan", async () => {
    matchMedia(true);
    const { s, p } = await underlag();
    const ui = render(chatt(s, { valt: p.id }));
    const rad = await raden();
    expect(within(rad).getByText("Bo Lind")).toBeTruthy();
    expect(bottenrad()).toBeNull();
    ui.rerender(chatt(s, { valt: null }));
    await waitFor(() => expect(detaljrad()).toBeNull());
    expect(bottenrad()).not.toBeNull();
  });

  it("gruppchatten är en detalj med sök, och information står direkt i raden när Mer inte hade haft något annat (#1742)", async () => {
    matchMedia(true);
    const { s, g } = await underlag();
    render(chatt(s, { valt: g.id }));
    const rad = await raden();
    expect(within(rad).getByRole("button", { name: "Sök i samtalet" })).toBeTruthy();
    expect(within(rad).getByRole("button", { name: "Chattinfo" })).toBeTruthy();
  });
});
