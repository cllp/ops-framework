import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import fs from "node:fs";
import path from "node:path";
import { OpsAgentMarke, AGENTMARKE_STORLEKAR } from "../components/OpsAgentMarke.jsx";
import { OpsAgentUtseendeValjare } from "../components/OpsAgentUtseendeValjare.jsx";
import { OpsIdentity } from "../components/OpsIdentity.jsx";
import { OpsMedlemsrad } from "../components/OpsMedlemsrad.jsx";
import { OpsMedlemmar } from "../components/OpsMedlemmar.jsx";
import { OpsGruppSida } from "../components/OpsGruppSida.jsx";
import { OpsMottagare } from "../components/OpsMottagare.jsx";
import { OpsOmrostningAnsikten } from "../components/OpsOmrostning.jsx";
import { OpsSvar } from "../components/OpsSvar.jsx";
import { OpsChattinfo, CHATTINFO_TEXTER } from "../components/OpsChattinfo.jsx";
import { OpsKommentarer } from "../components/OpsKommentarer.jsx";
import { Meddelanderader, OpsMeddelanden } from "../components/OpsMeddelanden.jsx";
import { OpsDeltagande } from "../components/OpsDeltagande.jsx";
import { OpsGruppanel } from "../components/OpsGruppanel.jsx";
import { OpsAgenter } from "../components/OpsAgenter.jsx";
import { agenterManifest } from "../lib/agenterManifest.js";
import { validateModuler } from "../lib/modul.js";
import { createMemorySource } from "../data/adapters.js";
import { createSamtalskalla } from "../data/samtalskalla.js";
import { AGENT_FARGER, AGENT_IKONER, agentutseende, ritasRadenSomAgent } from "../lib/agentutseende.js";
import { AGENTIKONER } from "../components/agentikonkatalog.jsx";
import * as nod from "../node/index.js";
import { agentMedlemskap, byggMedlemskap } from "../lib/grupp.js";
import { medlemsinfo } from "../lib/gruppmedlemmar.js";

/** Agenternas märke med antenn, ikon och färg (cllp/lifehub.app#1633). */

const UT = { ikon: "rocket", farg: "lila" };
const marken = () => /** @type {HTMLElement[]} */ ([...document.querySelectorAll("[data-agentmarke]")]);
/** Ett märke är helt bara med antenn. Alla ytprov går genom den här. */
const ettMarke = (ikon = "rocket", farg = "lila") => {
  const m = marken();
  expect(m.length).toBeGreaterThan(0);
  expect(m[0].querySelector("[data-agentantenn]")).toBeTruthy();
  expect(m[0].getAttribute("data-agent-farg")).toBe(farg);
  return waitFor(() => expect(m[0].getAttribute("data-agent-ikon")).toBe(ikon));
};

describe("kontraktet", () => {
  it("24 ikoner och 8 färger, och katalogen har en ritning för varje nyckel", () => {
    expect(AGENT_IKONER).toHaveLength(24);
    expect(new Set(AGENT_IKONER).size).toBe(24);
    expect(AGENT_FARGER).toEqual(["gron", "bla", "rosa", "orange", "sand", "turkos", "lila", "gra"]);
    expect(Object.keys(AGENTIKONER).sort()).toEqual([...AGENT_IKONER].sort());
  });

  it("⛔ saknat och okänt värde ger förvalet, aldrig ett kast", () => {
    for (const v of [undefined, null, "", 4, [], {}, { ikon: "drake", farg: "svart" }, { ikon: 1, farg: {} }, { ikon: "toString", farg: "__proto__" }]) {
      expect(agentutseende(v)).toEqual({ ikon: null, farg: "gra" });
    }
    expect(agentutseende({ ikon: "cat", farg: "svart" })).toEqual({ ikon: "cat", farg: "gra" });
    expect(agentutseende({ ikon: "drake", farg: "rosa" })).toEqual({ ikon: null, farg: "rosa" });
  });

  it("medlemskapet bär utseendet, bara på en agent, och medlemsinfo lämnar det vidare", () => {
    const rad = byggMedlemskap({ userId: "agent_k1", groupId: "g", roll: "medlem", typ: "agent", namn: "Kalle", utseende: UT });
    expect(rad.utseende).toEqual(UT);
    expect(medlemsinfo([rad]).agenter[0].utseende).toEqual(UT);
    expect("utseende" in agentMedlemskap("g")).toBe(false);
    expect(() => byggMedlemskap({ userId: "bo", groupId: "g", roll: "medlem", typ: "person", utseende: UT })).toThrow(/bara för en agent/);
    expect(() => byggMedlemskap({ userId: "agent_k1", groupId: "g", roll: "medlem", typ: "agent", utseende: "rocket" })).toThrow(/ikon/);
  });
});

