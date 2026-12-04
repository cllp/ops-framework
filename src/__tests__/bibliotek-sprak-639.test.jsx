import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { LaggILista, ListaVisning } from "../components/BibliotekLista.jsx";
import { OpsBibliotek } from "../components/OpsBibliotek.jsx";
import { OpsSprakProvider } from "../components/OpsSprak.jsx";
import { byggPost } from "../lib/bibliotek.js";
import { LISTA_FLYTT_TEXT, LISTA_I_LISTA_TEXT, LISTRADTEXT, ORD_LISTRAD } from "../lib/biblioteklista.js";
import { ORD_OPSDELAD } from "../lib/deladord.js";

/*
 * cllp/ops-framework#639. Efter #612 följde `OpsBibliotek.jsx` språket, men grannfilerna gjorde det inte: med engelska valt stod listvyn ("Lägg till",
 * "Listan är tom.", "Finns inte längre") och dialogen "Lägg i lista" på svenska, och dialogen Dela länk skrev "Valid until" följt av en svensk månad,
 * eftersom `ljudDatum` anropades utan språket.
 *
 * ⛔ RÖTT UTAN ÄNDRINGEN (regel 4): med BibliotekLista.jsx, biblioteklista.js och OpsBibliotek.jsx som de stod före #639 faller de engelska proven
 * nedan (svensk text där engelsk väntas, och "juli" efter "Valid until"), och de svenska går igenom. Med ändringen går båda igenom.
 */

const KIM = "uidKim";
const tid = 1_700_000_000_000;
const skapare = { uid: KIM, namn: "Kim", typ: "manniska", kalla: "bibliotek" };
const anteckning = { ...byggPost({ groupId: "cps-ab", typ: "anteckning", rubrik: "Protokoll", text: "x", skapadAv: skapare, skapad: tid, andrad: tid }), id: "a1" };
const nastlad = { ...byggPost({ groupId: "cps-ab", typ: "lista", rubrik: "Inre", poster: [], skapadAv: skapare, skapad: tid, andrad: tid }), id: "l2" };
const lista = (poster) => ({ ...byggPost({ groupId: "cps-ab", typ: "lista", rubrik: "Spellista", poster, skapadAv: skapare, skapad: tid, andrad: tid }), id: "l1" });

/** @param {"sv" | "en"} sprak @param {import("react").ReactNode} barn */
const pa = (sprak, barn) => render(<OpsSprakProvider sprak={sprak}>{barn}</OpsSprakProvider>);

