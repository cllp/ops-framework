import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { OpsCalendar } from "../components/OpsCalendar.jsx";
import { OpsAppShell } from "../components/OpsAppShell.jsx";
import { STILLA_MS } from "../lib/stillaFokus.js";

/**
 * Sidan ligger still när ett fält högst upp får fokus (cllp/lifehub.app#1315). CP 2026-12-13: "Sök i kalendern får hela toppraden att skjutas ner."
 *
 * ⛔ jsdom har ingen layout och ingen iPhone. Provet styr fältets läge och fönstrets höjd, och prövar det vi själva avgör: att fokus ges med
 * `preventScroll` när fältet syns, och att skalet lägger tillbaka sidan när den flyttats. Att iPhone då står still syns bara på en iPhone.
 */
const HOJD = 844;
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 LifeHubSkal/1";
let topp = 186;
/** @type {any} */
let fokus;

beforeEach(() => {
  topp = 186;
  Object.defineProperty(window, "innerHeight", { configurable: true, value: HOJD });
  vi.spyOn(HTMLInputElement.prototype, "getBoundingClientRect").mockImplementation(() => /** @type {any} */ ({ top: topp, bottom: topp + 36, height: 36, left: 40, right: 340, width: 300 }));
  fokus = vi.spyOn(HTMLElement.prototype, "focus");
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("fältet vi själva ger fokus", () => {
  const oppnaSok = () => {
    render(<OpsCalendar ariaLabel="Kalender" entries={[]} statusWords={{}} emptyText="Tomt" />);
    fireEvent.click(screen.getByRole("button", { name: /^Sök/ }));
    return screen.getByRole("searchbox", { name: "Sök i kalendern" });
  };

  it("⛔ Sök i kalendern får fokus utan att sidan får rullas, eftersom fältet redan syns", () => {
    const falt = oppnaSok();
    expect(document.activeElement).toBe(falt);
    const anrop = fokus.mock.calls.filter((/** @type {any} */ _, /** @type {number} */ i) => fokus.mock.contexts[i] === falt);
    expect(anrop).toEqual([[{ preventScroll: true }]]);
  });

  it("ett fält i nedre halvan kan hamna under tangentbordet, och då får webbläsaren rulla fram det", () => {
    topp = 600;
    const falt = oppnaSok();
    expect(document.activeElement).toBe(falt);
    expect(fokus.mock.calls.filter((/** @type {any} */ _, /** @type {number} */ i) => fokus.mock.contexts[i] === falt)).toEqual([[]]);
  });

  it("⛔ ingen komponent använder Reacts autoFocus, som ger fokus utan preventScroll", () => {
    const mapp = path.resolve(__dirname, "../components");
    const trasiga = fs.readdirSync(mapp).filter((f) => f.endsWith(".jsx") && /^\s*autoFocus\b|<(?:input|textarea|OpsInput)\b[^>]*\sautoFocus\b/m.test(fs.readFileSync(path.join(mapp, f), "utf8")));
    expect(trasiga).toEqual([]);
  });
});

describe("fältet personen trycker i (Sök, Meddelandens lista)", () => {
  /** @type {any} */
  let rulla;
  let y = 0;
  const flytta = (/** @type {number} */ till) => {
    y = till;
    fireEvent.scroll(window);
  };
  beforeEach(() => {
    y = 0;
    Object.defineProperty(window, "scrollY", { configurable: true, get: () => y });
    rulla = vi.spyOn(window, "scrollTo").mockImplementation((/** @type {any} */ _x, /** @type {any} */ ny) => {
      y = ny;
    });
  });
  const rita = (ua = IPHONE) => {
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue(ua);
    render(
      <OpsAppShell brand="Hubb" nav={[{ href: "/", label: "Idag" }]} activeHref="/">
        <input type="search" aria-label="Sök" />
      </OpsAppShell>,
    );
    rulla.mockClear();
    return screen.getByRole("searchbox", { name: "Sök" });
  };

  it("⛔ flyttas sidan när tangentbordet kommer läggs den tillbaka, både nedåt och förbi överkanten", () => {
    rita().focus();
    flytta(-140);
    expect(y).toBe(0);
    flytta(90);
    expect(y).toBe(0);
  });

  it("personens egen rullning, ett fält som lämnats och tiden efter tangentbordet rörs inte", () => {
    vi.useFakeTimers();
    const falt = rita();
    falt.focus();
    fireEvent.touchStart(document.body);
    flytta(90);
    expect(y).toBe(90);
    falt.blur();
    y = 0;
    falt.focus();
    falt.blur();
    flytta(90);
    expect(y).toBe(90);
    y = 0;
    falt.focus();
    vi.advanceTimersByTime(STILLA_MS + 1);
    flytta(90);
    expect(y).toBe(90);
    expect(rulla).not.toHaveBeenCalled();
  });

  it("ett fält i nedre halvan lämnas som det var", () => {
    topp = 600;
    rita().focus();
    flytta(90);
    expect(y).toBe(90);
  });
  it("på en dator gör skalet ingenting", () => {
    rita("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/140 Safari/537.36").focus();
    flytta(90);
    expect(y).toBe(90);
  });
});
