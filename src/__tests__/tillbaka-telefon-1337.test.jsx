import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { OpsHubTillbaka } from "../components/OpsTillbaka.jsx";

// ⛔ lifehub.app#1337 (CP 2026-12-15): på telefonen tar verktyget hela ytan. Tillbaka-raden döljs under `md`, där bottenraden har Verktyg,
// och står kvar från `md`, där ingen bottenrad finns. jsdom kör ingen CSS, så provet läser klasserna. Skärmbilden på 390 px tar svepet (#1338).
describe("Tillbaka-raden på telefonen (lifehub.app#1337)", () => {
  it("är dold under md och synlig från md", () => {
    render(<OpsHubTillbaka hubHref="/verktyg" etikett="Meddelanden" rubrik />);
    const nav = /** @type {HTMLElement} */ (document.querySelector("[data-tillbaka-lank]"));
    expect(nav).not.toBeNull();
    expect(nav.className.split(/\s+/)).toEqual(expect.arrayContaining(["hidden", "md:block"]));
    expect(document.querySelector("h1")?.textContent).toBe("Meddelanden");
  });

  it("står kvar på telefonen när den leder till en mellansida (granskningen av PR 742)", () => {
    render(<OpsHubTillbaka hubHref="/verktyg" etikett="Kategori" steg={[{ href: "/verktyg/ekonomi", label: "Ekonomi" }]} />);
    const nav = /** @type {HTMLElement} */ (document.querySelector("[data-tillbaka-lank]"));
    expect(nav.className.split(/\s+/)).not.toContain("hidden");
    expect(nav.querySelector("a")?.getAttribute("href")).toBe("/verktyg/ekonomi");
  });
});
