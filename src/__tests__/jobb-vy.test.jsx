import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { OpsJobb, jobbschemaForSteg } from "../components/OpsJobb.jsx";

/**
 * `OpsJobb` (0.256.0, cllp/lifehub.app#888): raderna, läget, schemat, nästa körning, senaste utfallet och Kör nu.
 * Väljarna bygger på Radix och drivs med `userEvent`, som i `bibliotek-vy.test.jsx`.
 */

const TYPER = {
  bank: { namn: "Banksynk", steg: ["dag", "vecka", "manad"] },
  paminnelse: { namn: "Påminnelse", steg: ["timme", "dag", "vecka", "manad"] },
};

const JOBB = [
  {
    id: "bank-g1",
    typ: "bank",
    lage: "skarp",
    schema: { steg: "dag", tid: "06:15" },
    nastaKorning: new Date(2026, 10, 24, 6, 15),
    senast: { tid: new Date(2026, 10, 23, 6, 15), utfall: "ok", paborjat: 12, bekraftat: 12 },
  },
  { id: "pam-g1", typ: "paminnelse", lage: "av", schema: { steg: "timme", minut: 30 }, nastaKorning: null, senast: { tid: new Date(2026, 10, 22, 9, 30), utfall: "fel", kod: "bank-nere" } },
];

function oppetLofte() {
  /** @type {(v?: unknown) => void} */ let klar = () => {};
  const p = new Promise((a) => {
    klar = a;
  });
  return { p, klar };
}

