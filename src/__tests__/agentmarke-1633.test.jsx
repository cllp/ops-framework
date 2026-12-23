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
import { AGENT_FARGER, AGENT_IKONER, agentutseende } from "../lib/agentutseende.js";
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
