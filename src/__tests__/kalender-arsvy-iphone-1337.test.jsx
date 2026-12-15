import { afterEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { OpsCalendar } from "../components/OpsCalendar.jsx";

/*
 * ⛔ lifehub.app#1337 (CP 2026-12-15, skärmbild på iPhone): "Årsvyn i kalender är fortfarande svår att navigera. Den stänger när man försöker
 * scrolla." Årsvyn bad om webbläsarens helskärm, och på iPhone stänger ett svep nedåt den (se `useHelskarm`, `svepStangerHelskarm`). Rött utan
 * ändringen: `requestFullscreen` anropades och läget blev `helskarm`.
 */
const IDAG = new Date(2027, 2, 10);
const forr = {
  ua: Object.getOwnPropertyDescriptor(window.navigator, "userAgent"),
  tryck: Object.getOwnPropertyDescriptor(window.navigator, "maxTouchPoints"),
  enabled: Object.getOwnPropertyDescriptor(document, "fullscreenEnabled"),
  request: HTMLElement.prototype.requestFullscreen,
};
afterEach(() => {
  if (forr.ua) Object.defineProperty(window.navigator, "userAgent", forr.ua);
  else delete (/** @type {any} */ (window.navigator)).userAgent;
  if (forr.tryck) Object.defineProperty(window.navigator, "maxTouchPoints", forr.tryck);
  else delete (/** @type {any} */ (window.navigator)).maxTouchPoints;
  if (forr.enabled) Object.defineProperty(document, "fullscreenEnabled", forr.enabled);
  else delete (/** @type {any} */ (document)).fullscreenEnabled;
  HTMLElement.prototype.requestFullscreen = forr.request;
});

describe("årsvyn på iPhone (lifehub.app#1337)", () => {
  it("öppnas i lagret, aldrig i webbläsarens helskärm som ett svep stänger", async () => {
    Object.defineProperty(window.navigator, "userAgent", { configurable: true, get: () => "Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1" });
    Object.defineProperty(window.navigator, "maxTouchPoints", { configurable: true, get: () => 5 });
    Object.defineProperty(document, "fullscreenEnabled", { configurable: true, get: () => true });
    const request = vi.fn(() => Promise.resolve());
    HTMLElement.prototype.requestFullscreen = /** @type {any} */ (request);
    render(<OpsCalendar ariaLabel="Kalender" today={IDAG} monthsBack={1} monthsForward={1} entries={[]} kalendrar={[]} arsvy />);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Visa året" }));
    });
    await screen.findByRole("dialog", { name: "Året 2027" }, { timeout: 5000 });
    expect(request).not.toHaveBeenCalled();
    expect(document.querySelector("[data-kalender-arsvy-yta]")?.getAttribute("data-kalender-arsvy-yta")).toBe("fonster");
  });
});
