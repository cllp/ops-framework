import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { iSkalet, useHelskarm } from "../components/useHelskarm.js";

/**
 * ⛔ HÄNDELSEN (cllp/lifehub.app#1302). I Life Hubs app säger WKWebView ja till webbläsarens helskärm, och när den stängs blir sidan 104 punkter
 * för låg (mätt av mac2023 i skalet, 2026-12-17: `clientHeight` 770 mot `innerHeight` 874). I skalet ska kroken därför alltid rita lagret.
 *
 * ⛔ RÖTT UTAN ÄNDRINGEN: med användaragenten `LifeHubSkal/1` anropades `requestFullscreen` och läget blev `helskarm`.
 */

const UA_SKAL = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 LifeHubSkal/1 hubbvaxling start=my.life-hub.app";
const UA_CHROME = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

function Yta() {
  const yta = useRef(/** @type {HTMLDivElement | null} */ (null));
  const { lage, oppna } = useHelskarm(yta);
  return (
    <div ref={yta} data-yta={lage || "av"}>
      <button type="button" onClick={oppna}>
        Helskärm
      </button>
    </div>
  );
}

/** @param {string} ua */
function medAgent(ua) {
  vi.spyOn(navigator, "userAgent", "get").mockReturnValue(ua);
}

let begard;
beforeEach(() => {
  begard = vi.fn(() => Promise.resolve());
  Object.defineProperty(document, "fullscreenEnabled", { configurable: true, get: () => true });
  HTMLElement.prototype.requestFullscreen = begard;
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  delete HTMLElement.prototype.requestFullscreen;
  delete document.fullscreenEnabled;
});

describe("helskärmen i Life Hubs app (#1302)", () => {
  it("iSkalet känner igen skalets användaragent och inget annat", () => {
    expect(iSkalet({ userAgent: UA_SKAL })).toBe(true);
    expect(iSkalet({ userAgent: UA_CHROME })).toBe(false);
    expect(iSkalet({ userAgent: "" })).toBe(false);
    expect(iSkalet(undefined)).toBe(false);
  });

  it("⛔ i skalet ritas lagret och webbläsarens helskärm begärs aldrig", () => {
    medAgent(UA_SKAL);
    render(<Yta />);
    act(() => {
      fireEvent.click(screen.getByRole("button", { name: "Helskärm" }));
    });
    expect(begard).not.toHaveBeenCalled();
    expect(document.querySelector("[data-yta]")?.getAttribute("data-yta")).toBe("fonster");
  });

  it("utanför skalet används webbläsarens helskärm som förut", () => {
    medAgent(UA_CHROME);
    render(<Yta />);
    act(() => {
      fireEvent.click(screen.getByRole("button", { name: "Helskärm" }));
    });
    expect(begard).toHaveBeenCalledTimes(1);
    expect(document.querySelector("[data-yta]")?.getAttribute("data-yta")).toBe("helskarm");
  });
});
