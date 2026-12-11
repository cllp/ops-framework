import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";

// Nätets väntan ersätts av ett styrt löfte. Panelen efter hämtningen är den riktiga.
let idle;
beforeEach(() => {
  idle = [];
  vi.stubGlobal("requestIdleCallback", (f) => { idle.push(f); return idle.length; });
  vi.stubGlobal("cancelIdleCallback", () => {});
  vi.stubGlobal("matchMedia", (q) => ({ matches: q.includes("47.99rem"), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));
  vi.resetModules();
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); vi.resetModules(); vi.doUnmock("../components/OpsGruppanelGlas.jsx"); });

const props = { grupper: [{ id: "g1", namn: "Provgrupp", roll: "medlem" }], aktiv: "g1", onValj() {}, onOppen() {} };
async function beredskap(gate = Promise.resolve()) {
  const utvarderad = vi.fn();
  vi.doMock("../components/OpsGruppanelGlas.jsx", async () => {
    utvarderad();
    await gate;
    return vi.importActual("../components/OpsGruppanelGlas.jsx");
  });
  const { OpsGruppanelGlasLat } = await import("../components/OpsGruppanelGlasLat.jsx");
  return { Panel: OpsGruppanelGlasLat, utvarderad };
}

describe("Gruppanelens kod efter första vyn, del av #1276", () => {
  it("läser inte panelens kod i första vyn, men förladdar när webbläsaren är ledig", async () => {
    const { Panel, utvarderad } = await beredskap();
    render(<Panel {...props} oppen={false} />);
    expect(utvarderad).not.toHaveBeenCalled();
    expect(idle).toHaveLength(1);
    idle[0]();
    await waitFor(() => expect(utvarderad).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("visar väntan vid ett tidigt tryck, tillåter stängning under väntan och öppnar samma panel sedan", async () => {
    let klar;
    const gate = new Promise((resolve) => { klar = resolve; });
    const { Panel, utvarderad } = await beredskap(gate);
    const { rerender } = render(<Panel {...props} oppen />);
    expect(screen.getByText("Öppnar grupper")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).toBeNull();
    rerender(<Panel {...props} oppen={false} />);
    expect(screen.queryByText("Öppnar grupper")).toBeNull();
    await act(async () => { klar(); });
    rerender(<Panel {...props} oppen />);
    expect(await screen.findByRole("dialog", { name: "Byt grupp" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Provgrupp" })).toBeInTheDocument();
    expect(utvarderad).toHaveBeenCalledTimes(1);
  });

  it("behåller öppningen i ett styrt skal när panelen monteras innan skärmbredden har mätts", async () => {
    let klar;
    const gate = new Promise((resolve) => { klar = resolve; });
    const { Panel } = await beredskap(gate);
    function Skal() {
      const [oppen, setOppen] = useState(true);
      return <Panel {...props} oppen={oppen} onOppen={setOppen} />;
    }
    render(<Skal />);
    expect(screen.getByText("Öppnar grupper")).toBeInTheDocument();
    await act(async () => { klar(); });
    expect(await screen.findByRole("dialog", { name: "Byt grupp" })).toBeInTheDocument();
  });

  it("visar ett tydligt fel om panelens kod inte kan hämtas", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { Panel } = await beredskap(Promise.resolve());
    // Byt den ännu inte hämtade nätmodulen mot ett riktigt avvisat importförsök.
    vi.doMock("../components/OpsGruppanelGlas.jsx", () => { throw new Error("Nätet föll"); });
    render(<Panel {...props} oppen />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Grupperna gick inte att öppna. Ladda om sidan.");
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