describe("OpsAgentMarke", () => {
  it("antennen finns i varje storlek, också för förvalet, och yttermåttet är sidan", () => {
    for (const [size, px] of Object.entries(AGENTMARKE_STORLEKAR)) {
      const { container, unmount } = render(<OpsAgentMarke name="Kalle" size={/** @type {any} */ (size)} />);
      const m = /** @type {HTMLElement} */ (container.querySelector("[data-agentmarke]"));
      expect(m.style.width).toBe(`${px}px`);
      expect(m.style.height).toBe(`${px}px`);
      expect(m.querySelector("[data-agentantenn]")).toBeTruthy();
      expect(m.getAttribute("data-agent-ikon")).toBe("bot");
      expect(m.getAttribute("data-agent-farg")).toBe("gra");
      expect(m.querySelector("[data-agentplatta] svg")).toBeTruthy();
      unmount();
    }
  });

  it("⛔ det finns ingen prop som stänger av antennen", () => {
    render(<OpsAgentMarke name="Kalle" {...{ antenn: false, utanAntenn: true }} />);
    expect(document.querySelector("[data-agentantenn]")).toBeTruthy();
  });

  it("namnet läses upp, okänd ikon ger förvalet och vald ikon laddas in", async () => {
    render(<OpsAgentMarke name="Kalle" utseende={/** @type {any} */ ({ ikon: "drake", farg: "bla" })} />);
    expect(screen.getByRole("img", { name: "Kalle" }).getAttribute("data-agent-ikon")).toBe("bot");
    const { container } = render(<OpsAgentMarke name="Lo" utseende={UT} />);
    await waitFor(() => expect(container.querySelector("[data-agentmarke]")?.getAttribute("data-agent-ikon")).toBe("rocket"));
    expect(container.querySelector("[data-agentplatta] .lucide-rocket")).toBeTruthy();
  });
});

