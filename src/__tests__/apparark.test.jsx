import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { OpsAppShell } from "../components/OpsAppShell.jsx";
import { defineModule } from "../lib/modul.js";
import { arkRader, flyttaFore, flyttaId, flyttSida, LANGTRYCK_HALLNING_MS, LANGTRYCK_MS, medInstallningslage, ordningMedSynliga, utanInstallningslage } from "../lib/apparark.js";
import { huvudmenyPoster } from "../lib/hubb.js";

/**
 * App-arket (0.89.0).
 *
 * ⛔ jsdom mäter inte pixlar. Proven mäter att Appar inte navigerar, att den
 * tidigare fliken kommer tillbaka, att ordningen skrivs på hela listan och att
 * ett långt tryck öppnar inställningsläget. Layouten mäts separat.
 */

const I = () => <svg />;

function modul(id, namn, rutt) {
  return defineModule({
    id,
    namn: { sv: namn, en: namn },
    nav: [],
    routes: [],
    samlingar: [],
    kallor: {},
    skapar: [],
    hubb: rutt
      ? { ikon: <I />, rutt, startsida: "start", delar: [{ id: "start", namn: { sv: "Start", en: "Start" }, ikon: <I />, rutt: `${rutt}/start` }] }
      : null,
  });
}

const EKONOMI = modul("ekonomi", "Ekonomi", "/ekonomi");
const RESOR = modul("resor", "Resor", "/resor");
const INKORG = modul("inkorg", "Inkorg", null);

const fasta = { idag: { href: "/" }, kalender: { href: "/kalender" }, hub: { href: "/hub" } };

describe("adressen till inställningsläget", () => {
  it("sätter och tar bort läget utan att röra övriga parametrar eller ankaret", () => {
    expect(medInstallningslage("/ekonomi?ar=2026#kort")).toBe("/ekonomi?ar=2026&lage=installningar#kort");
    expect(utanInstallningslage("/ekonomi?ar=2026&lage=installningar#kort")).toBe("/ekonomi?ar=2026#kort");
    expect(utanInstallningslage("/ekonomi?lage=installningar")).toBe("/ekonomi");
  });

  it("ordningen skriver bara om de synliga, och en pil förbi kanten kopierar listan", () => {
    expect(ordningMedSynliga(["inkorg", "ekonomi", "resor"], ["ekonomi", "resor"], ["resor", "ekonomi"])).toEqual(["inkorg", "resor", "ekonomi"]);
    expect(flyttaId(["ekonomi"], "ekonomi", 1)).toEqual(["ekonomi"]);
    expect(() => ordningMedSynliga(["ekonomi"], ["ekonomi"], ["resor"])).toThrow(/samma moduler/);
  });

  it("ett drag hamnar på målets plats, och listan är densamma som huvudmenyn läser", () => {
    expect(flyttaFore(["ekonomi", "resor"], "ekonomi", "resor")).toEqual(["resor", "ekonomi"]);
    expect(flyttaFore(["ekonomi"], "ekonomi", "ekonomi")).toEqual(["ekonomi"]);
    const sparad = ordningMedSynliga(["inkorg", "ekonomi", "resor"], ["ekonomi", "resor"], flyttaFore(["ekonomi", "resor"], "ekonomi", "resor"));
    expect(sparad).toEqual(["inkorg", "resor", "ekonomi"]);
    expect(flyttaId(sparad, "resor", -1)).toEqual(["resor", "inkorg", "ekonomi"]);
    expect(huvudmenyPoster({ grupp: { moduler: sparad, huvudmeny: ["ekonomi", "resor"] }, moduler: [EKONOMI, RESOR] }).map((p) => p.id)).toEqual(["resor", "ekonomi"]);
  });

  it("⛔ flyttSida säger var flyttaFore lägger posten: efter målet ovanifrån, före underifrån, för varje par (cllp/lifehub.app#697)", () => {
    const lista = ["a", "b", "c", "d", "e"];
    let par = 0;
    for (const id of lista) {
      for (const mal of lista) {
        const ut = flyttaFore(lista, id, mal);
        if (id === mal) {
          expect(flyttSida(lista, id, mal)).toBeNull();
          continue;
        }
        const sida = ut.indexOf(id) < ut.indexOf(mal) ? "fore" : "efter";
        expect(ut.indexOf(id) - ut.indexOf(mal)).toBe(sida === "fore" ? -1 : 1);
        expect(flyttSida(lista, id, mal)).toBe(sida);
        par++;
      }
    }
    // Golv: alla 20 par med två olika poster prövades.
    expect(par).toBe(20);
    expect(flyttSida(lista, "a", "c")).toBe("efter");
    expect(flyttSida(["b", "c", "a", "d", "e"], "e", "b")).toBe("fore");
    expect(flyttSida(lista, "x", "c")).toBeNull();
  });

  it("arket tar med en fäst modul och hoppar över en utan kort", () => {
    const rader = arkRader({ moduler: ["inkorg", "resor", "ekonomi"], huvudmeny: ["ekonomi"] }, [EKONOMI, RESOR, INKORG]);
    expect(rader.map((r) => r.id)).toEqual(["resor", "ekonomi"]);
    expect(rader[1].fast).toBe(true);
  });
});

