import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { useRef } from "react";

import { useToppradRyms } from "../components/useToppradRyms.js";

/*
 * ⛔ #729: `huvudmeny-matt --bevisa` bevis 4 kraschade med React #185 i `useToppradRyms`.
 * Layout-effekten körs efter varje rendering och satte `lage` till ett nytt objekt även när
 * antal, bredd och tak var oförändrade. React såg alltid ett nytt värde, renderade om, mätte
 * igen, och nådde maximalt uppdateringsdjup. Det händer när raden inte ryms och taket inte
 * kan sjunka mer, till exempel när beviset tar fram ikonerna kroken gömt utan att React hinner
 * sätta tillbaka `hidden`.
 *
 * Rött före: renderingen kastar (för många omrendering). Grönt efter: taket blir 2 och stannar.
 *
 * jsdom mäter ingen layout, så raden ges mått: tre synliga ikoner, och raden ryms aldrig.
 */
const original = {
  RO: globalThis.ResizeObserver,
  sw: Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollWidth"),
  cw: Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientWidth"),
  gbcr: HTMLElement.prototype.getBoundingClientRect,
};

beforeEach(() => {
  globalThis.ResizeObserver = /** @type {any} */ (
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  );
  Object.defineProperty(HTMLElement.prototype, "clientWidth", {
    configurable: true,
    get() {
      return this.dataset.rad !== undefined ? 300 : 0;
    },
  });
  Object.defineProperty(HTMLElement.prototype, "scrollWidth", {
    configurable: true,
    get() {
      return this.dataset.rad !== undefined ? 400 : 0;
    },
  });
  HTMLElement.prototype.getBoundingClientRect = function () {
    const w = this.tagName === "A" ? 44 : 0;
    return /** @type {DOMRect} */ ({ width: w, height: 44, top: 0, left: 0, right: w, bottom: 44, x: 0, y: 0, toJSON() {} });
  };
});

afterEach(() => {
  globalThis.ResizeObserver = original.RO;
  if (original.sw) Object.defineProperty(HTMLElement.prototype, "scrollWidth", original.sw);
  if (original.cw) Object.defineProperty(HTMLElement.prototype, "clientWidth", original.cw);
  HTMLElement.prototype.getBoundingClientRect = original.gbcr;
});

function RadSomInteRyms() {
  const ref = useRef(/** @type {HTMLDivElement | null} */ (null));
  const tak = useToppradRyms(ref, 3);
  return (
    <div ref={ref} data-rad="" data-tak={tak === null ? "null" : String(tak)}>
      {[0, 1, 2].map((i) => (
        <span key={i} data-huvudmeny-plats="" style={{ display: "contents" }}>
          <a href={`#app${i}`}>app {i}</a>
        </span>
      ))}
    </div>
  );
}

describe("⛔ toppradens mätning sätter state bara när värdet ändras (#729)", () => {
  it("en rad som inte ryms och vars ikoner inte går att gömma landar på ett tak utan oändlig omrendering", () => {
    const { container } = render(<RadSomInteRyms />);
    const rad = /** @type {HTMLElement} */ (container.querySelector("[data-rad]"));
    expect(rad.dataset.tak).toBe("2");
  });
});
