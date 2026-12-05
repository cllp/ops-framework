import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { OpsInspelning } from "../components/OpsInspelning.jsx";
import { OpsSprakProvider } from "../components/OpsSprak.jsx";
afterEach(cleanup);
describe("Påminnelse efter talet, #1118", () => {
  it.each([["sv", "Påminnelse"], ["en", "Reminder"]])("lämnar talet till påminnelsen på %s utan att välja Händelse", (sprak, namn) => {
    const paminnelse = vi.fn(), handelse = vi.fn(), stang = vi.fn();
    render(<OpsSprakProvider sprak={sprak}><OpsInspelning lage="hort" niva={() => 0} sekunder={1} tak={120} framsteg={null} kanIgen={false} medText text="Köpa bröd imorgon klockan 11" onKlar={() => {}} onAvbryt={stang} onIgen={() => {}} vidare={{ paminnelse, handelse }} /></OpsSprakProvider>);
    fireEvent.click(screen.getByRole("button", { name: namn, exact: true }));
    expect(paminnelse).toHaveBeenCalledOnce();
    expect(paminnelse).toHaveBeenCalledWith(expect.objectContaining({ text: "Köpa bröd imorgon klockan 11" }));
    expect(handelse).not.toHaveBeenCalled();
    expect(stang).toHaveBeenCalledOnce();
  });
});
