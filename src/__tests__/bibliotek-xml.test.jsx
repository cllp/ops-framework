import { render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { OpsBibliotek } from "../components/OpsBibliotek.jsx";
import { byggPost } from "../lib/bibliotek.js";
import { FAKTURA_TVA_SATSER, KREDITNOTA, MED_DTD, TRASIG_XML, VANLIG_XML } from "./efaktura-fixtur.js";

/*
 * En XML-fil i Biblioteket (cllp/lifehub.app#884): en e-faktura som faktura, en kreditnota som kreditnota, annan XML med indrag, och trasig XML eller
 * XML med DTD som text. Röda före den här ändringen: en .xml hade ingen förhandsvisning. Syntetiska fakturor ur `efaktura-fixtur.js`.
 */
const tid = 1_700_000_000_000;
const skapare = { uid: "uid-1", namn: "Kim", typ: "manniska", kalla: "bibliotek" };
const JAG = { uid: "uid-1", roll: "medlem" };
const post = { ...byggPost({ groupId: "cps-ab", typ: "fil", rubrik: "Fakturan", fil: { sokvag: "g/a/f.xml", namn: "f.xml", mime: "application/xml", byte: 100, klar: true }, skapadAv: skapare, skapad: tid, andrad: tid }), id: "x1" };
const visa = (/** @type {string} */ innehall) =>
  render(<OpsBibliotek poster={[post]} vald={post} jag={JAG} onOppna={() => {}} onStang={() => {}} onSkapa={() => {}} onSpara={() => {}} hubHref="/hub" filUrl={() => "https://lagring.example/x"} hamtaFil={vi.fn(async () => new Blob([innehall]))} />);
const nbsp = (/** @type {string | null | undefined} */ s) => String(s ?? "").replace(/[  ]/g, " ");

describe("XML i Biblioteket (#884)", () => {
  it("en faktura med två momssatser: rubrik, datum, parter, rader, moms per sats, att betala och betalningsuppgifter", async () => {
    const { container } = visa(FAKTURA_TVA_SATSER);
    await waitFor(() => expect(container.querySelector("[data-bibliotek-xml=faktura]")).not.toBeNull());
    const region = screen.getByRole("region", { name: "Fakturan i Fakturan" });
    expect(container.querySelector("[data-efaktura]")?.getAttribute("data-efaktura")).toBe("faktura");
    expect(container.querySelector("[data-efaktura-rubrik]")?.textContent).toBe("Faktura F-2026-0042");
    expect(within(region).getByText("Förfallodag")).toBeInTheDocument();
    expect(within(region).getByText("2026-12-15")).toBeInTheDocument();
    expect(container.querySelector("[data-efaktura-part=leverantor]")?.textContent).toContain("Påhittade Konsult AB");
    expect(container.querySelector("[data-efaktura-part=leverantor]")?.textContent).toContain("Org.nr 559999-0001");
    expect(container.querySelector("[data-efaktura-part=kopare]")?.textContent).toContain("Testköparen HB");
    const tabell = within(region).getByRole("table");
    expect(within(tabell).getAllByRole("row")).toHaveLength(3);
    expect(nbsp(tabell.textContent)).toContain("Konsulttimmar");
    expect(nbsp(tabell.textContent)).toContain("10 000,00");
    const summor = nbsp(container.querySelector("[data-efaktura-fakta=summor]")?.textContent);
    expect(summor).toContain("Belopp exklusive moms10 251,00 SEK");
    expect(summor).toContain("Moms 25 % på 10 000,00 SEK2 500,00 SEK");
    expect(summor).toContain("Moms 6 % på 251,00 SEK15,06 SEK");
    expect(nbsp(container.querySelector("[data-efaktura-attbetala]")?.textContent)).toBe("Att betala: 12 766,06 SEK");
    const betalning = container.querySelector("[data-efaktura-betalning]")?.textContent ?? "";
    expect(betalning).toContain("Bankgiro 5555-0101");
    expect(betalning).toContain("OCR eller referens 4200000000123");
    expect(betalning).toContain("IBAN SE00 5000 0000 0583 9825 7466");
    expect(screen.getByRole("button", { name: "Ladda ned" })).toBeInTheDocument();
  });

  it("en kreditnota visas som kreditnota, med vad den krediterar och Att kreditera", async () => {
    const { container } = visa(KREDITNOTA);
    await waitFor(() => expect(container.querySelector("[data-bibliotek-xml=faktura]")).not.toBeNull());
    expect(container.querySelector("[data-efaktura]")?.getAttribute("data-efaktura")).toBe("kreditnota");
    expect(container.querySelector("[data-efaktura-rubrik]")?.textContent).toBe("Kreditnota K-7");
    expect(screen.getByRole("region", { name: "Kreditnotan i Fakturan" })).toBeInTheDocument();
    expect(screen.getByText("Krediterar faktura")).toBeInTheDocument();
    expect(nbsp(container.querySelector("[data-efaktura-attbetala]")?.textContent)).toBe("Att kreditera: 1 250,00 SEK");
    expect(screen.queryByText(/^Faktura /)).toBeNull();
  });

  it("ett fält som saknas säger det", async () => {
    const { container } = visa(FAKTURA_TVA_SATSER.replace(/<cbc:DueDate>.*<\/cbc:DueDate>/, ""));
    await waitFor(() => expect(container.querySelector("[data-bibliotek-xml=faktura]")).not.toBeNull());
    const dt = screen.getByText("Förfallodag");
    expect(dt.nextElementSibling?.textContent).toBe("Saknas i filen");
  });

  it("vanlig XML visas med indrag, som text", async () => {
    const { container } = visa(VANLIG_XML);
    await waitFor(() => expect(container.querySelector("[data-bibliotek-xml=xml]")).not.toBeNull());
    const pre = container.querySelector("[data-xml-text]");
    expect(pre?.textContent).toContain('\n  <bok id="b1">\n    <titel>Röda rummet &amp; annat</titel>');
    expect(container.querySelector("katalog, bok, titel")).toBeNull();
    expect(container.querySelector("[data-xml-avkortad]")).toBeNull();
  });

  it("trasig XML visas som text, med en rad som säger det", async () => {
    const { container } = visa(TRASIG_XML);
    await waitFor(() => expect(container.querySelector("[data-bibliotek-xml=text]")).not.toBeNull());
    expect(screen.getByText("Filen går inte att läsa som XML, så den visas som text.")).toBeInTheDocument();
  });

  it("XML med DTD tolkas inte: filen visas som sin egen text, och entiteten står kvar oläst", async () => {
    const { container } = visa(MED_DTD);
    await waitFor(() => expect(container.querySelector("[data-bibliotek-text=klar]")).not.toBeNull());
    expect(container.querySelector("[data-xml-orsak]")?.getAttribute("data-xml-orsak")).toBe("dtd");
    expect(screen.getByText("Filen har en DTD, och den läses inte här. Filen visas som text.")).toBeInTheDocument();
    expect(container.textContent).toContain("&hemlig;");
    expect(container.textContent).not.toContain("root:");
  });
});