describe("OpsJobb", () => {
  it("ritar en rad per jobb: namn, nästa körning och senaste utfallet på en rad", () => {
    render(<OpsJobb jobb={JOBB} typer={TYPER} onSpara={vi.fn()} onKorNu={vi.fn()} kanAndra />);
    const bank = /** @type {HTMLElement} */ (document.querySelector("[data-jobb='bank-g1']"));
    expect(within(bank).getByText("Banksynk")).toBeInTheDocument();
    expect(within(bank).getByText("Nästa körning: 24 nov 06:15")).toBeInTheDocument();
    expect(within(bank).getByText("Senast 23 nov 06:15: 12 påbörjade, 12 bekräftade")).toBeInTheDocument();
    const pam = /** @type {HTMLElement} */ (document.querySelector("[data-jobb='pam-g1']"));
    expect(within(pam).getByText("Nästa körning: inte, jobbet är av")).toBeInTheDocument();
    expect(within(pam).getByText("Senast 22 nov 09:30: fel (bank-nere)")).toBeInTheDocument();
    expect(screen.getByRole("tablist", { name: "Läge för Banksynk" })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Hur ofta Banksynk körs" })).toHaveTextContent("Varje dag");
    expect(screen.getByRole("combobox", { name: "Tid för Banksynk" })).toHaveTextContent("06:15");
    expect(screen.getByRole("combobox", { name: "Minut för Påminnelse" })).toHaveTextContent(":30");
  });

  it("ett jobb som aldrig körts säger det, och tom lista är ett tomt läge", () => {
    const { unmount } = render(<OpsJobb jobb={[{ id: "a", typ: "bank", lage: "prov", schema: { steg: "dag", tid: "06:00" } }]} typer={TYPER} onSpara={vi.fn()} onKorNu={vi.fn()} kanAndra />);
    expect(screen.getByText("Senast: har inte körts")).toBeInTheDocument();
    expect(screen.getByText("Nästa körning: inte planerad")).toBeInTheDocument();
    unmount();
    render(<OpsJobb jobb={[]} typer={TYPER} onSpara={vi.fn()} onKorNu={vi.fn()} kanAndra />);
    expect(screen.getByRole("status")).toHaveTextContent("Inga jobb ännu");
  });

  it("utan kanAndra är raden text: inga väljare, inget läge att byta och ingen Kör nu", () => {
    render(<OpsJobb jobb={JOBB} typer={TYPER} onSpara={vi.fn()} onKorNu={vi.fn()} kanAndra={false} />);
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(screen.queryByRole("tablist")).toBeNull();
    expect(screen.queryByRole("button", { name: /Kör/ })).toBeNull();
    expect(screen.getByText("Skarpt. Varje dag 06:15")).toBeInTheDocument();
    expect(screen.getByText("Av. Varje timme kl :30")).toBeInTheDocument();
  });

  it("Kör nu anropar onKorNu, väntar med Kör… och är av för ett avslaget jobb", async () => {
    const l = oppetLofte();
    const onKorNu = vi.fn(() => l.p);
    render(<OpsJobb jobb={JOBB} typer={TYPER} onSpara={vi.fn()} onKorNu={onKorNu} kanAndra />);
    const knapp = screen.getByRole("button", { name: "Kör Banksynk nu" });
    fireEvent.click(knapp);
    expect(onKorNu).toHaveBeenCalledWith("bank-g1");
    expect(knapp.getAttribute("aria-busy")).toBe("true");
    expect(knapp).toHaveTextContent("Kör…");
    await act(async () => {
      l.klar();
      await l.p;
    });
    expect(knapp.getAttribute("aria-busy")).toBeNull();
    expect(screen.getByRole("button", { name: "Kör Påminnelse nu" })).toBeDisabled();
  });

  it("ett fel från Kör nu står vid raden", async () => {
    render(<OpsJobb jobb={JOBB} typer={TYPER} onSpara={vi.fn()} onKorNu={() => Promise.reject(new Error("nej"))} kanAndra />);
    fireEvent.click(screen.getByRole("button", { name: "Kör Banksynk nu" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Jobbet kunde inte startas.");
  });

  it("läget sparas när det väljs, med Sparar… medan servern svarar", async () => {
    const l = oppetLofte();
    const onSpara = vi.fn(() => l.p);
    render(<OpsJobb jobb={JOBB} typer={TYPER} onSpara={onSpara} onKorNu={vi.fn()} kanAndra />);
    fireEvent.click(within(screen.getByRole("tablist", { name: "Läge för Banksynk" })).getByRole("tab", { name: "Prov" }));
    expect(onSpara).toHaveBeenCalledWith({ id: "bank-g1", typ: "bank", lage: "prov", schema: { steg: "dag", tid: "06:15" } });
    expect(screen.getByText("Sparar…")).toBeInTheDocument();
    await act(async () => {
      l.klar();
      await l.p;
    });
    expect(screen.queryByText("Sparar…")).toBeNull();
  });

  it("stegväljaren visar bara typens steg, och ett byte sparar ett helt schema", async () => {
    const user = userEvent.setup();
    const onSpara = vi.fn(() => Promise.resolve());
    render(<OpsJobb jobb={JOBB} typer={TYPER} onSpara={onSpara} onKorNu={vi.fn()} kanAndra />);
    await user.click(screen.getByRole("combobox", { name: "Hur ofta Banksynk körs" }));
    expect(screen.queryByRole("option", { name: "Varje timme" })).toBeNull();
    await user.click(screen.getByRole("option", { name: "Varje vecka" }));
    expect(onSpara).toHaveBeenCalledWith({ id: "bank-g1", typ: "bank", lage: "skarp", schema: { steg: "vecka", tid: "06:15", veckodag: 1 } });
  });

  it("ett fel från onSpara står vid raden", async () => {
    render(<OpsJobb jobb={JOBB} typer={TYPER} onSpara={() => Promise.reject(new Error("nej"))} onKorNu={vi.fn()} kanAndra />);
    fireEvent.click(within(screen.getByRole("tablist", { name: "Läge för Banksynk" })).getByRole("tab", { name: "Av" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Ändringen kunde inte sparas.");
  });

  it("jobbschemaForSteg behåller tiden och ger stegets förval", () => {
    const s = { steg: /** @type {const} */ ("dag"), tid: "07:45" };
    expect(jobbschemaForSteg("timme", s)).toEqual({ steg: "timme", minut: 45 });
    expect(jobbschemaForSteg("manad", s)).toEqual({ steg: "manad", tid: "07:45", dag: 1 });
    expect(jobbschemaForSteg("dag", { steg: "vecka", tid: "07:45", veckodag: 3 })).toEqual({ steg: "dag", tid: "07:45" });
  });
});

/**
 * Av och På (0.283.0, cllp/lifehub.app#1049). CP 2026-12-01: "Det står av, sedan prov och sedan skarpt. Jag tycker att det kan bli
 * otydligt för den som inte riktigt är så teknisk." `lagen` väljer lägena, `tillagg` är appens plats i raden.
 */
describe("OpsJobb med lagen och tillagg (0.283.0)", () => {
  const AV_PA = /** @type {const} */ (["av", "skarp"]);
  const PROV = {
    id: "prov-g1",
    typ: "bank",
    lage: /** @type {const} */ ("prov"),
    schema: { steg: /** @type {const} */ ("dag"), tid: "05:00" },
    nastaKorning: new Date(2026, 10, 25, 5, 0),
    senast: null,
  };

  it("utan lagen ritas Av, Prov och Skarpt som förut, och ingen växel", () => {
    render(<OpsJobb jobb={JOBB} typer={TYPER} onSpara={vi.fn()} onKorNu={vi.fn()} kanAndra />);
    const lage = screen.getByRole("tablist", { name: "Läge för Banksynk" });
    expect(within(lage).getAllByRole("tab").map((t) => t.textContent)).toEqual(["Av", "Prov", "Skarpt"]);
    expect(screen.queryByRole("switch")).toBeNull();
    expect(screen.getByRole("button", { name: "Kör Påminnelse nu" })).toBeDisabled();
  });

  it("med lagen av och skarp är läget en växel På, och den skriver skarp eller av", async () => {
    const onSpara = vi.fn(() => Promise.resolve());
    render(<OpsJobb jobb={JOBB} typer={TYPER} onSpara={onSpara} onKorNu={vi.fn()} kanAndra lagen={AV_PA} />);
    expect(screen.queryByRole("tablist")).toBeNull();
    const bank = within(screen.getByRole("group", { name: "Läge för Banksynk" })).getByRole("switch", { name: "På" });
    const pam = within(screen.getByRole("group", { name: "Läge för Påminnelse" })).getByRole("switch", { name: "På" });
    expect(bank).toBeChecked();
    expect(pam).not.toBeChecked();
    await act(async () => {
      fireEvent.click(pam);
    });
    expect(onSpara).toHaveBeenLastCalledWith({ id: "pam-g1", typ: "paminnelse", lage: "skarp", schema: { steg: "timme", minut: 30 } });
    await act(async () => {
      fireEvent.click(bank);
    });
    expect(onSpara).toHaveBeenLastCalledWith({ id: "bank-g1", typ: "bank", lage: "av", schema: { steg: "dag", tid: "06:15" } });
  });

  it("med lagen syns Kör nu bara när jobbet är på", () => {
    render(<OpsJobb jobb={JOBB} typer={TYPER} onSpara={vi.fn()} onKorNu={vi.fn()} kanAndra lagen={AV_PA} />);
    expect(screen.getByRole("button", { name: "Kör Banksynk nu" })).toBeEnabled();
    expect(screen.queryByRole("button", { name: "Kör Påminnelse nu" })).toBeNull();
  });

  it("tillagg ritas i raden under senaste utfallet, med jobbet", () => {
    const tillagg = vi.fn((/** @type {{ id: string }} */ j) => (j.id === "bank-g1" ? <button type="button">Testa</button> : null));
    render(<OpsJobb jobb={JOBB} typer={TYPER} onSpara={vi.fn()} onKorNu={vi.fn()} kanAndra lagen={AV_PA} tillagg={tillagg} />);
    const bank = /** @type {HTMLElement} */ (document.querySelector("[data-jobb='bank-g1']"));
    const del = /** @type {HTMLElement} */ (bank.querySelector("[data-jobb-tillagg]"));
    expect(within(del).getByRole("button", { name: "Testa" })).toBeInTheDocument();
    // Under senaste utfallet: raden om senaste körningen står före appens del i dokumentet.
    const senast = within(bank).getByText("Senast 23 nov 06:15: 12 påbörjade, 12 bekräftade");
    expect(senast.compareDocumentPosition(del) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(tillagg).toHaveBeenCalledWith(JOBB[0]);
    // Ett jobb appen inte har något att säga om får inget tomt omslag.
    expect(document.querySelector("[data-jobb='pam-g1'] [data-jobb-tillagg]")).toBeNull();
  });

  it("ett jobb på prov visas som Av med växeln av, utan Kör nu, och sparas som skarp eller av", async () => {
    const user = userEvent.setup();
    const onSpara = vi.fn(() => Promise.resolve());
    render(<OpsJobb jobb={[PROV]} typer={TYPER} onSpara={onSpara} onKorNu={vi.fn()} kanAndra lagen={AV_PA} />);
    const vaxel = screen.getByRole("switch", { name: "På" });
    expect(vaxel).not.toBeChecked();
    expect(screen.getByText("Nästa körning: inte, jobbet är av")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Kör/ })).toBeNull();
    // Ett byte av schema sparar det läge raden visar, inte provläget.
    await user.click(screen.getByRole("combobox", { name: "Hur ofta Banksynk körs" }));
    await user.click(screen.getByRole("option", { name: "Varje vecka" }));
    expect(onSpara).toHaveBeenLastCalledWith({ id: "prov-g1", typ: "bank", lage: "av", schema: { steg: "vecka", tid: "05:00", veckodag: 1 } });
    await act(async () => {
      fireEvent.click(vaxel);
    });
    expect(onSpara).toHaveBeenLastCalledWith({ id: "prov-g1", typ: "bank", lage: "skarp", schema: { steg: "dag", tid: "05:00" } });
  });

  it("utan kanAndra säger texten På eller Av, och On eller Off på engelska", () => {
    const { unmount } = render(<OpsJobb jobb={[...JOBB, PROV]} typer={TYPER} onSpara={vi.fn()} onKorNu={vi.fn()} lagen={AV_PA} />);
    expect(screen.queryByRole("switch")).toBeNull();
    expect(screen.getByText("På. Varje dag 06:15")).toBeInTheDocument();
    expect(screen.getByText("Av. Varje timme kl :30")).toBeInTheDocument();
    expect(screen.getByText("Av. Varje dag 05:00")).toBeInTheDocument();
    unmount();
    render(<OpsJobb jobb={JOBB} typer={TYPER} onSpara={vi.fn()} onKorNu={vi.fn()} lagen={AV_PA} sprak="en" />);
    expect(screen.getByText("On. Every day 06:15")).toBeInTheDocument();
    expect(screen.getByText("Off. Every hour at :30")).toBeInTheDocument();
  });

  it("en lista lägen vyn inte kan rita kastar", () => {
    const fel = vi.spyOn(console, "error").mockImplementation(() => {});
    for (const lagen of [["skarp"], ["prov", "skarp"], ["av", "av"], ["av", "pa"]]) {
      expect(() => render(<OpsJobb jobb={JOBB} typer={TYPER} onSpara={vi.fn()} onKorNu={vi.fn()} lagen={/** @type {any} */ (lagen)} />)).toThrow(/lagen ska ha två eller tre olika värden/);
    }
    fel.mockRestore();
  });
});