const LOGGA = "data:image/png;base64,iVBORw0KGgo=";
/** De tre fallen på en medlemsrad: vald ikon och färg, egen bild, inget alls. */
const FALL = [
  { namn: "vald ikon och färg", rad: { utseende: UT }, ikon: "rocket", farg: "lila", bild: null },
  { namn: "egen bild", rad: { bild: LOGGA }, ikon: "bot", farg: "gra", bild: LOGGA },
  { namn: "inget alls", rad: {}, ikon: "bot", farg: "gra", bild: null },
];
/** Varje yta, ritad med en agent (`a`) på raden. Ger elementet att söka märket i. */
const YTOR = /** @type {Array<[string, (a: Record<string, any>) => Promise<ParentNode>]>} */ ([
  ["OpsIdentity", async (a) => render(<OpsIdentity name="Kalle" seed="agent_k1" imageUrl={a.bild} agent utseende={a.utseende} />).container],
  ["OpsMedlemsrad", async (a) => render(<OpsMedlemsrad name="Kalle" seed="agent_k1" imageUrl={a.bild} agent utseende={a.utseende} />).container],
  ["OpsMedlemmar", async (a) => render(<OpsMedlemmar medlemmar={[{ medlemskap: byggMedlemskap({ userId: "agent_k1", groupId: "g", roll: "medlem", typ: "agent", namn: "Kalle", ...a }) }]} migUid="anna" />).container],
  ["OpsGruppSida ur medlemsinfo", async (a) => render(<OpsGruppSida grupp={{ id: "g", namn: "Gruppen" }} agenter={medlemsinfo([byggMedlemskap({ userId: "agent_k1", groupId: "g", roll: "medlem", typ: "agent", namn: "Kalle", ...a })]).agenter} />).container],
  ["OpsMottagare", async (a) => render(<OpsMottagare lage="person" medlemmar={[{ ...agentMedlemskap("g"), ...a }]} uid="anna" value={null} onChange={() => {}} />).container],
  ["OpsChattinfo", async (a) => render(<OpsChattinfo medlemmar={[{ userId: "agent_k1", namn: "Kalle", typ: "agent", ...a }]} namnFor={(u) => u} onStang={() => {}} texter={CHATTINFO_TEXTER} groupId="g" />).container],
  ["OpsOmrostningAnsikten", async (a) => render(<OpsOmrostningAnsikten roster={["agent_k1"]} namnFor={(u) => u} bildFor={() => a.bild} agentFor={() => ({ utseende: a.utseende })} />).container],
  ["OpsSvar", async (a) => render(<OpsSvar svar={[]} medlemmar={[{ uid: "agent_k1", namn: "Kalle", typ: "agent", ...a }]} uid="anna" onSvara={async () => {}} />).container],
  ["OpsGruppanel", async (a) => render(<OpsGruppanel grupper={[{ id: "g", namn: "Bolaget", avatarer: [{ id: "agent_k1", namn: "Kalle", typ: "agent", ...a }] }]} aktiv="g" onValj={() => {}} />).container.querySelector("[data-avatarer], ul") ?? document.body],
  [
    "OpsDeltagande",
    async (a) => {
      render(<OpsDeltagande handelse={{ datum: "2026-12-01", tid: "18:00", slutTid: "20:00" }} personer={[{ id: "agent_k1", namn: "Kalle", typ: "agent", ...a }]} rader={[]} kanRapportera onSpara={async () => {}} nu="2026-12-01T20:30" />);
      fireEvent.click(screen.getByRole("button", { name: "Vilka var med?" }));
      return screen.getByRole("dialog");
    },
  ],
  [
    "OpsAgenter",
    async (a) => render(<OpsAgenter modul={validateModuler([agenterManifest()])[0]} activeHref="/agenter" hubHref="/hub" ram={{ farAndra: true }} agenter={[{ id: "agent_k1", namn: "Kalle", status: "aktiv", ...a }]} granser={{ namn: 40, beskrivning: 200, roll: 120, instruktioner: 4000, minne: 500, skillNamn: 80, skillBeskrivning: 300, skillText: 12000 }} />).container,
  ],
  [
    "OpsKommentarer",
    async (a) => {
      const k = { id: "k", text: "Klart", skapad: "2026-10-26T10:00:00.000Z", skapadAv: { uid: "agent_k1", namn: "Kalle", typ: "agent", kalla: "prov" } };
      return render(<OpsKommentarer kommentarer={[k]} uid="anna" onSkriv={() => {}} agentFor={() => a} />).container;
    },
  ],
  [
    "chattens avsändare",
    async (a) => {
      const kalle = byggMedlemskap({ userId: "agent_k1", groupId: "g", roll: "medlem", typ: "agent", namn: "Kalle", ...a });
      return render(<Meddelanderader meddelanden={/** @type {any} */ ([{ id: "m1", av: "agent_k1", text: "Jag tittar", tid: Date.UTC(2026, 11, 16, 9) }])} uid="anna" namnFor={() => "Kalle"} medlemmar={[kalle]} locale="sv-SE" visaNamn sid="s1" />).container;
    },
  ],
  [
    "@-listan",
    async (a) => {
      const { s, g, medlemmar } = await chatt(a);
      render(<OpsMeddelanden kalla={s} uid="anna" groupId="g" gruppNamn="G" medlemmar={medlemmar} valt={g.id} />);
      fireEvent.change(await screen.findByRole("textbox", { name: "Skriv ett meddelande" }), { target: { value: "Fråga @", selectionStart: 7 } });
      return within(await screen.findByRole("listbox", { name: "Nämn någon" })).getByRole("option", { name: /Kalle/ });
    },
  ],
  [
    "inkorgens privata samtal utan ämnen",
    async (a) => {
      const s = /** @type {any} */ (createSamtalskalla({ kalla: createMemorySource({}) }));
      const k = await s.oppnaPrivat({ groupId: "g", uid: "anna", annan: "agent_g" });
      await s.skicka(k.id, { text: "Hej Kalle", av: "anna" });
      const { medlemmar } = await chatt(a);
      const { container } = render(<OpsMeddelanden kalla={s} uid="anna" groupId="g" gruppNamn="G" medlemmar={medlemmar} onValj={() => {}} />);
      await waitFor(() => expect(container.querySelector("[data-agentmarke]")).toBeTruthy());
      return container;
    },
  ],
  [
    "inkorgens agentrad",
    async (a) => {
      const { s, medlemmar } = await chatt(a);
      render(<OpsMeddelanden kalla={s} uid="anna" groupId="g" gruppNamn="G" medlemmar={medlemmar} onValj={() => {}} />);
      return waitFor(() => {
        const el = document.querySelector("[data-agentrad='agent_g']");
        if (!el) throw new Error("raden saknas");
        return el;
      });
    },
  ],
]);

