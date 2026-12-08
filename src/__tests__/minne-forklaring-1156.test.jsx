import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { createMemorySource } from "../data/adapters.js";
import { createSamtalskalla } from "../data/samtalskalla.js";
import { OpsMinne, ORD_OPSMINNE } from "../components/OpsMinne.jsx";
import { OpsTrad } from "../components/OpsMeddelanden.jsx";
import { OpsAtgardsblad } from "../components/OpsAtgardsblad.jsx";
import { OpsSprakProvider } from "../components/OpsSprak.jsx";

/**
 * Minnet och "Lyft till minnet" säger vad de är (lifehub.app#1156, B14, ur QA-svepet #801).
 *
 * ⛔ HÄNDELSEN: knappen "Lyft till minnet" hade ingen förklaring, varken som `title` på dator eller i telefonens meny, och minnesvyn
 * förklarade sig bara när den var tom. Minnets egna texter var dessutom bara svenska, också i en engelsk app.
 *
 * ⛔ RÖTT UTAN ÄNDRINGEN (regel 4): knappen saknade beskrivning, menyraden saknade meningen, sidan saknade raden under rubriken med
 * rader i listan, och en engelsk OpsMinne visade "Minnet är tomt.", "Ändra" och "Ta bort".
 */

const MEDLEMMAR = [
  { userId: "anna", namn: "Anna Ek", typ: "person", status: "aktiv" },
  { userId: "bo", namn: "Bo Lind", typ: "person", status: "aktiv" },
];
const namnFor = (/** @type {string} */ uid) => MEDLEMMAR.find((m) => m.userId === uid)?.namn ?? uid;

beforeEach(() => {
  vi.spyOn(window.navigator, "language", "get").mockReturnValue("sv-SE");
  vi.stubGlobal("matchMedia", (/** @type {string} */ q) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} }));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function trad() {
  let t = 1_700_000_000_000;
  const s = createSamtalskalla({ kalla: createMemorySource({}), tradar: "tradar", klocka: () => (t += 1000) });
  const g = await s.oppnaGrupp({ groupId: "cps-ab", uid: "anna" });
  const rot = await s.skicka(g.id, { text: "Budgeten är klar", av: "bo" });
  await s.skickaITrad(g.id, rot.id, { text: "Vi tar den på fredag", av: "anna" });
  return { s, g, rot };
}

/** @param {any} props */
function Trad(props) {
  return <OpsTrad gruppNamn="Gruppen" namnFor={namnFor} medlemmar={MEDLEMMAR} onStang={() => {}} onLyftTillMinnet={async () => {}} {...props} />;
}

describe("Lyft till minnet säger vad den gör", () => {
  it("⛔ knappen på dator har förklaringen som beskrivning, på svenska och på engelska", async () => {
    const { s, g, rot } = await trad();
    const { unmount } = render(<Trad kalla={s} uid="anna" samtal={g} tid={rot.id} />);
    const knappar = await screen.findAllByRole("button", { name: "Lyft till minnet" });
    expect(knappar.length).toBeGreaterThanOrEqual(1);
    for (const k of knappar) expect(k).toHaveAccessibleDescription("Sparar raden i gruppens minne, så att agenten kan läsa den.");
    unmount();
    render(<Trad kalla={s} uid="anna" samtal={g} tid={rot.id} sprak="en" />);
    const en = await screen.findAllByRole("button", { name: "Save to memory" });
    expect(en.length).toBeGreaterThanOrEqual(1);
    for (const k of en) expect(k).toHaveAccessibleDescription("Saves the line to the group's memory, so the agent can read it.");
  });

  it("⛔ raden i meddelandets meny på telefon har samma mening synlig under etiketten", async () => {
    // Telefonen: smal skärm med mus, så att ⋮ finns och menyn bär vyns egna åtgärder (på dator står bara "Gör till ärende" där).
    vi.stubGlobal("matchMedia", (/** @type {string} */ q) => ({ matches: q.includes("max-width"), media: q, addEventListener() {}, removeEventListener() {} }));
    const { s, g, rot } = await trad();
    render(<Trad kalla={s} uid="anna" samtal={g} tid={rot.id} />);
    const rad = /** @type {HTMLElement} */ ((await screen.findByText("Vi tar den på fredag", { selector: "[data-bubbla] *" })).closest("[data-meddelande]"));
    fireEvent.mouseEnter(rad);
    fireEvent.click(within(rad).getByRole("button", { name: /Åtgärder för/ }));
    const meny = await screen.findByRole("menu");
    const lyft = within(meny).getByRole("menuitem", { name: "Lyft till minnet" });
    expect(lyft).toHaveAccessibleDescription("Sparar raden i gruppens minne, så att agenten kan läsa den.");
    expect(within(lyft).getByText("Sparar raden i gruppens minne, så att agenten kan läsa den.")).toBeVisible();
  });
});

