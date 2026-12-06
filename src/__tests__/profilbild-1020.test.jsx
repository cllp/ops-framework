import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { OpsProfil } from "../components/OpsProfil.jsx";
import { BILDTYPER } from "../lib/grupp.js";
import { lagringsregelfragment } from "../lib/regler.js";

/**
 * Profilbilden tar samma bildtyper som gruppbilden, aldrig SVG (cllp/lifehub.app#1020, L3).
 * Gruppbildens regel tog bara JPEG, PNG, WEBP och GIF, med skälet "en SVG är en bild som bär skript". Profilbildens regel tog `image/.*`, alltså också en SVG,
 * och väljaren tog `image/*`. Proven mäter regeltexten, väljarens `accept` och kontrollen före uppladdningen. Regeln provas mot emulatorn i appen, där den deployas.
 */

const ANV = {
  id: "uid-1",
  namn: "Claes Philip",
  epost: "cp@staiger.se",
  bild: "",
  sprak: "sv",
  tema: /** @type {const} */ ("system"),
  telefon: "",
  stad: "",
  presentation: "",
  lankar: /** @type {{ plattform: string, url: string }[]} */ ([]),
  bildSokvag: "",
};

/** Raden med innehållstypen i ett block ur regeltexten, från `match`-raden till blockets slut. */
function typrad(text, match) {
  const start = text.indexOf(match);
  expect(start, match).toBeGreaterThan(-1);
  const block = text.slice(start, text.indexOf("\n    }\n", start));
  const rad = block.split("\n").find((r) => r.includes("contentType.matches("));
  expect(rad, `${match} saknar en typrad`).toBeTruthy();
  return /** @type {string} */ (rad).trim();
}

describe("profilbildens typer (#1020 L3)", () => {
  it("⛔ profilbildens regel tar inte en SVG, och har samma typrad som gruppbildens", () => {
    const t = lagringsregelfragment({ gruppbilder: { prefix: "gruppbilder" } });
    const profil = typrad(t, "match /profilbilder/{uid}/{fil}");
    const grupp = typrad(t, "match /gruppbilder/{gid}/{fil}");
    expect(profil).not.toContain("image/.*");
    expect(profil).toBe(grupp);
    expect(BILDTYPER).toEqual(["image/jpeg", "image/png", "image/webp", "image/gif"]);
    for (const typ of BILDTYPER) expect(profil).toContain(typ.slice("image/".length));
    expect(profil).not.toContain("svg");
  });

  it("⛔ väljaren erbjuder bara de fyra typerna", () => {
    const lagring = { laddaUpp: vi.fn(), taBort: vi.fn() };
    render(<OpsProfil anvandare={ANV} onSpara={() => {}} lagring={lagring} />);
    const filInput = /** @type {HTMLInputElement} */ (document.querySelector('input[type="file"]'));
    expect(filInput.getAttribute("accept")).toBe("image/jpeg,image/png,image/webp,image/gif");
  });

  it("⛔ en SVG vägras med ett fel som säger vilka typer som går, INNAN lagring.laddaUpp anropas", async () => {
    const lagring = { laddaUpp: vi.fn(), taBort: vi.fn() };
    render(<OpsProfil anvandare={ANV} onSpara={() => {}} lagring={lagring} />);
    const filInput = /** @type {HTMLInputElement} */ (document.querySelector('input[type="file"]'));
    const svg = new File(["<svg xmlns='http://www.w3.org/2000/svg'><script>alert(1)</script></svg>"], "bild.svg", { type: "image/svg+xml" });
    fireEvent.change(filInput, { target: { files: [svg] } });
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("JPEG, PNG, WEBP eller GIF"));
    expect(lagring.laddaUpp).not.toHaveBeenCalled();
  });

  it("en WEBP går igenom till uppladdningen", async () => {
    const lagring = { laddaUpp: vi.fn(async () => ({ url: "https://x/ny.webp", sokvag: "profilbilder/uid-1/ny.webp" })), taBort: vi.fn(async () => {}) };
    const onSpara = vi.fn(async () => {});
    render(<OpsProfil anvandare={ANV} onSpara={onSpara} lagring={lagring} />);
    const filInput = /** @type {HTMLInputElement} */ (document.querySelector('input[type="file"]'));
    fireEvent.change(filInput, { target: { files: [new File(["x"], "ny.webp", { type: "image/webp" })] } });
    await waitFor(() => expect(onSpara).toHaveBeenCalled());
    expect(lagring.laddaUpp).toHaveBeenCalled();
  });
});