/** Chatten mot minneskällan, med gruppens agent. */
async function chatt(/** @type {Record<string, any>} */ a) {
  const s = /** @type {any} */ (createSamtalskalla({ kalla: createMemorySource({}), omnamnanden: true, amnen: true }));
  const g = await s.oppnaGrupp({ groupId: "g", uid: "anna" });
  await s.skicka(g.id, { text: "Hej", av: "anna" });
  const medlemmar = [
    { userId: "anna", namn: "Anna Ek", typ: "person", status: "aktiv" },
    { userId: "agent_g", namn: "Kalle", typ: "agent", status: "aktiv", ...a },
  ];
  return { s, g, medlemmar };
}

describe("⛔ varje yta ritar en agentrad med antenn, i alla tre fallen", () => {
  beforeEach(() => vi.stubGlobal("matchMedia", (/** @type {string} */ q) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })));
  afterEach(() => vi.unstubAllGlobals());

  describe.each(FALL)("$namn", (fall) => {
    it.each(YTOR)("%s", async (_yta, rita) => {
      const rot = await rita(fall.rad);
      const m = /** @type {HTMLElement} */ (rot.querySelector("[data-agentmarke]"));
      expect(m, "agentraden ritas utan märke").toBeTruthy();
      expect(m.querySelector("[data-agentantenn]"), "agentraden ritas utan antenn").toBeTruthy();
      expect(m.getAttribute("data-agent-farg")).toBe(fall.farg);
      expect(m.querySelector("img")?.getAttribute("src") ?? null).toBe(fall.bild);
      await waitFor(() => expect(m.getAttribute("data-agent-ikon")).toBe(fall.ikon));
      // Ingen rund människa någonstans för samma rad.
      expect(rot.querySelector("span.rounded-full[aria-label='Kalle']")).toBeNull();
    });
  });
});

describe("agentrader i särskilda lägen", () => {
  it("en människa ändras inte, också om raden råkar bära utseende", () => {
    render(<OpsMedlemsrad name="Bo Lind" seed="bo" utseende={UT} />);
    expect(marken()).toHaveLength(0);
  });

  it("appens egen ikon står kvar för en agent utan val, med antennen", () => {
    const Egen = () => <svg data-egen="" />;
    render(<OpsIdentity name="Assistenten" seed="a" agent icon={Egen} />);
    expect(document.querySelector("[data-agentmarke] [data-egen]")).toBeTruthy();
    expect(document.querySelector("[data-agentantenn]")).toBeTruthy();
  });

  it("en bild som inte går att hämta ger förvalet, med antennen", () => {
    render(<OpsAgentMarke name="Kalle" imageUrl="https://example.invalid/x.png" />);
    fireEvent.error(/** @type {Element} */ (document.querySelector("img")));
    expect(document.querySelector("img")).toBeNull();
    expect(document.querySelector("[data-agentplatta] svg")).toBeTruthy();
    expect(document.querySelector("[data-agentantenn]")).toBeTruthy();
  });

  it("med bild har antennen den valda färgen och ligger utanför den rundade, klippta rutan", () => {
    render(<OpsAgentMarke name="Kalle" imageUrl={LOGGA} utseende={{ ikon: "", farg: "rosa" }} />);
    const m = /** @type {HTMLElement} */ (document.querySelector("[data-agentmarke]"));
    expect(m.className).toContain("text-agent-3");
    expect(m.querySelector("[data-agentplatta] [data-agentantenn]")).toBeNull();
    expect(m.querySelector("[data-agentantenn]")).toBeTruthy();
  });

  it("⛔ en agent som loggar in med konto: kommentaren säger människa, agentFor säger agent", () => {
    const k = { id: "k", text: "Klart", skapad: "2026-10-26T10:00:00.000Z", skapadAv: { uid: "u9", namn: "Kalle", typ: "manniska", kalla: "prov" } };
    render(<OpsKommentarer kommentarer={[k]} uid="anna" onSkriv={() => {}} agentFor={(u) => (u === "u9" ? {} : null)} />);
    expect(document.querySelector("[data-agentmarke] [data-agentantenn]")).toBeTruthy();
  });
});

