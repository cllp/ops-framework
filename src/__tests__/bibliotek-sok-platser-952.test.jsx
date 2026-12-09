import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { OpsBibliotek } from "../components/OpsBibliotek.jsx";
import { OpsSprakProvider } from "../components/OpsSprak.jsx";
import { byggPost } from "../lib/bibliotek.js";

/*
 * 0.305.0, cllp/lifehub.app#952 skiva 2. CP 2026-11-24: sökningen i Biblioteket ska täcka gruppens alla platser, i stället för att man byter plats
 * och söker igen, en plats i taget. Appen frågar servern (`sokAndraPlatser`, lifehub.app `data/biblioteksokPlatser.js`), ramverket frågar med
 * sökordet och ritar svaret under listan. Proven: fördröjningen, att ett gammalt svar aldrig släpps in, fliken, avkortat, fel, ingen sektion utan
 * träffar, navigeringen, tomraden och att inget ändras utan propen.
 */

const tid = Date.UTC(2026, 11, 1, 10);
const skapare = { uid: "uid-1", namn: "Ada", typ: "manniska", kalla: "bibliotek" };
const G = "grupp-1";
const post = (/** @type {string} */ id, /** @type {string} */ rubrik, /** @type {Record<string, any>} */ extra = {}) => ({
  ...byggPost({ groupId: G, typ: "anteckning", rubrik, text: "Text.", skapadAv: skapare, skapad: tid, andrad: tid, ...extra }),
  id,
});
const traff = (/** @type {string} */ id, /** @type {string} */ typ, /** @type {string} */ platsNamn = "Adhocflyg") => ({
  id,
  rubrik: `Rubrik ${id}`,
  typ,
  plats: `plats~${G}~p1`,
  platsNamn,
  href: `/bibliotek?plats=plats~${G}~p1&post=${id}`,
  dag: "2026-12-01",
});

/** Ett löfte som provet själv löser. */
function vantande() {
  /** @type {(v: any) => void} */
  let losa = () => {};
  /** @type {(e: any) => void} */
  let avsla = () => {};
  const lofte = new Promise((a, b) => {
    losa = a;
    avsla = b;
  });
  return { lofte, losa, avsla };
}

/** @param {{ sok?: any, poster?: any[], sprak?: "sv" | "en", onNavigate?: any, stjarnor?: string[] }} p */
function Vy({ sok, poster = [post("a", "Mötet")], sprak = "sv", onNavigate, stjarnor }) {
  return (
    <OpsSprakProvider sprak={sprak}>
      <OpsBibliotek
        poster={poster}
        fel={null}
        jag={{ uid: "uid-1", roll: "medlem" }}
        vald={null}
        skapar={null}
        onOppna={() => {}}
        onStang={() => {}}
        onSkapa={() => {}}
        onSpara={() => {}}
        hubHref="/hub"
        onNavigate={onNavigate}
        {...(stjarnor ? { stjarnor, onStjarna: () => {} } : {})}
        {...(sok ? { sokAndraPlatser: sok } : {})}
      />
    </OpsSprakProvider>
  );
}

const falt = (/** @type {string} */ namn = "Sök i biblioteket") => screen.getByRole("searchbox", { name: namn });
const skriv = (/** @type {string} */ text) => fireEvent.change(falt(), { target: { value: text } });

afterEach(() => {
  vi.useRealTimers();
});

