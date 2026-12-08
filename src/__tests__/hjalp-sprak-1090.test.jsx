import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { OpsHelp } from "../components/OpsHelp.jsx";
import { OpsSprakProvider } from "../components/OpsSprak.jsx";
import { OpsViewHeader } from "../components/OpsView.jsx";

/**
 * Frågetecknets ord för skärmläsaren följer språket (cllp/lifehub.app#1090, testsvepet). Svepet hörde "Visa förklaring" i en app på
 * engelska: förvalet stod på svenska i parameterlistan, och vyhuvudet skickade samma svenska ord själv.
 */
describe("OpsHelp på personens språk (#1090)", () => {
  it("⛔ förvalet är engelskt under en engelsk app", () => {
    render(<OpsSprakProvider sprak="en"><OpsHelp title={<h1>Today</h1>}>The explanation.</OpsHelp></OpsSprakProvider>);
    expect(screen.getByText("Show explanation")).toBeInTheDocument();
    expect(screen.queryByText("Visa förklaring")).toBeNull();
  });
  it("⛔ länken till hjälpsidan heter Open help på engelska", () => {
    render(<OpsSprakProvider sprak="en"><OpsHelp title={<h1>Today</h1>} href="#hjalp/idag" /></OpsSprakProvider>);
    expect(screen.getByRole("link", { name: "Open help" })).toBeInTheDocument();
  });
  it("⛔ vyhuvudet följer också språket", () => {
    render(<OpsSprakProvider sprak="en"><OpsViewHeader title="Costs" description="What leaves the company each month." /></OpsSprakProvider>);
    expect(screen.getByText("Show explanation")).toBeInTheDocument();
  });
  it("svenska utan språk, som förut", () => {
    render(<OpsViewHeader title="Kostnader" description="Förklaringen." hjalpHref="#hjalp/kostnader" />);
    expect(screen.getByRole("link", { name: "Öppna hjälpen" })).toBeInTheDocument();
    render(<OpsHelp title={<h1>Idag</h1>}>Förklaringen.</OpsHelp>);
    expect(screen.getByText("Visa förklaring")).toBeInTheDocument();
  });
  it("appens egen etikett vinner", () => {
    render(<OpsSprakProvider sprak="en"><OpsHelp title={<h1>Today</h1>} label="Why this view">Text.</OpsHelp></OpsSprakProvider>);
    expect(screen.getByText("Why this view")).toBeInTheDocument();
  });
});