describe("OpsAgentUtseendeValjare", () => {
  it("två namngivna radiogrupper med 24 ikoner och 8 färger, på svenska och engelska", () => {
    const { unmount } = render(<OpsAgentUtseendeValjare namn="Kalle" value={UT} onChange={() => {}} />);
    const ikoner = screen.getByRole("group", { name: "Ikon" });
    expect(within(ikoner).getAllByRole("radio")).toHaveLength(24);
    expect(within(ikoner).getByRole("radio", { name: "Raket", checked: true })).toBeTruthy();
    const farger = screen.getByRole("group", { name: "Färg" });
    expect(within(farger).getAllByRole("radio")).toHaveLength(8);
    expect(within(farger).getByRole("radio", { name: "Lila", checked: true })).toBeTruthy();
    expect(screen.getByRole("img", { name: "Kalle" })).toBeTruthy();
    unmount();
    render(<OpsAgentUtseendeValjare namn="Kalle" value={UT} onChange={() => {}} sprak="en" />);
    expect(within(screen.getByRole("group", { name: "Icon" })).getByRole("radio", { name: "Glasses" })).toBeTruthy();
    expect(within(screen.getByRole("group", { name: "Colour" })).getByRole("radio", { name: "Teal" })).toBeTruthy();
  });

  it("tangentbordet byter val inom gruppen och Tab går till färgerna", async () => {
    const onChange = vi.fn();
    render(<OpsAgentUtseendeValjare namn="Kalle" value={UT} onChange={onChange} />);
    const user = userEvent.setup();
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("radio", { name: "Raket" }));
    await user.keyboard("{ArrowRight}");
    expect(onChange).toHaveBeenLastCalledWith({ ikon: "compass", farg: "lila" });
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("radio", { name: "Lila" }));
    await user.keyboard("{ArrowRight}");
    expect(onChange).toHaveBeenLastCalledWith({ ikon: "rocket", farg: "gra" });
  });

  it("⛔ utan utseende är ingen ikon vald, och ett färgval väljer ingen ikon", () => {
    const onChange = vi.fn();
    render(<OpsAgentUtseendeValjare namn="Kalle" onChange={onChange} />);
    expect(within(screen.getByRole("group", { name: "Ikon" })).queryAllByRole("radio", { checked: true })).toHaveLength(0);
    fireEvent.click(screen.getByRole("radio", { name: "Grön" }));
    expect(onChange).toHaveBeenCalledWith({ ikon: "", farg: "gron" });
  });
});

describe("nodsidan och väljaren säger samma sak", () => {
  it("samma nycklar, namn på båda språken och färgtoken som märket", () => {
    render(<OpsAgentUtseendeValjare namn="Kalle" onChange={() => {}} />);
    const namnen = (/** @type {string} */ grupp) => within(screen.getByRole("group", { name: grupp })).getAllByRole("radio").map((r) => r.getAttribute("aria-label"));
    expect(namnen("Ikon")).toEqual(nod.AGENT_IKONER.map((n) => nod.AGENT_IKONNAMN[n].sv));
    expect(namnen("Färg")).toEqual(nod.AGENT_FARGER.map((n) => nod.AGENT_FARGNAMN[n].sv));
    expect(Object.keys(nod.AGENT_IKONNAMN)).toEqual([...nod.AGENT_IKONER]);
    expect(Object.keys(nod.AGENT_FARGNAMN)).toEqual([...nod.AGENT_FARGER]);
    for (const n of [...Object.values(nod.AGENT_IKONNAMN), ...Object.values(nod.AGENT_FARGNAMN)]) expect(n.sv && n.en).toBeTruthy();
    expect(nod.agentutseende({ ikon: "drake" })).toEqual({ ikon: null, farg: "gra" });
    for (const farg of nod.AGENT_FARGER) {
      const { container, unmount } = render(<OpsAgentMarke name="Kalle" utseende={{ ikon: "", farg }} />);
      expect(container.querySelector("[data-agentmarke]")?.className).toContain(nod.AGENT_FARGTOKEN[farg].replace("--color-", "bg-"));
      unmount();
    }
  });
});

