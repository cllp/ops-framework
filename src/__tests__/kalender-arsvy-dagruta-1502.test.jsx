import { afterEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { useState } from "react";
import { OpsCalendar } from "../components/OpsCalendar.jsx";

/*
 * cllp/lifehub.app#1502 (CP 2026-12-25, "Ja, bygg den"): ett tryck på en dag i årsvyn öppnar en ruta med dagens poster ovanpå året, i stället för att
 * stänga året. ⛔ RÖTT UTAN ÄNDRINGEN: trycket stänger året och ingen ruta finns.
 */

const IDAG = new Date(2027, 6, 1);
const KALENDRAR = [
  { id: "barn", namn: "Barnen hos CP", farg: 2 },
  { id: "lov", namn: "Skollov", farg: 4 },
];
const POSTER = [
  { id: "v1", date: "2027-07-05", endDate: "2027-07-07", title: "Barnvecka", kalender: KALENDRAR[0] },
  { id: "h1", date: "2027-07-06", allDay: true, title: "Lovdag", kalender: KALENDRAR[1] },
  { id: "m1", date: "2027-07-06", time: "14:00", title: "Möte", kalender: KALENDRAR[0], handelseId: "e-mote" },
];

const bas = { ariaLabel: "Kalender", today: IDAG, monthsBack: 1, monthsForward: 1, entries: POSTER, kalendrar: KALENDRAR, onOppnaHandelse: () => {} };

const dagknapp = (/** @type {string} */ dag) => /** @type {HTMLElement} */ (document.querySelector(`[data-arsvy-dag="${dag}"]`));
const ruta = () => /** @type {HTMLElement | null} */ (document.querySelector("[data-ops-modal]"));
const aretSyns = () => document.querySelector("[data-ops-arsvy]") !== null;
const titlar = () => [...(ruta()?.querySelectorAll("[data-postrad]") ?? [])].map((r) => ["Barnvecka", "Lovdag", "Möte"].find((t) => r.textContent?.includes(t)));

async function oppnaDag(dag = "2027-07-06", knapp = "Visa året", aret = "Året 2027") {
  fireEvent.click(screen.getByRole("button", { name: knapp }));
  await screen.findByRole("dialog", { name: aret }, { timeout: 5000 });
  dagknapp(dag).focus();
  fireEvent.click(dagknapp(dag));
}

describe("⛔ dagrutan i årsvyn (#1502)", () => {
  it("öppnas ovanpå året med dagens namn och alla poster, i dagpanelens ordning", async () => {
    render(<OpsCalendar {...bas} />);
    await oppnaDag();
    expect(screen.getByRole("dialog", { name: "Tisdag 6 juli" })).toBe(ruta());
    expect(aretSyns()).toBe(true);
    // Rutan ligger i årets yta, så att den syns också i webbläsarens helskärm.
    expect(ruta()?.closest("[data-kalender-arsvy-yta]")).not.toBeNull();
    const iRutan = titlar();
    expect(iRutan).toHaveLength(3);
    // Samma ordning som dagpanelen ritar för samma dag.
    fireEvent.click(within(/** @type {HTMLElement} */ (ruta())).getByRole("button", { name: "Visa i kalendern" }));
    const panel = /** @type {HTMLElement} */ (document.querySelector("[data-dagpanel]"));
    expect([...panel.querySelectorAll("[data-postrad]")].map((r) => ["Barnvecka", "Lovdag", "Möte"].find((t) => r.textContent?.includes(t)))).toEqual(iRutan);
  });

  it("markerar dagen i året medan rutan är öppen", async () => {
    render(<OpsCalendar {...bas} />);
    await oppnaDag();
    expect(dagknapp("2027-07-06").getAttribute("aria-expanded")).toBe("true");
    expect(dagknapp("2027-07-06").hasAttribute("data-arsvy-vald")).toBe(true);
    expect(dagknapp("2027-07-05").hasAttribute("data-arsvy-vald")).toBe(false);
  });

  it("⛔ krysset och Escape stänger bara rutan, året står kvar och fokus går till dagen", async () => {
    render(<OpsCalendar {...bas} />);
    await oppnaDag();
    expect(ruta()?.contains(document.activeElement)).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Stäng Tisdag 6 juli" }));
    expect(ruta()).toBeNull();
    expect(aretSyns()).toBe(true);
    await waitFor(() => expect(document.activeElement).toBe(dagknapp("2027-07-06")));

    fireEvent.click(dagknapp("2027-07-06"));
    fireEvent.keyDown(/** @type {Element} */ (document.activeElement), { key: "Escape" });
    expect(ruta()).toBeNull();
    expect(aretSyns()).toBe(true);
    // Nästa Escape stänger året, som förut.
    act(() => {
      fireEvent.keyDown(document, { key: "Escape" });
    });
    expect(aretSyns()).toBe(false);
  });

  it("en tom dag säger det med dagpanelens ord", async () => {
    render(<OpsCalendar {...bas} />);
    await oppnaDag("2027-07-20");
    expect(within(/** @type {HTMLElement} */ (ruta())).getByText("Inga poster den här dagen.")).toBeTruthy();
  });

  it("en dold kalender syns inte i rutan", async () => {
    render(<OpsCalendar {...bas} />);
    fireEvent.click(screen.getByRole("button", { name: "Visa året" }));
    await screen.findByRole("dialog", { name: "Året 2027" }, { timeout: 5000 });
    fireEvent.click(screen.getByRole("button", { name: "Visa Skollov" }));
    fireEvent.click(dagknapp("2027-07-06"));
    expect(titlar()).toEqual(expect.not.arrayContaining(["Lovdag"]));
    expect(titlar()).toHaveLength(2);
  });

  it("orden är engelska i en engelsk kalender", async () => {
    render(<OpsCalendar {...bas} locale="en-GB" />);
    await oppnaDag("2027-07-20", "Show the year", "The year 2027");
    expect(screen.getByRole("dialog", { name: /^Tuesday,? 20 July$/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Show in calendar" })).toBeTruthy();
  });

  it("⛔ en händelse öppnas som i dagpanelen, och när kalendern syns igen står året och rutan kvar", async () => {
    const oppnad = vi.fn();
    function Skal() {
      const [handelse, setHandelse] = useState(/** @type {string | null} */ (null));
      // Som skalets `handelsepanel`: kalendern döljs med `hidden` medan händelsen är öppen.
      return (
        <>
          <div hidden={handelse !== null}>
            <OpsCalendar {...bas} onOppnaHandelse={(id) => { oppnad(id); setHandelse(id); }} />
          </div>
          {handelse !== null ? <button type="button" onClick={() => setHandelse(null)}>Tillbaka</button> : null}
        </>
      );
    }
    render(<Skal />);
    await oppnaDag();
    fireEvent.click(within(/** @type {HTMLElement} */ (ruta())).getByRole("link", { name: "Möte" }));
    expect(oppnad).toHaveBeenCalledWith("e-mote");
    // Ingen modal ligger kvar över händelsen, och sidan går att rulla.
    await waitFor(() => expect(ruta()).toBeNull());
    await waitFor(() => expect(document.documentElement.style.overflow).not.toBe("hidden"));
    expect(document.documentElement.hasAttribute("data-ops-arsvy-oppet")).toBe(false);
    // Escape i händelsen rör inte året bakom.
    act(() => {
      fireEvent.keyDown(document, { key: "Escape" });
    });
    fireEvent.click(screen.getByRole("button", { name: "Tillbaka" }));
    await screen.findByRole("dialog", { name: "Tisdag 6 juli" });
    expect(aretSyns()).toBe(true);
    expect(document.documentElement.hasAttribute("data-ops-arsvy-oppet")).toBe(true);
  });

  it("⛔ en app som inte döljer kalendern får ingen modal kvar ovanpå det den öppnar", async () => {
    render(<OpsCalendar {...bas} />);
    await oppnaDag();
    fireEvent.click(within(/** @type {HTMLElement} */ (ruta())).getByRole("link", { name: "Möte" }));
    expect(ruta()).toBeNull();
    expect(aretSyns()).toBe(true);
  });

  it("långtryckets meny (högerklick) ritas i årets yta, och Öppna öppnar händelsen", async () => {
    const oppnad = vi.fn();
    render(<OpsCalendar {...bas} onOppnaHandelse={oppnad} />);
    await oppnaDag();
    fireEvent.contextMenu(within(/** @type {HTMLElement} */ (ruta())).getByRole("link", { name: "Möte" }));
    const meny = await screen.findByRole("menu", { name: "Möte" });
    expect(meny.closest("[data-kalender-arsvy-yta]")).not.toBeNull();
    fireEvent.click(within(meny).getByRole("menuitem", { name: "Öppna" }));
    expect(oppnad).toHaveBeenCalledWith("e-mote");
  });

  it("en extern post öppnar läspanelen ovanpå, och rutan står kvar när den stängs", async () => {
    const extern = { id: "x1", date: "2027-07-20", title: "Tandläkaren", extern: { kalla: "Från Apple, ändras i Apple" } };
    render(<OpsCalendar {...bas} entries={[...POSTER, extern]} />);
    await oppnaDag("2027-07-20");
    fireEvent.click(within(/** @type {HTMLElement} */ (ruta())).getByRole("button", { name: "Tandläkaren" }));
    const panel = await screen.findByRole("dialog", { name: "Tandläkaren" });
    expect(panel.closest("[data-kalender-arsvy-yta]")).toBeNull();
    fireEvent.keyDown(panel, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Tandläkaren" })).toBeNull());
    expect(ruta()).not.toBeNull();
    expect(aretSyns()).toBe(true);
  });
});

describe("⛔ dagrutan i webbläsarens helskärm (#1502)", () => {
  const forr = { enabled: Object.getOwnPropertyDescriptor(document, "fullscreenEnabled"), el: Object.getOwnPropertyDescriptor(document, "fullscreenElement"), request: HTMLElement.prototype.requestFullscreen };
  afterEach(() => {
    for (const [namn, d] of /** @type {const} */ ([["fullscreenEnabled", forr.enabled], ["fullscreenElement", forr.el]])) {
      if (d) Object.defineProperty(document, namn, d);
      else delete (/** @type {any} */ (document))[namn];
    }
    HTMLElement.prototype.requestFullscreen = forr.request;
  });

  it("Escape, som webbläsaren tar själv, stänger rutan och lämnar året kvar", async () => {
    /** @type {Element | null} */
    let helskarm = null;
    Object.defineProperty(document, "fullscreenEnabled", { configurable: true, get: () => true });
    Object.defineProperty(document, "fullscreenElement", { configurable: true, get: () => helskarm });
    HTMLElement.prototype.requestFullscreen = /** @type {any} */ (
      function () {
        helskarm = this;
        return Promise.resolve();
      }
    );
    render(<OpsCalendar {...bas} />);
    await oppnaDag();
    expect(document.querySelector("[data-kalender-arsvy-yta]")?.getAttribute("data-kalender-arsvy-yta")).toBe("helskarm");
    act(() => {
      helskarm = null;
      document.dispatchEvent(new Event("fullscreenchange"));
    });
    expect(ruta()).toBeNull();
    expect(aretSyns()).toBe(true);
    expect(document.querySelector("[data-kalender-arsvy-yta]")?.getAttribute("data-kalender-arsvy-yta")).toBe("fonster");
  });
});