describe("Biblioteket söker på gruppens andra platser (lifehub.app#952 skiva 2)", () => {
  it("frågar cirka 300 ms efter sista tecknet, en gång, med det som står i fältet", async () => {
    vi.useFakeTimers();
    const sok = vi.fn(async () => ({ traffar: [], avkortat: false }));
    render(<Vy sok={sok} />);
    skriv("kr");
    act(() => void vi.advanceTimersByTime(200));
    skriv("krav");
    act(() => void vi.advanceTimersByTime(299));
    expect(sok).not.toHaveBeenCalled();
    await act(async () => void vi.advanceTimersByTime(1));
    expect(sok).toHaveBeenCalledTimes(1);
    expect(sok).toHaveBeenCalledWith("krav");
  });

  it("ett svar på en äldre fråga släpps aldrig in", async () => {
    vi.useFakeTimers();
    const forsta = vantande();
    const andra = vantande();
    const sok = vi.fn().mockReturnValueOnce(forsta.lofte).mockReturnValueOnce(andra.lofte);
    render(<Vy sok={sok} />);
    skriv("krav");
    await act(async () => void vi.advanceTimersByTime(300));
    skriv("kravspec");
    await act(async () => void vi.advanceTimersByTime(300));
    expect(sok).toHaveBeenCalledTimes(2);
    await act(async () => andra.losa({ traffar: [traff("ny", "anteckning")], avkortat: false }));
    expect(screen.getByText("Rubrik ny")).toBeInTheDocument();
    // Den äldre frågan svarar sist. Den skriver inte över det nya svaret.
    await act(async () => forsta.losa({ traffar: [traff("gammal", "anteckning")], avkortat: false }));
    expect(screen.queryByText("Rubrik gammal")).toBeNull();
    expect(screen.getByText("Rubrik ny")).toBeInTheDocument();
  });

  it("väntan syns med text, sedan rubriken och varje träff med platsens namn", async () => {
    vi.useFakeTimers();
    const svar = vantande();
    render(<Vy sok={() => svar.lofte} />);
    skriv("krav");
    await act(async () => void vi.advanceTimersByTime(300));
    expect(screen.getByText("Söker på gruppens andra platser.")).toBeInTheDocument();
    await act(async () => svar.losa({ traffar: [traff("k", "fil", "Adhocflyg")], avkortat: false }));
    expect(screen.queryByText("Söker på gruppens andra platser.")).toBeNull();
    const sektion = screen.getByRole("region", { name: "På andra platser i gruppen" });
    const lank = within(sektion).getByRole("link", { name: /Rubrik k/ });
    expect(lank).toHaveAttribute("href", `/bibliotek?plats=plats~${G}~p1&post=k`);
    expect(within(lank).getByText("Adhocflyg")).toBeInTheDocument();
  });

  it("på engelska: rubriken och avkortat", async () => {
    render(<Vy sprak="en" sok={async () => ({ traffar: [traff("k", "lank")], avkortat: true })} />);
    fireEvent.change(falt("Search the library"), { target: { value: "spec" } });
    expect(await screen.findByRole("region", { name: "In other places in the group" })).toBeInTheDocument();
    expect(screen.getByText("There are more matches, type more words.")).toBeInTheDocument();
  });

  it("med avkortat står raden om fler träffar, utan står den inte", async () => {
    const { unmount } = render(<Vy sok={async () => ({ traffar: [traff("k", "lank")], avkortat: true })} />);
    skriv("krav");
    expect(await screen.findByText("Fler träffar finns, skriv fler ord.")).toBeInTheDocument();
    unmount();
    render(<Vy sok={async () => ({ traffar: [traff("k", "lank")], avkortat: false })} />);
    skriv("krav");
    expect(await screen.findByText("Rubrik k")).toBeInTheDocument();
    expect(screen.queryByText("Fler träffar finns, skriv fler ord.")).toBeNull();
  });

  it("ett fel syns som en rad med felets text, inte som inga träffar", async () => {
    render(<Vy sok={async () => { throw new Error("Servern svarade inte."); }} />);
    skriv("krav");
    expect(await screen.findByRole("alert")).toHaveTextContent("Servern svarade inte.");
    expect(screen.queryByRole("region", { name: "På andra platser i gruppen" })).toBeNull();
  });

  it("utan träffar ritas ingen sektion", async () => {
    const sok = vi.fn(async () => ({ traffar: [], avkortat: false }));
    render(<Vy sok={sok} />);
    skriv("krav");
    await waitFor(() => expect(sok).toHaveBeenCalled());
    await waitFor(() => expect(screen.queryByText("Söker på gruppens andra platser.")).toBeNull());
    expect(screen.queryByRole("region", { name: "På andra platser i gruppen" })).toBeNull();
    expect(screen.queryByText("På andra platser i gruppen")).toBeNull();
  });

  it("träffarna följer den aktiva fliken", async () => {
    const user = userEvent.setup();
    const poster = [post("a", "Mötet"), post("b", "Länken", { typ: "lank", url: "https://example.com", text: undefined })];
    render(<Vy poster={poster} sok={async () => ({ traffar: [traff("not", "anteckning"), traff("lnk", "lank"), traff("dok", "fil")], avkortat: false })} />);
    skriv("rubrik");
    expect(await screen.findByText("Rubrik not")).toBeInTheDocument();
    expect(screen.getByText("Rubrik lnk")).toBeInTheDocument();
    expect(screen.getByText("Rubrik dok")).toBeInTheDocument();
    await user.click(screen.getByRole("tab", { name: /Länkar/ }));
    expect(screen.getByText("Rubrik lnk")).toBeInTheDocument();
    expect(screen.queryByText("Rubrik not")).toBeNull();
    expect(screen.queryByText("Rubrik dok")).toBeNull();
    // Anteckningar visar bara anteckningen.
    await user.click(screen.getByRole("tab", { name: /Anteckningar/ }));
    expect(screen.getByText("Rubrik not")).toBeInTheDocument();
    expect(screen.queryByText("Rubrik lnk")).toBeNull();
  });

  it("ett tryck på en träff går till dess adress genom onNavigate", async () => {
    const user = userEvent.setup();
    const onNavigate = vi.fn();
    render(<Vy onNavigate={onNavigate} sok={async () => ({ traffar: [traff("k", "anteckning")], avkortat: false })} />);
    skriv("krav");
    await user.click(await screen.findByRole("link", { name: /Rubrik k/ }));
    expect(onNavigate).toHaveBeenCalledTimes(1);
    expect(onNavigate.mock.calls[0][0]).toBe(`/bibliotek?plats=plats~${G}~p1&post=k`);
  });

  it("när bara de andra platserna har träffar står inte 'Inget matchar' ensam ovanför dem", async () => {
    render(<Vy sok={async () => ({ traffar: [traff("k", "anteckning")], avkortat: false })} />);
    skriv("kravspec");
    expect(await screen.findByText("Rubrik k")).toBeInTheDocument();
    expect(screen.queryByText("Inga träffar.")).toBeNull();
    expect(screen.queryByText('Inget matchar "kravspec".')).toBeNull();
    expect(screen.getByText('Inget på den här platsen matchar "kravspec".')).toBeInTheDocument();
  });

  it("med en vald tagg eller ett tomt fält frågas inget", async () => {
    const user = userEvent.setup();
    const sok = vi.fn(async () => ({ traffar: [traff("k", "anteckning")], avkortat: false }));
    render(<Vy poster={[post("a", "Mötet", { taggar: ["kvitto"] })]} sok={sok} />);
    skriv("   ");
    await user.click(screen.getByRole("button", { name: "Visa bara kvitto" }));
    skriv("krav");
    await new Promise((r) => setTimeout(r, 400));
    expect(sok).not.toHaveBeenCalled();
    expect(screen.queryByText("Rubrik k")).toBeNull();
  });

  it("utan propen ändras ingenting", async () => {
    render(<Vy />);
    skriv("kravspec");
    await new Promise((r) => setTimeout(r, 400));
    expect(screen.getByText("Inga träffar.")).toBeInTheDocument();
    expect(screen.getByText('Inget matchar "kravspec".')).toBeInTheDocument();
    expect(screen.queryByText("På andra platser i gruppen")).toBeNull();
    expect(screen.queryByText("Söker på gruppens andra platser.")).toBeNull();
  });
});