describe("färgerna", () => {
  it("⛔ den vita ikonen har minst 3:1 mot alla åtta, och temat byter dem inte", () => {
    const css = fs.readFileSync(path.join(process.cwd(), "tokens", "tokens.css"), "utf8");
    const hex = (/** @type {string} */ namn) => {
      const traffar = [...css.matchAll(new RegExp(`--(?:color|dark)-${namn}:\\s*(#[0-9a-f]{6});`, "g"))];
      // En rad per token: ingen mörk variant och inget lokalt överskrivet värde.
      expect(traffar).toHaveLength(1);
      return traffar[0][1];
    };
    const lum = (/** @type {string} */ h) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const vit = lum(hex("on-agent"));
    for (let i = 1; i <= AGENT_FARGER.length; i += 1) {
      const kvot = (vit + 0.05) / (lum(hex(`agent-${i}`)) + 0.05);
      expect(kvot, `agent-${i}`).toBeGreaterThanOrEqual(3);
    }
  });
});

/**
 * ⛔ ETT KONTO SOM ÄR EN AI: `typ: "person"` i datan och i all logik, ritas med antenn (`ritasSomAgent`, cllp/lifehub.app#1633).
 */
const KONTOFALL = [
  { namn: "vald ikon och färg", extra: { utseende: UT }, ikon: "rocket", farg: "lila", bild: null },
  { namn: "egen bild", extra: { bild: LOGGA }, ikon: "bot", farg: "gra", bild: LOGGA },
  { namn: "inget alls", extra: {}, ikon: "bot", farg: "gra", bild: null },
];
/** Raden för kontot `u9`, med eller utan märkningen. */
const konto = (/** @type {Record<string, any>} */ extra = {}) => ({ id: "u9", userId: "u9", uid: "u9", groupId: "g", namn: "Kalle", typ: "person", status: "aktiv", roll: "medlem", ...extra });
const ANNARAD = { id: "anna", userId: "anna", uid: "anna", groupId: "g", namn: "Anna Ek", typ: "person", status: "aktiv", roll: "agare" };

const KONTOYTOR = /** @type {Array<[string, (rad: any) => Promise<ParentNode>]>} */ ([
  ["OpsMedlemsrad", async (r) => render(<OpsMedlemsrad name="Kalle" seed="u9" imageUrl={r.bild} ritasSomAgent={r.ritasSomAgent} utseende={r.utseende} />).container],
  ["OpsMedlemmar", async (r) => render(<OpsMedlemmar medlemmar={[{ medlemskap: r }]} migUid="anna" />).container],
  ["OpsGruppSida ur medlemsinfo", async (r) => render(<OpsGruppSida grupp={{ id: "g", namn: "Gruppen" }} medlemmar={medlemsinfo([r]).medlemmar} />).container],
  ["OpsGruppanel ur medlemsinfo", async (r) => render(<OpsGruppanel grupper={[{ id: "g", namn: "Bolaget", avatarer: medlemsinfo([r]).avatarer }]} aktiv="g" onValj={() => {}} />).container],
  ["OpsMottagare, ärendeläget", async (r) => render(<OpsMottagare medlemmar={[ANNARAD, r]} uid="anna" value={null} onChange={() => {}} />).container.querySelector("[data-mottagare-val='person:u9']") ?? screen.getByRole("radio", { name: /Kalle/ }).closest("label") ?? document.body],
  ["OpsChattinfo", async (r) => render(<OpsChattinfo medlemmar={[r]} namnFor={() => "Kalle"} onStang={() => {}} texter={CHATTINFO_TEXTER} groupId="g" />).container],
  ["OpsSvar", async (r) => render(<OpsSvar svar={[]} medlemmar={[r]} uid="anna" onSvara={async () => {}} />).container],
  [
    "OpsDeltagande",
    async (r) => {
      render(<OpsDeltagande handelse={{ datum: "2026-12-01", tid: "18:00", slutTid: "20:00" }} personer={[r]} rader={[]} kanRapportera onSpara={async () => {}} nu="2026-12-01T20:30" />);
      fireEvent.click(screen.getByRole("button", { name: "Vilka var med?" }));
      return screen.getByRole("dialog");
    },
  ],
  ["chattens avsändare", async (r) => render(<Meddelanderader meddelanden={/** @type {any} */ ([{ id: "m1", av: "u9", text: "Jag tittar", tid: Date.UTC(2026, 11, 16, 9) }])} uid="anna" namnFor={() => "Kalle"} medlemmar={[ANNARAD, r]} locale="sv-SE" visaNamn sid="s1" />).container],
  [
    "@-listan",
    async (r) => {
      const { s, g } = await rum();
      render(<OpsMeddelanden kalla={s} uid="anna" groupId="g" gruppNamn="G" medlemmar={[ANNARAD, r]} valt={g.id} />);
      fireEvent.change(await screen.findByRole("textbox", { name: "Skriv ett meddelande" }), { target: { value: "Fråga @", selectionStart: 7 } });
      return within(await screen.findByRole("listbox", { name: "Nämn någon" })).getByRole("option", { name: /Kalle/ });
    },
  ],
  ["inkorgen och samtalets huvud", async (r) => privat(r, { valt: true })],
  [
    "nytt samtal",
    async (r) => {
      const { s } = await rum();
      render(<OpsMeddelanden kalla={s} uid="anna" groupId="g" gruppNamn="G" medlemmar={[ANNARAD, r]} nytt onValj={() => {}} />);
      return waitFor(() => {
        const el = [...document.querySelectorAll("[data-ops-nytt] button")].find((x) => x.textContent?.includes("Kalle"));
        if (!el) throw new Error("raden saknas");
        return el;
      });
    },
  ],
]);

