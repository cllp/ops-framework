import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { OfficeForhandsvisning } from "../components/OfficeForhandsvisning.jsx";
import { OpsBibliotek } from "../components/OpsBibliotek.jsx";
import { byggPost, officefilSort } from "../lib/bibliotek.js";
import { docxFil, pptxFil, xlsxFil } from "./hjalp/officezip.js";

/*
 * Excel, Word och PowerPoint i Biblioteket visas tolkade (0.277.0, cllp/lifehub.app#884). Röda före 0.277.0: ett Office-dokument visade bara filnamnet och
 * Ladda ned. ⛔ SYNTETISKA FILER, byggda av provet (`hjalp/officezip.js`).
 *
 * Mutationer: utan `officefilSort` i detaljen syns bara filnamnet (provet genom `OpsBibliotek` blir rött). Med filens text som HTML (`dangerouslySetInnerHTML`)
 * blir `<inga>` ett element och provet om texten rött.
 */

const tid = 1_700_000_000_000;
const skapare = { uid: "uid-1", namn: "Kim", typ: "manniska", kalla: "bibliotek" };
const JAG = { uid: "uid-1", roll: "medlem" };
const post = (/** @type {string} */ namn, /** @type {string} */ mime) => ({ ...byggPost({ groupId: "cps-ab", typ: "fil", rubrik: "Filen", fil: { sokvag: `g/a/${namn}`, namn, mime, byte: 100, klar: true }, skapadAv: skapare, skapad: tid, andrad: tid }), id: "f1" });
const blob = (/** @type {Uint8Array} */ b) => new Blob([b]);

describe("⛔ Office-dokument i Biblioteket visas tolkade (#884)", () => {
  it("officefilSort känner typen och ändelsen, och inte de äldre formaten", () => {
    expect(officefilSort({ fil: { mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" } })).toBe("xlsx");
    expect(officefilSort({ fil: { namn: "Protokoll.DOCX", mime: "" } })).toBe("docx");
    expect(officefilSort({ fil: { namn: "Plan.pptx", mime: "application/octet-stream" } })).toBe("pptx");
    expect(officefilSort({ fil: { namn: "Gammal.doc", mime: "application/msword" } })).toBe(null);
    expect(officefilSort({ fil: { namn: "a.pdf", mime: "application/pdf" } })).toBe(null);
  });

  it("en Word-fil i detaljen visar rubriker, stycken, punkter och tabellen som text, med Ladda ned under", async () => {
    const p = post("protokoll.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
    const { container } = render(<OpsBibliotek poster={[p]} vald={p} jag={JAG} onOppna={() => {}} onStang={() => {}} onSkapa={() => {}} onSpara={() => {}} hubHref="/hub" filUrl={() => "https://lagring.example/x"} hamtaFil={vi.fn(async () => blob(docxFil()))} />);
    await waitFor(() => expect(container.querySelector("[data-bibliotek-office=docx]")).not.toBeNull(), { timeout: 3000 });
    const region = screen.getByRole("region", { name: "Innehållet i Filen" });
    expect(within(region).getByRole("heading", { name: "Årsmöte 2026" })).toBeInTheDocument();
    expect(within(region).getByRole("heading", { name: "Beslut" }).tagName).toBe("H4");
    expect(within(region).getByText("Mötet öppnades kl 18 & <inga> fler")).toBeInTheDocument();
    expect(region.querySelector("inga")).toBeNull();
    expect(within(region).getByText("Budgeten antogs")).toBeInTheDocument();
    expect(within(region).getByText("Ordförande")).toBeInTheDocument();
    expect(within(region).queryByText(/struket/)).toBeNull();
    expect(within(region).queryAllByRole("link")).toHaveLength(0);
    expect(screen.getByRole("button", { name: "Ladda ned" })).toBeInTheDocument();
  });

  it("en Excel-fil visar bladen som flikar och bladet som tabell, med decimalkomma, SANT och formelns värde", async () => {
    render(<OfficeForhandsvisning hamta={async () => blob(xlsxFil())} sokvag="g/a/budget.xlsx" namn="Budget" sort="xlsx" />);
    const region = await screen.findByRole("region", { name: "Innehållet i Budget" });
    expect(within(region).getByRole("tab", { name: "Budget 2026" })).toBeInTheDocument();
    const tabell = within(region).getByRole("table");
    expect(within(tabell).getByRole("columnheader", { name: "D" })).toBeInTheDocument();
    expect(within(tabell).getByText("Hyra lokal")).toBeInTheDocument();
    expect(within(tabell).getByText("12500,5")).toBeInTheDocument();
    expect(within(tabell).getByText("25001")).toBeInTheDocument();
    expect(within(tabell).getByText("SANT")).toBeInTheDocument();
    expect(within(tabell).getByText("2026-12-01")).toBeInTheDocument();
    expect(within(region).getByText("Formler visas med sitt sparade värde.")).toBeInTheDocument();
    const dolt = within(region).getByRole("tab", { name: "Gömt (dolt)" });
    fireEvent.mouseDown(dolt);
    fireEvent.click(dolt);
    await waitFor(() => expect(within(region).getByText("dold")).toBeInTheDocument());
  });

  it("en PowerPoint visar bild för bild i presentationens ordning, med anteckningar och dold bild", async () => {
    render(<OfficeForhandsvisning hamta={async () => blob(pptxFil())} sokvag="g/a/plan.pptx" namn="Plan" sort="pptx" />);
    const region = await screen.findByRole("region", { name: "Innehållet i Plan" });
    const bilder = within(region).getAllByRole("listitem").filter((li) => li.hasAttribute("data-office-bild"));
    expect(bilder.map((b) => within(b).queryByRole("heading")?.textContent)).toEqual(["Verksamhetsplan", "Mål", "Reserv"]);
    expect(within(bilder[1]).getByText("Minst 40")).toBeInTheDocument();
    expect(within(bilder[1]).getByText("1 bildfil på bilden visas inte.")).toBeInTheDocument();
    expect(within(bilder[2]).getByText("Bild 3, dold")).toBeInTheDocument();
    expect(within(bilder[2]).getByText("Anteckningar: Säg detta högt")).toBeInTheDocument();
  });

  it("avkortning, fel sort och ett lösenordsskyddat dokument sägs, och felet från hämtningen syns", async () => {
    const { unmount } = render(<OfficeForhandsvisning hamta={async () => blob(pptxFil({ antal: 300 }))} sokvag="a" namn="Lång" sort="pptx" />);
    expect(await screen.findByText("Presentationen har 303 bilder, och de första 300 visas.")).toBeInTheDocument();
    unmount();
    const b = render(<OfficeForhandsvisning hamta={async () => blob(xlsxFil())} sokvag="b" namn="Fel" sort="docx" />);
    expect(await screen.findByText("Filen går inte att läsa som ett Word-dokument. Ladda ned den.")).toBeInTheDocument();
    b.unmount();
    const c = render(<OfficeForhandsvisning hamta={async () => blob(new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1, 0, 0]))} sokvag="c" namn="Skyddad" sort="xlsx" />);
    expect(await screen.findByText("Dokumentet är lösenordsskyddat eller sparat i ett äldre format, och visas inte här. Ladda ned det.")).toBeInTheDocument();
    c.unmount();
    render(<OfficeForhandsvisning hamta={async () => { throw new Error("nät"); }} sokvag="d" namn="d" sort="docx" />);
    expect((await screen.findByRole("alert")).textContent).toMatch(/^Dokumentet gick inte att visa\./);
  });
});
