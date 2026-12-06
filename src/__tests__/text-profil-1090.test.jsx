import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { OpsHubTillbaka } from "../components/OpsTillbaka.jsx";
import { OpsModulSida } from "../components/OpsModulSida.jsx";
import { OpsHubModul } from "../components/OpsHub.jsx";
import { OpsSprakProvider } from "../components/OpsSprak.jsx";
import { BibliotekRepoLat } from "../components/BibliotekRepoLat.jsx";
import { modulTillbaka } from "../lib/modulram.js";
import { utvecklarord } from "../../scripts/check-utvecklarord.mjs";
afterEach(cleanup);
const MODUL = { id: "prov", namn: { sv: "Prov", en: "Example" }, hubb: { ikon: null, rutt: "/prov", startsida: "hem", delar: [{ id: "hem", namn: { sv: "Hem", en: "Home" }, ikon: null, rutt: "/prov/hem" }] } };
describe("tillbaka på samma språk, #1090", () => {
  it.each([["sv", "Verktyg"], ["en", "Tools"]])("förvalet följer %s", (sprak, namn) => {
    expect(modulTillbaka({ namn: "Prov", hubHref: "/verktyg", sprak }).hubEtikett).toBe(namn);
  });
  it("ett uttryckligt namn bevaras", () => {
    expect(modulTillbaka({ namn: "Prov", hubHref: "/v", hubEtikett: "Our work", sprak: "en" }).hubEtikett).toBe("Our work");
  });
  it.each(["direkt", "sida", "hubb"])("%s får ett helt engelskt skärmläsarnamn utan egen etikett", (vy) => {
    render(<OpsSprakProvider sprak="en">{vy === "direkt" ? <OpsHubTillbaka hubHref="/v" etikett="Example" /> : vy === "sida" ? <OpsModulSida modul={MODUL} activeHref="/prov/hem" hubHref="/v">Innehåll</OpsModulSida> : <OpsHubModul modul={{href:"/prov",label:"Example",children:[]}} hubHref="/v" />}</OpsSprakProvider>);
    expect(screen.getByRole("link", { name: "Back to Tools", exact: true })).toBeTruthy();
  });
  it.each([["sv", "Filer på GitHub"], ["en", "Files on GitHub"]])("GitHub-delens rubrik går att förstå (%s)", (sprak, rubrik) => {
    const lasare=vi.fn();
    render(<OpsSprakProvider sprak={sprak}><BibliotekRepoLat plats="prov" lasare={lasare} /></OpsSprakProvider>);
    expect(screen.getByRole("heading", { name: rubrik, exact: true })).toBeTruthy();
    expect(lasare).not.toHaveBeenCalled();
  });
});
describe("gemensamma textvakten fångar de rapporterade orden, #1090", () => {
  it.each(["Programåtkomst", "GitHub-kopplingen", "In the repo", "I repot", "projektets adress", "the project's address", "Back to Verktyg", "hubbens drift", "the hub's operations", "Event stream"])("fäller användartexten %s", text => {
    expect(utvecklarord(`const ORD = { rubrik: { sv: ${JSON.stringify(text)} } };`)).not.toHaveLength(0);
  });
  it("läser även projektets förklaringsfunktion och hjälptext", () => {
    expect(utvecklarord('const T = { taggBlir: (tagg) => `Taggen blir #${tagg}. Den är projektets adress.`, infoTagg: "Projektets adress." };')).toHaveLength(2);
  });
  it("släpper de begripliga orden, kommentarer och kod", () => {
    expect(utvecklarord('const ORD = { rubrik: { sv: "Anslut andra program", en: "Files on GitHub" }, infoTagg: "Taggen kopplar innehållet till projektet." }; // Programåtkomst\nconst tekniskt = "In the repo"; throw new Error("GitHub-kopplingen");')).toHaveLength(0);
  });
});

describe("profilen utan e-post (granskningen av PR 696)", () => {
  it("⛔ ett konto utan adress ritar profilen i stället för att kasta, och raden med namnet står", async () => {
    const { OpsProfil } = await import("../components/OpsProfil.jsx");
    const anv = { id: "u1", namn: "Utan adress", epost: undefined, bild: "", sprak: "sv", tema: "system", telefon: "", stad: "", presentation: "", lankar: [], bildSokvag: "" };
    render(<OpsProfil anvandare={/** @type {any} */ (anv)} onSpara={vi.fn(async () => {})} />);
    expect(screen.getAllByText("Utan adress").length).toBeGreaterThan(0);
  });
});