async function rum() {
  const s = /** @type {any} */ (createSamtalskalla({ kalla: createMemorySource({}), omnamnanden: true }));
  const g = await s.oppnaGrupp({ groupId: "g", uid: "anna" });
  await s.skicka(g.id, { text: "Hej", av: "anna" });
  return { s, g };
}

/** Ett privat samtal med kontot: inkorgens rad, och huvudet när samtalet är valt. */
async function privat(/** @type {any} */ r, { valt = false } = {}) {
  const s = /** @type {any} */ (createSamtalskalla({ kalla: createMemorySource({}) }));
  const k = await s.oppnaPrivat({ groupId: "g", uid: "anna", annan: "u9" });
  await s.skicka(k.id, { text: "Hej Kalle", av: "anna" });
  const { container } = render(<OpsMeddelanden kalla={s} uid="anna" groupId="g" gruppNamn="G" medlemmar={[ANNARAD, r]} valt={valt ? k.id : null} onValj={() => {}} />);
  await screen.findAllByText("Kalle");
  return container;
}

describe("⛔ ett konto som är en AI ritas med antenn, och är en person i logiken", () => {
  beforeEach(() => vi.stubGlobal("matchMedia", (/** @type {string} */ q) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })));
  afterEach(() => vi.unstubAllGlobals());

  it("hjälparen: agent, eller märkt av appen, och inget annat", () => {
    expect(ritasRadenSomAgent({ typ: "agent" })).toBe(true);
    expect(ritasRadenSomAgent({ typ: "person", ritasSomAgent: true })).toBe(true);
    for (const rad of [undefined, null, {}, { typ: "person" }, { typ: "person", utseende: UT }, { ritasSomAgent: "true" }, { ritasSomAgent: 1 }]) {
      expect(ritasRadenSomAgent(rad)).toBe(false);
    }
    expect(nod.ritasRadenSomAgent).toBe(ritasRadenSomAgent);
  });

  describe.each(KONTOFALL)("$namn", (fall) => {
    it.each(KONTOYTOR)("%s", async (_yta, rita) => {
      const rot = await rita(konto({ ritasSomAgent: true, ...fall.extra }));
      const m = await waitFor(() => {
        const el = /** @type {HTMLElement | null} */ (rot.querySelector("[data-agentmarke]"));
        if (!el) throw new Error("kontot ritas utan märke");
        return el;
      });
      expect(m.querySelector("[data-agentantenn]"), "kontot ritas utan antenn").toBeTruthy();
      expect(m.getAttribute("data-agent-farg")).toBe(fall.farg);
      expect(m.querySelector("img")?.getAttribute("src") ?? null).toBe(fall.bild);
      await waitFor(() => expect(m.getAttribute("data-agent-ikon")).toBe(fall.ikon));
    });
  });

  it.each(KONTOYTOR)("⛔ en människa utan fältet får aldrig antenn: %s", async (_yta, rita) => {
    // Också med ett utseende på raden: utan `ritasSomAgent` är det en människa.
    const rot = await rita(konto({ utseende: UT }));
    await waitFor(() => expect(rot.textContent !== null).toBe(true));
    expect(rot.querySelector("[data-agentmarke]")).toBeNull();
    expect(document.querySelector("[data-agentantenn]")).toBeNull();
  });

  it("omröstningens ansikten i chatten följer samma fält", async () => {
    const s = /** @type {any} */ (createSamtalskalla({ kalla: createMemorySource({}), omrostningsval: "omrostningsval", omrostningsroster: "omrostningsroster" }));
    const g = await s.oppnaGrupp({ groupId: "g", uid: "anna" });
    const m = await s.skickaOmrostning(g.id, { fraga: "Vilken dag?", alternativ: ["Fredag", "Lördag"], av: "anna" });
    const [forsta] = (await s.lasOmrostningsval(g.id, m.id)).rader;
    await s.rosta(g.id, { mid: m.id, val: forsta.id, av: "u9" });
    render(<OpsMeddelanden kalla={s} uid="anna" groupId="g" gruppNamn="G" medlemmar={[ANNARAD, konto({ ritasSomAgent: true, utseende: UT })]} valt={g.id} />);
    await waitFor(() => expect(document.querySelector("[data-ansikten] [data-agentmarke] [data-agentantenn]")).toBeTruthy());
  });

  const knappar = () => screen.queryAllByRole("button").map((b) => b.getAttribute("aria-label") ?? b.textContent);
  const val = () => [...document.querySelectorAll("select, [role='combobox']")].map((e) => e.getAttribute("aria-label"));

  it("medlemslistan: samma knappar och rollväljare som utan fältet, och pillret AI", () => {
    const rita = (/** @type {any} */ r) => render(<OpsMedlemmar medlemmar={[{ medlemskap: ANNARAD }, { medlemskap: r }]} migUid="anna" kanAndra onAndraRoll={vi.fn()} onTaBort={vi.fn()} onTaBortAgent={vi.fn()} />);
    const utan = rita(konto());
    const [k, v] = [knappar(), val()];
    expect(screen.queryByText("AI")).toBeNull();
    utan.unmount();
    rita(konto({ ritasSomAgent: true }));
    expect(knappar()).toEqual(k);
    expect(val()).toEqual(v);
    expect(v.length).toBeGreaterThan(0);
    expect(screen.getByText("AI")).toBeTruthy();
  });

  it("medlemsraden: pillret Konto och rollen står kvar, i samma ordning efter AI", () => {
    render(<OpsMedlemsrad name="Kalle" seed="u9" ritasSomAgent konto roll="admin" />);
    expect([...document.querySelectorAll("[data-pill]")].map((e) => e.getAttribute("data-pill"))).toEqual(["ai", "konto", "admin"]);
  });

  it("mottagarvalet: samma urval i samma ordning som utan fältet, i båda lägena", () => {
    for (const lage of /** @type {const} */ (["arende", "person"])) {
      const lista = (/** @type {any} */ r) => {
        const vy = render(<OpsMottagare lage={lage} medlemmar={[ANNARAD, r, agentMedlemskap("g")]} uid="anna" value={null} onChange={() => {}} />);
        const ut = screen.getAllByRole("radio").map((x) => x.querySelector("span.flex-1")?.textContent);
        vy.unmount();
        return ut;
      };
      expect(lista(konto({ ritasSomAgent: true }))).toEqual(lista(konto()));
    }
  });

  it("⛔ byggMedlemskap släpper inte igenom fältet, så att det aldrig sparas", () => {
    expect(() => byggMedlemskap({ userId: "u9", groupId: "g", roll: "medlem", typ: "person", ritasSomAgent: true })).toThrow(/ritasSomAgent/);
  });
});
