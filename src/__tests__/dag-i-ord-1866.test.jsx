import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { OpsMeddelanden } from "../components/OpsMeddelanden.jsx";
import { createMemorySource } from "../data/adapters.js";
import { createSamtalskalla } from "../data/samtalskalla.js";
import { formatDag, formatDateTime, MISSING } from "../index.js";

/** Dagen i ord på raden i inkorgen, och den exakta tiden i `title` (cllp/lifehub.app#1866). Rött utan ändringen: "20 dec. 2026 09:12" på raden, utan title. */
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
const nu = new Date(2026, 11, 30, 0, 10);

describe("formatDag", () => {
  it("i dag, i går, dagen, och året när det är ett annat", () => {
    expect(formatDag(new Date(2026, 11, 30, 0, 5), { nu })).toBe("i dag");
    expect(formatDag(new Date(2026, 11, 29, 23, 50), { nu })).toBe("i går");
    expect(formatDag(new Date(2026, 11, 20, 9, 12), { nu })).toBe("20 dec");
    expect(formatDag(new Date(2025, 11, 20, 9, 12), { nu })).toBe("20 dec 2025");
    expect(formatDag(new Date(2026, 11, 31, 9, 12), { nu })).toBe("31 dec");
  });
  it("på engelska, och utan tid", () => {
    expect(formatDag(new Date(2026, 11, 30), { nu, sprak: "en" })).toBe("today");
    expect(formatDag(new Date(2026, 11, 29), { nu, sprak: "en" })).toBe("yesterday");
    expect(formatDag(new Date(2025, 11, 20), { nu, sprak: "en" })).toBe("20 Dec 2025");
    expect(formatDag(null)).toBe(MISSING);
  });
});

describe("raden i inkorgen", () => {
  const MEDLEMMAR = [{ userId: "anna", namn: "Anna Ek", typ: "person", status: "aktiv" }, { userId: "bo", namn: "Bo Lind", typ: "person", status: "aktiv" }];
  /** @param {number} tid @param {string} [sprak] */
  async function rita(tid, sprak) {
    vi.spyOn(window.navigator, "language", "get").mockReturnValue("sv-SE");
    const s = /** @type {any} */ (createSamtalskalla({ kalla: createMemorySource({}), klocka: () => tid }));
    const g = await s.oppnaGrupp({ groupId: "g", uid: "anna" });
    await s.skicka(g.id, { text: "Hej gruppen", av: "bo" });
    const { container } = render(<OpsMeddelanden kalla={s} uid="anna" groupId="g" gruppNamn="Alfa AB" medlemmar={/** @type {any} */ (MEDLEMMAR)} onValj={() => {}} {...(sprak ? { sprak } : {})} />);
    await screen.findByText(/Hej gruppen/);
    return waitFor(() => {
      const t = container.querySelector("[data-tid]");
      if (!t) throw new Error("ingen tid på raden");
      return t;
    });
  }
  const dagar = (/** @type {number} */ n) => new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate() - n, 12).getTime();
  for (const [namn, tid, sprak, vantat] of /** @type {const} */ ([
    ["i dag", dagar(0), undefined, "i dag"],
    ["i går", dagar(1), undefined, "i går"],
    ["i går på engelska", dagar(1), "en", "yesterday"],
    ["ett annat år", new Date(2025, 11, 20, 9, 12).getTime(), undefined, "20 dec 2025"],
  ])) {
    it(`${namn}, med exakt tid i title`, async () => {
      const t = await rita(tid, sprak);
      expect(t.textContent).toBe(vantat);
      expect(t.getAttribute("title")).toBe(formatDateTime(tid, { locale: sprak === "en" ? "en-GB" : "sv-SE" }));
    });
  }
});