describe("ListaVisning följer språket (#639)", () => {
  it("engelska: tom lista, Add och dialogen Lägg till", () => {
    pa("en", <ListaVisning lista={lista([])} poster={[anteckning]} kanAndra onSpara={vi.fn()} onOppnaPost={vi.fn()} />);
    expect(document.querySelector("[data-bibliotek-lista-tom]")).toHaveTextContent("The list is empty. Add items with the button above, or from the menu on an item.");
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
    const dialog = screen.getByRole("dialog", { name: "Add to the list" });
    expect(within(dialog).getByRole("searchbox", { name: "Search the items" })).toHaveAttribute("placeholder", "Search...");
    expect(within(dialog).getByRole("button", { name: "Add Protokoll" })).toHaveTextContent("Add");
    expect(within(dialog).getByRole("button", { name: "Done" })).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/Lägg till|Listan är tom|Klar/);
  });

  it("engelska: rader som inte går att visa, greppet och ta bort", () => {
    pa("en", <ListaVisning lista={lista(["a1", "borta", "l2"])} poster={[anteckning, nastlad]} kanAndra onSpara={vi.fn()} onOppnaPost={vi.fn()} />);
    expect(screen.getByRole("list", { name: "The items in Spellista" })).toBeInTheDocument();
    const saknas = Array.from(document.querySelectorAll("[data-lista-saknas-text]")).map((n) => n.textContent);
    expect(saknas).toEqual(["No longer exists", "A list cannot be inside a list."]);
    expect(screen.getByRole("button", { name: "Move Protokoll, position 1 of 3. The up and down arrows change the order." })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Open Protokoll" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Remove Protokoll from the list" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Remove the row that no longer exists from the list" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Remove the row from the list" })).toBeInTheDocument();
  });

  it("engelska: ett fel när listan inte sparas", async () => {
    pa("en", <ListaVisning lista={lista(["a1"])} poster={[anteckning]} kanAndra onSpara={vi.fn(() => false)} onOppnaPost={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Remove Protokoll from the list" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("The list could not be saved.");
  });

  it("svenska: samma vy som före #639", () => {
    pa("sv", <ListaVisning lista={lista(["a1", "borta"])} poster={[anteckning]} kanAndra onSpara={vi.fn()} onOppnaPost={vi.fn()} />);
    expect(screen.getByRole("list", { name: "Posterna i Spellista" })).toBeInTheDocument();
    expect(document.querySelector("[data-lista-saknas-text]")).toHaveTextContent("Finns inte längre");
    expect(screen.getByRole("button", { name: "Flytta Protokoll, plats 1 av 2. Upp- och nedpil ändrar ordningen." })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ta bort raden som inte finns längre ur listan" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Lägg till" }));
    expect(screen.getByRole("dialog", { name: "Lägg till i listan" })).toBeInTheDocument();
  });

  it("svenska: en tom lista", () => {
    pa("sv", <ListaVisning lista={lista([])} poster={[]} kanAndra onSpara={vi.fn()} onOppnaPost={vi.fn()} />);
    expect(document.querySelector("[data-bibliotek-lista-tom]")).toHaveTextContent("Listan är tom. Lägg till poster med knappen ovan, eller ur menyn på en post.");
  });
});