describe("OpsAppShell apparArk", () => {
  function skal(extra) {
    const onNavigate = vi.fn((_h, e) => e?.preventDefault?.());
    const onOrdning = vi.fn();
    const utils = render(
      <OpsAppShell
        fasta={fasta}
        moduler={[]}
        activeHref="/"
        onNavigate={onNavigate}
        apparArk={{
          moduler: [EKONOMI, RESOR, INKORG],
          grupp: { moduler: ["inkorg", "ekonomi", "resor"], huvudmeny: ["ekonomi"] },
          farAndra: true,
          onOrdning,
          ...extra?.ark,
        }}
      >
        <p>sidan</p>
      </OpsAppShell>,
    );
    return { ...utils, onNavigate, onOrdning };
  }

  it("Appar öppnar arket och navigerar inte, och stängning ger tillbaka den flik man stod på", () => {
    const { onNavigate } = skal();
    const rad = screen.getByRole("navigation", { name: "Snabbnavigering" });
    const idag = within(rad).getByRole("link", { name: "Idag" });
    expect(idag.getAttribute("aria-current")).toBe("page");
    const appar = within(rad).getByRole("button", { name: "Verktyg" });
    fireEvent.click(appar);
    expect(onNavigate).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(appar.getAttribute("aria-expanded")).toBe("true");
    expect(appar.getAttribute("aria-current")).toBe("page");
    expect(idag.getAttribute("aria-current")).toBeNull();
    const dialog = screen.getByRole("dialog");
    const handtag = dialog.querySelector("[data-ark-handtag]");
    expect(handtag).toBeTruthy();
    expect(handtag?.getAttribute("tabindex")).toBe("-1");
    expect(handtag?.className).toContain("md:hidden");
    expect(handtag?.className).toContain("outline-none");
    expect(document.activeElement).not.toBe(handtag);
    expect(dialog.querySelector("[data-ark-mal]")).toBeNull();
    expect(within(screen.getByRole("dialog")).getByRole("link", { name: "Ekonomi" })).toBeTruthy();
    expect(within(screen.getByRole("dialog")).queryByRole("link", { name: "Inkorg" })).toBeNull();
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(within(rad).getByRole("link", { name: "Idag" }).getAttribute("aria-current")).toBe("page");
    expect(within(rad).getByRole("button", { name: "Verktyg" }).getAttribute("aria-current")).toBeNull();
  });

  it("Alla verktyg öppnar hubbsidan", () => {
    const { onNavigate, onOrdning } = skal();
    fireEvent.click(within(screen.getByRole("navigation", { name: "Snabbnavigering" })).getByRole("button", { name: "Verktyg" }));
    const dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("link", { name: "Alla verktyg" }));
    expect(onNavigate).toHaveBeenCalledWith("/hub", expect.anything());
  });

  function oppnaOrdning() {
    fireEvent.click(within(screen.getByRole("navigation", { name: "Snabbnavigering" })).getByRole("button", { name: "Verktyg" }));
    fireEvent.click(screen.getByRole("button", { name: "Byt ordning" }));
    return screen.getByRole("dialog");
  }

  function idOrdning(dialog) {
    return [...dialog.querySelectorAll("[data-ark-id]")].map((el) => el.getAttribute("data-ark-id"));
  }

  it("Byt ordning visar grepp och vickning, och ikonerna står stilla tills någon flyttar dem", () => {
    skal();
    const dialog = oppnaOrdning();
    expect(dialog.querySelectorAll("[data-ark-grepp]").length).toBe(2);
    expect(dialog.querySelector("[data-ark-id='ekonomi'] .animate-vicka")).toBeTruthy();
    expect(idOrdning(dialog)).toEqual(["ekonomi", "resor"]);
  });

  it("en pil byter plats direkt, och Klar sparar hela modulistan och lämnar läget", () => {
    const { onOrdning } = skal();
    const dialog = oppnaOrdning();
    fireEvent.keyDown(within(dialog).getByRole("option", { name: "Ekonomi" }), { key: "ArrowRight" });
    expect(onOrdning).not.toHaveBeenCalled();
    expect(idOrdning(dialog)).toEqual(["resor", "ekonomi"]);
    fireEvent.click(screen.getByRole("button", { name: "Klar" }));
    expect(onOrdning).toHaveBeenCalledTimes(1);
    expect(onOrdning).toHaveBeenCalledWith(["inkorg", "resor", "ekonomi"]);
    expect(screen.getByRole("button", { name: "Byt ordning" })).toBeTruthy();
    expect(within(screen.getByRole("dialog")).queryByRole("option", { name: "Ekonomi" })).toBeNull();
    expect(idOrdning(screen.getByRole("dialog"))).toEqual(["resor", "ekonomi"]);
  });

  it("pilknapparna flyttar, och knappen vid kanten är avstängd", () => {
    const { onOrdning } = skal();
    const dialog = oppnaOrdning();
    expect(within(dialog).getByRole("button", { name: "Flytta vänster, Ekonomi" })).toBeDisabled();
    expect(within(dialog).getByRole("button", { name: "Flytta höger, Resor" })).toBeDisabled();
    fireEvent.click(within(dialog).getByRole("button", { name: "Flytta höger, Ekonomi" }));
    expect(onOrdning).not.toHaveBeenCalled();
    expect(idOrdning(dialog)).toEqual(["resor", "ekonomi"]);
  });

  it("ett pekardrag byter plats, och stängning utan Klar sparar inte", () => {
    const { onOrdning } = skal();
    const dialog = oppnaOrdning();
    const ekonomi = within(dialog).getByRole("option", { name: "Ekonomi" });
    const resor = within(dialog).getByRole("option", { name: "Resor" });
    fireEvent.pointerDown(ekonomi, { button: 0, pointerId: 1, clientX: 10, clientY: 10 });
    fireEvent.pointerMove(resor, { pointerId: 1, clientX: 80, clientY: 10 });
    expect(dialog.querySelector("[data-ark-mal='resor'], [data-ark-id='resor'][data-ark-mal]")).toBeTruthy();
    fireEvent.pointerUp(resor, { pointerId: 1, clientX: 80, clientY: 10 });
    expect(dialog.querySelector("[data-ark-mal]")).toBeNull();
    expect(idOrdning(dialog)).toEqual(["resor", "ekonomi"]);
    expect(onOrdning).not.toHaveBeenCalled();
    fireEvent.keyDown(dialog, { key: "Escape" });
    expect(onOrdning).not.toHaveBeenCalled();
    fireEvent.click(within(screen.getByRole("navigation", { name: "Snabbnavigering" })).getByRole("button", { name: "Verktyg" }));
    expect(idOrdning(screen.getByRole("dialog"))).toEqual(["ekonomi", "resor"]);
  });

  /*
   * ⛔ 0.104.0: en ordning som inte sparades visas inte. Förut låg den hållna ordningen kvar när `onOrdning` avvisade, också efter
   * att arket stängts och öppnats igen, och det såg ut som att flytten gått igenom.
   */
  for (const [namn, onOrdning] of /** @type {const} */ ([
    ["avvisar sitt löfte", () => Promise.reject(new Error("Ordningen kunde inte sparas."))],
    ["kastar direkt", () => { throw new Error("Ordningen kunde inte sparas."); }],
  ])) {
    it(`⛔ när onOrdning ${namn} syns felet, och propens ordning visas direkt och efter att arket öppnats igen`, async () => {
      skal({ ark: { onOrdning } });
      const dialog = oppnaOrdning();
      fireEvent.keyDown(within(dialog).getByRole("option", { name: "Ekonomi" }), { key: "ArrowRight" });
      expect(idOrdning(dialog)).toEqual(["resor", "ekonomi"]);
      fireEvent.click(screen.getByRole("button", { name: "Klar" }));
      await act(async () => {});
      const fel = within(screen.getByRole("dialog")).getByRole("alert");
      expect(fel.textContent).toBe("Ordningen kunde inte sparas.");
      expect(fel.className).toContain("text-danger");
      expect(idOrdning(screen.getByRole("dialog"))).toEqual(["ekonomi", "resor"]);
      fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
      fireEvent.click(within(screen.getByRole("navigation", { name: "Snabbnavigering" })).getByRole("button", { name: "Verktyg" }));
      expect(idOrdning(screen.getByRole("dialog"))).toEqual(["ekonomi", "resor"]);
    });
  }

  /*
   * ⛔ 0.104.0, granskningen av PR 384 (BÖR 2): ett äldre sparande som avvisas EFTER ett nyare rör inte det nyare. Utan skyddet
   * (`sparaForsok`) släppte det gamla avvisandet den hållna ordningen, och arket hoppade tillbaka till propens ordning med ett fel
   * som gällde en ordning ingen längre bad om. Tre synliga appar, så att två flyttar i följd ger tre olika ordningar.
   */
  it("⛔ två Klar i följd: det första avvisas efter det andra, och ordningen från det andra står kvar utan fel", async () => {
    const KALENDER = modul("kalender", "Kalender", "/kalender");
    /** @type {Array<(e: Error) => void>} */
    const avvisa = [];
    const onOrdning = vi.fn(() => new Promise((_ok, fel) => avvisa.push(fel)));
    skal({ ark: { moduler: [EKONOMI, RESOR, INKORG, KALENDER], grupp: { moduler: ["inkorg", "ekonomi", "resor", "kalender"], huvudmeny: ["ekonomi"] }, onOrdning } });
    let dialog = oppnaOrdning();
    expect(idOrdning(dialog)).toEqual(["ekonomi", "resor", "kalender"]);
    fireEvent.keyDown(within(dialog).getByRole("option", { name: "Ekonomi" }), { key: "ArrowRight" });
    fireEvent.click(screen.getByRole("button", { name: "Klar" }));
    expect(idOrdning(screen.getByRole("dialog"))).toEqual(["resor", "ekonomi", "kalender"]);
    fireEvent.click(screen.getByRole("button", { name: "Byt ordning" }));
    dialog = screen.getByRole("dialog");
    fireEvent.keyDown(within(dialog).getByRole("option", { name: "Kalender" }), { key: "ArrowLeft" });
    fireEvent.click(screen.getByRole("button", { name: "Klar" }));
    expect(onOrdning).toHaveBeenCalledTimes(2);
    expect(idOrdning(screen.getByRole("dialog"))).toEqual(["resor", "kalender", "ekonomi"]);
    await act(async () => {
      avvisa[0](new Error("Den första ordningen kunde inte sparas."));
    });
    expect(within(screen.getByRole("dialog")).queryByRole("alert")).toBeNull();
    expect(idOrdning(screen.getByRole("dialog"))).toEqual(["resor", "kalender", "ekonomi"]);
  });

  it("ett långt tryck öppnar inställningsläget", () => {
    vi.useFakeTimers();
    try {
      const { onNavigate } = skal();
      fireEvent.click(within(screen.getByRole("navigation", { name: "Snabbnavigering" })).getByRole("button", { name: "Verktyg" }));
      const ekonomi = within(screen.getByRole("dialog")).getByRole("link", { name: "Ekonomi" });
      fireEvent.pointerDown(ekonomi);
      act(() => { vi.advanceTimersByTime(500); });
      // ⛔ Aldrig null: appens onNavigate anropar preventDefault() på det den får, och kastade.
    expect(onNavigate).toHaveBeenCalledWith("/ekonomi?lage=installningar", expect.objectContaining({ preventDefault: expect.any(Function) }));
    } finally {
      vi.useRealTimers();
    }
  });

  it("⛔ #1340: rutan går genom ramverkets långtryck: hålltiden, Shift+F10, aria-keyshortcuts och ett svalt klick", () => {
    vi.useFakeTimers();
    try {
      const { onNavigate } = skal();
      fireEvent.click(within(screen.getByRole("navigation", { name: "Snabbnavigering" })).getByRole("button", { name: "Verktyg" }));
      const ekonomi = within(screen.getByRole("dialog")).getByRole("link", { name: "Ekonomi" });
      expect(ekonomi).toHaveAttribute("aria-keyshortcuts", "Shift+F10");
      fireEvent.pointerDown(ekonomi);
      act(() => { vi.advanceTimersByTime(LANGTRYCK_MS - 1); });
      expect(onNavigate).not.toHaveBeenCalled();
      act(() => { vi.advanceTimersByTime(LANGTRYCK_HALLNING_MS); });
      expect(onNavigate).toHaveBeenCalledTimes(1);
      fireEvent.pointerUp(ekonomi);
      fireEvent.click(ekonomi);
      expect(onNavigate).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it("⛔ #1340: Shift+F10 öppnar inställningsläget, som Shift+Enter", () => {
    const { onNavigate } = skal();
    fireEvent.click(within(screen.getByRole("navigation", { name: "Snabbnavigering" })).getByRole("button", { name: "Verktyg" }));
    fireEvent.keyDown(within(screen.getByRole("dialog")).getByRole("link", { name: "Ekonomi" }), { key: "F10", shiftKey: true });
    // ⛔ Aldrig null: appens onNavigate anropar preventDefault() på det den får, och kastade.
    expect(onNavigate).toHaveBeenCalledWith("/ekonomi?lage=installningar", expect.objectContaining({ preventDefault: expect.any(Function) }));
  });

  it("skift-enter öppnar inställningsläget", () => {
    const { onNavigate } = skal();
    fireEvent.click(within(screen.getByRole("navigation", { name: "Snabbnavigering" })).getByRole("button", { name: "Verktyg" }));
    fireEvent.keyDown(within(screen.getByRole("dialog")).getByRole("link", { name: "Ekonomi" }), { key: "Enter", shiftKey: true });
    expect(onNavigate).toHaveBeenCalledWith("/ekonomi?lage=installningar", expect.anything());
  });

  it("⛔ lifehub.app#1853: skalet skickar `utanInstallningar` vidare, och en annan form än en lista kastas", () => {
    const { onNavigate } = skal({ ark: { utanInstallningar: ["ekonomi"] } });
    fireEvent.click(within(screen.getByRole("navigation", { name: "Snabbnavigering" })).getByRole("button", { name: "Verktyg" }));
    const dialog = screen.getByRole("dialog");
    fireEvent.keyDown(within(dialog).getByRole("link", { name: "Ekonomi" }), { key: "Enter", shiftKey: true });
    expect(onNavigate).not.toHaveBeenCalled();
    const tyst = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      expect(() => skal({ ark: { utanInstallningar: "ekonomi" } })).toThrow(/utanInstallningar måste vara en lista/);
    } finally {
      tyst.mockRestore();
    }
  });

  it("utan farAndra finns ingen Byt ordning, och utan farAndra alls kastas det", () => {
    const { unmount } = render(
      <OpsAppShell
        fasta={fasta}
        moduler={[]}
        activeHref="/"
        apparArk={{ moduler: [EKONOMI], grupp: { moduler: ["ekonomi"] }, farAndra: false }}
      >
        <p>sidan</p>
      </OpsAppShell>,
    );
    fireEvent.click(within(screen.getByRole("navigation", { name: "Snabbnavigering" })).getByRole("button", { name: "Verktyg" }));
    expect(screen.queryByRole("button", { name: "Byt ordning" })).toBeNull();
    unmount();
    const tyst = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      expect(() => render(
        <OpsAppShell fasta={fasta} moduler={[]} activeHref="/" apparArk={{ moduler: [], grupp: { moduler: [] } }}>
          <p />
        </OpsAppShell>,
      )).toThrow(/farAndra krävs/);
    } finally {
      tyst.mockRestore();
    }
  });
});
