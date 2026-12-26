import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { OpsSprakProvider } from "../components/OpsSprak.jsx";
import { OpsDatePicker } from "../components/OpsDatePicker.jsx";
import { OpsEventList } from "../components/OpsEventList.jsx";
import { OpsBanner } from "../components/OpsBanner.jsx";
import { OpsSelect } from "../components/OpsSelect.jsx";
import { OpsUtanMedlemskap } from "../components/OpsUtanMedlemskap.jsx";
import { OpsSok } from "../components/OpsSok.jsx";
import { svenskaForval } from "../../scripts/check-sprak.mjs";
import { readAttachment } from "../lib/file.js";

/**
 * cllp/lifehub.app#1769: förvalen som var svensk text följer språket. Appens egen text vinner, och utan provider är allt som förut.
 */
const pa = (sprak, barn) => render(<OpsSprakProvider sprak={sprak}>{barn}</OpsSprakProvider>);
const rad = { id: "x", title: "Faktura", when: "2 dagar sedan", daysLeft: -2 };

describe("förvalen följer språket (#1769)", () => {
  it("OpsDatePicker: ordet i fältet, på båda språken och utan provider", () => {
    const { unmount } = pa("en", <OpsDatePicker onChange={() => {}} ariaLabel="Date" />);
    expect(screen.getByText("Choose date")).toBeTruthy();
    unmount();
    render(<OpsDatePicker onChange={() => {}} ariaLabel="Datum" />);
    expect(screen.getByText("Välj datum")).toBeTruthy();
  });

  it("OpsDatePicker: datumet skrivs på språket, och appens egna ord och locale vinner", () => {
    const { unmount, container } = pa("en", <OpsDatePicker value="2026-03-12" onChange={() => {}} ariaLabel="Date" />);
    expect(container.textContent).toContain("12/03/2026");
    unmount();
    pa("en", <OpsDatePicker onChange={() => {}} ariaLabel="Date" placeholder="När?" />);
    expect(screen.getByText("När?")).toBeTruthy();
  });

  it("OpsEventList: Försenat och Overdue, och appens eget ord vinner", () => {
    const en = pa("en", <OpsEventList events={[rad]} ariaLabel="Today" />);
    expect(en.container.textContent).toContain("Overdue");
    expect(en.container.textContent).not.toContain("Försenat");
    en.unmount();
    const eget = pa("en", <OpsEventList events={[rad]} ariaLabel="Today" labels={{ forsenat: "Sent" }} />);
    expect(eget.container.textContent).toContain("Sent");
    eget.unmount();
    expect(render(<OpsEventList events={[rad]} ariaLabel="Idag" />).container.textContent).toContain("Försenat");
  });

  it("banderollen, väljaren, sidan utan medlemskap och söket på engelska", () => {
    pa(
      "en",
      <>
        <OpsBanner title="x" onDismiss={() => {}} />
        <OpsSelect options={[]} onChange={() => {}} ariaLabel="Pick" />
        <OpsUtanMedlemskap onLoggaUt={() => {}} />
        <OpsSok register={{ hamtaAlla: async () => [] }} onOppna={() => {}} />
      </>,
    );
    expect(screen.getByRole("button", { name: "Close message" })).toBeTruthy();
    expect(screen.getByText("Choose")).toBeTruthy();
    expect(screen.getByText("You are not in any group")).toBeTruthy();
    expect(screen.getByText("Type something to search.")).toBeTruthy();
  });
});

describe("check-sprak: ett nytt svenskt förval blir rött (#1769)", () => {
  it("fångar förvald prop, ?? och ||, men inte kommentarer eller engelska", () => {
    expect(svenskaForval('function X({ ord = "Välj datum" }) {}')).toHaveLength(1);
    expect(svenskaForval('const a = b.c ?? "Försenat"; const d = e || "Öppna";')).toHaveLength(2);
    expect(svenskaForval('// x = "Välj"\n/* ?? "Öppna" */\nfunction X({ a = "Choose" }) { return <b title="Stäng" />; }')).toHaveLength(0);
  });
});

describe("bilagans besked (#1769)", () => {
  const stor = () => new File(["x".repeat(2000)], "a.bin", { type: "application/octet-stream" });
  it("på engelska med sprak en, på svenska utan", async () => {
    await expect(readAttachment(stor(), { maxChars: 100, sprak: "en" })).rejects.toThrow("The file is too large");
    await expect(readAttachment(stor(), { maxChars: 100 })).rejects.toThrow("Filen är för stor");
    await expect(readAttachment(stor(), { maxChars: 100, typer: ["image/png"], sprak: "en" })).rejects.toThrow("cannot be attached here");
  });
});