const rad = (/** @type {string} */ id) => ({
  id,
  groupId: "cps-ab",
  text: "Budgeten är klar.",
  kalla: { slag: "trad", samtal: "cps-ab|grupp", trad: "rot", meddelande: "svar" },
  lyftAv: { uid: "kim", namn: "Kim", typ: "manniska", kalla: "minne" },
  lyft: 1_700_000_000_000,
  andrad: 1_700_000_000_000,
});
const bas = { onAndra: async () => {}, onTaBort: async () => {}, hubHref: "/hub" };

describe("Minnet förklarar sig", () => {
  it("⛔ raden under rubriken står där också när minnet har rader, inte bara när det är tomt", () => {
    const { rerender } = render(<OpsMinne rader={[rad("a")]} uid="kim" arAgare={false} {...bas} />);
    const rubrik = screen.getByRole("heading", { level: 1, name: "Minne" });
    const beskrivning = screen.getByText("Här står det gruppen lyft ur trådarna, och agenten kan läsa det.");
    // Under rubriken, i samma huvud: inte en rad i listan och inte ovanför rubriken.
    expect(beskrivning.closest("[data-vyhuvud]")).toBeNull();
    expect(rubrik.compareDocumentPosition(beskrivning) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(beskrivning.parentElement).toBe(/** @type {HTMLElement} */ (rubrik.closest("[data-vyhuvud]")).parentElement);
    rerender(<OpsMinne rader={[]} uid="kim" arAgare={false} {...bas} />);
    expect(screen.getByText("Här står det gruppen lyft ur trådarna, och agenten kan läsa det.")).toBeInTheDocument();
  });

  it("⛔ på engelska står inget av minnets svenska ord kvar", () => {
    const svenska = Object.values(ORD_OPSMINNE)
      .map((t) => t.sv)
      .filter((t) => !t.includes("{antal}"));
    // Golv (regel 4): ett prov som jämför mot en tom lista är grönt av att inget prövades.
    expect(svenska.length).toBeGreaterThanOrEqual(16);
    const visa = (/** @type {any} */ el) => render(<OpsSprakProvider sprak="en">{el}</OpsSprakProvider>);
    const synligt = () => {
      const ut = [document.body.textContent || ""];
      for (const el of document.body.querySelectorAll("[aria-label], [title]")) ut.push(el.getAttribute("aria-label") || "", el.getAttribute("title") || "");
      return ut.join("\n");
    };
    const rader = [rad("a"), { ...rad("b"), kalla: { slag: "samtal" } }, { ...rad("c"), kalla: { slag: "meddelande" } }, { ...rad("d"), kalla: { slag: "okand" }, lyft: Number.NaN }];
    const ytor = [
      <OpsMinne key="1" rader={rader} trasiga={[{ id: "x", fel: "bad" }]} uid="kim" arAgare {...bas} />,
      <OpsMinne key="2" rader={[]} uid="kim" arAgare={false} {...bas} />,
      <OpsMinne key="3" rader={[]} laddar uid="kim" arAgare={false} {...bas} />,
    ];
    let text = "";
    for (const yta of ytor) {
      const { unmount } = visa(yta);
      text += synligt();
      unmount();
    }
    // Redigeringsläget: Spara, Avbryt och fältets etikett.
    visa(<OpsMinne rader={[rad("a")]} uid="kim" arAgare={false} {...bas} />);
    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    text += synligt();
    expect(screen.getByRole("textbox", { name: "The text in memory" })).toBeInTheDocument();
    for (const ord of ["Memory", "This is what the group has saved from threads, and the agent can read it.", "Delete", "Thread", "Conversation", "Message", "Source missing", "Time missing", "1 line could not be read and is not shown.", "The memory is empty.", "Loading the memory", "Save", "Cancel", "Where you are"]) {
      expect(text).toContain(ord);
    }
    // Modulramens ord runt sidan (tillbaka-raden och dess skärmläsarnamn) hör också till sidan som en engelsk läsare ser.
    svenska.push("Var du är", "Tillbaka", "Verktyg", "Hämtar");
    const kvar = svenska.filter((sv) => new RegExp(`(?<![\\p{L}])${sv.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}])`, "u").test(text));
    expect(kvar).toEqual([]);
  });
});

describe("OpsAtgardsblad: beskrivning", () => {
  it("en avstängd rad med beskrivning är ett fel i anropet", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() =>
      render(<OpsAtgardsblad namn="Posten" baraKnapp poster={[{ id: "a", etikett: "A", avstangd: true, forklaring: "Går inte nu.", beskrivning: "Gör A.", onValj: () => {} }]} />),
    ).toThrow(/beskrivning/);
  });
});