describe("LaggILista följer språket (#639)", () => {
  it("engelska: ingressen, listorna med antal, fältet och kvittot", async () => {
    const onKlar = vi.fn();
    pa("en", <LaggILista post={anteckning} listor={[lista(["a1", "x2"])]} onSpara={vi.fn()} onKlar={onKlar} />);
    expect(screen.getByText("Choose a list for Protokoll, or create a new one.")).toBeInTheDocument();
    const knapp = screen.getByRole("button", { name: "Add to Spellista" });
    expect(knapp).toHaveTextContent("Spellista · 2 items");
    expect(screen.getByPlaceholderText("List name")).toBeInTheDocument();
    expect(screen.getByText("New list")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Create list" }));
    expect(await screen.findByText("The title is missing.")).toBeInTheDocument();
    fireEvent.click(knapp);
    expect(onKlar).toHaveBeenCalledWith("Protokoll is already in the list Spellista.");
  });

  it("engelska: inga listor att lägga i, och en lista med en post", () => {
    const { unmount } = pa("en", <LaggILista post={anteckning} listor={[]} onSpara={vi.fn()} onKlar={vi.fn()} />);
    expect(screen.getByText("There are no lists you can add to yet.")).toBeInTheDocument();
    unmount();
    pa("en", <LaggILista post={anteckning} listor={[lista(["x2"])]} onSpara={vi.fn()} onKlar={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Add to Spellista" })).toHaveTextContent("Spellista · 1 item");
  });

  it("engelska: kvittot när posten lagts i listan", async () => {
    const onKlar = vi.fn();
    pa("en", <LaggILista post={anteckning} listor={[lista([])]} onSpara={vi.fn()} onKlar={onKlar} />);
    fireEvent.click(screen.getByRole("button", { name: "Add to Spellista" }));
    await waitFor(() => expect(onKlar).toHaveBeenCalledWith("Protokoll is added to the list Spellista."));
  });

  it("svenska: samma texter som före #639", async () => {
    const onKlar = vi.fn();
    pa("sv", <LaggILista post={anteckning} listor={[lista(["a1", "x2"])]} onSpara={vi.fn()} onKlar={onKlar} />);
    expect(screen.getByText("Välj en lista för Protokoll, eller gör en ny.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Lägg i Spellista" })).toHaveTextContent("Spellista · 2 poster");
    fireEvent.click(screen.getByRole("button", { name: "Skapa lista" }));
    expect(await screen.findByText("Rubriken saknas.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Lägg i Spellista" }));
    expect(onKlar).toHaveBeenCalledWith("Protokoll ligger redan i listan Spellista.");
  });
});

describe("Listradens ord har ett hem (#639, regel 2)", () => {
  it("de exporterade svenska konstanterna är samma strängar som förut, och kommer ur ORD_LISTRAD", () => {
    expect(LISTRADTEXT).toEqual({ saknas: "Finns inte längre", lista: "Listor kan inte ligga i en lista." });
    expect(LISTA_I_LISTA_TEXT).toBe("En lista kan inte ligga i en lista.");
    expect(LISTA_FLYTT_TEXT).toBe("En lista pekar på poster i den här gruppen och flyttas inte.");
    expect(ORD_LISTRAD.saknas.sv).toBe(LISTRADTEXT.saknas);
    expect(ORD_LISTRAD.listaFlytt.en).toBe("A list points to items in this group and is not moved.");
  });

  it("den delade listan läser samma ordposter, på båda språken", () => {
    expect(ORD_OPSDELAD.saknas).toBe(ORD_LISTRAD.saknas);
    expect(ORD_OPSDELAD.listaILista).toBe(ORD_LISTRAD.lista);
  });
});

describe("Dela länk: datumet följer språket (#639)", () => {
  // 15 juli 2026 kl 12 UTC: samma dag i varje tidszon som proven körs i, och en månad som heter olika på svenska och engelska.
  const giltigTill = Date.UTC(2026, 6, 15, 12);
  const fil = {
    ...byggPost({ groupId: "cps-ab", typ: "fil", rubrik: "Avtal", fil: { sokvag: "grupper/cps-ab/bibliotek/p1/a.pdf", namn: "a.pdf", mime: "application/pdf", byte: 2048 }, skapadAv: skapare, skapad: tid, andrad: tid }),
    id: "p1",
  };
  // En gammal länk utan adress: dialogen visar då "Gäller till" med datumet.
  const delningar = [{ id: "d9", postId: "p1", giltigTill, nedladdning: false }];

  function Vy() {
    const [vald, setVald] = useState(null);
    return (
      <OpsBibliotek
        poster={[fil]}
        platser={[{ id: "cps-ab", namn: "Grupp" }]}
        jag={{ uid: KIM, roll: "medlem" }}
        vald={vald}
        onOppna={setVald}
        onStang={() => setVald(null)}
        onSkapa={() => {}}
        onSpara={() => {}}
        delningar={delningar}
        onDelaLank={vi.fn()}
        onAndraNedladdning={vi.fn(async () => {})}
        onAterkalla={vi.fn(async () => {})}
        hubHref="/hub"
      />
    );
  }

  it("engelska: engelsk månad efter Valid until", async () => {
    pa("en", <Vy />);
    fireEvent.click(screen.getByRole("button", { name: "Actions for Avtal" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Share link" }));
    const dialog = await screen.findByRole("dialog", { name: "Share link" });
    const rad = within(dialog).getByText(/^Valid until/);
    expect(rad).toHaveTextContent("Valid until 15 Jul 2026.");
    expect(rad.textContent).not.toMatch(/juli/);
  });

  it("svenska: svensk månad efter Gäller till, som förut", async () => {
    pa("sv", <Vy />);
    fireEvent.click(screen.getByRole("button", { name: "Åtgärder för Avtal" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Dela länk" }));
    const dialog = await screen.findByRole("dialog", { name: "Dela länk" });
    expect(within(dialog).getByText(/^Gäller till/)).toHaveTextContent("Gäller till 15 juli 2026.");
  });
});
