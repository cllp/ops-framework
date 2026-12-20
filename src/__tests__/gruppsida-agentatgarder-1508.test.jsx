import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { OpsGruppSida } from "../components/OpsGruppSida.jsx";

const grupp = { id: "g", namn: "Provgrupp", roll: "agare" };
const agenter = [{ id: "a", namn: "Assistenten", status: "aktiv" }, { id: "b", namn: "Min agent", status: "aktiv", konto: true }];

describe("agenternas gemensamma åtgärdsmeny (#1508)", () => {
  it("har samma menyingång som en medlem och bevarar skrivningens mottagare", () => {
    const skriv = vi.fn();
    render(<OpsGruppSida grupp={grupp} medlemmar={[{ id: "u", namn: "Person", roll: "medlem" }]} agenter={agenter} onSkrivTillAgent={skriv} />);
    expect(screen.getByRole("heading", { name: /Medlemmar inklusive AI \(3\)/ })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Åtgärder för Assistenten" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Skriv till Assistenten" }));
    expect(skriv).toHaveBeenCalledWith("a");
    expect(screen.queryByRole("button", { name: "Skriv till Assistenten" })).toBeNull();
  });

  it("låter appen ge rätt åtgärder till egna agenter utan att skapa en andra lista", () => {
    const taBort = vi.fn();
    render(<OpsGruppSida grupp={grupp} agenter={agenter} agentAtgarder={(a) => a.id === "b" ? [{ id: "ta-bort", etikett: "Ta bort ur gruppen", onValj: taBort }] : []} />);
    fireEvent.click(screen.getByRole("button", { name: "Åtgärder för Min agent" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Ta bort ur gruppen" }));
    expect(taBort).toHaveBeenCalledTimes(1);
    expect(document.querySelectorAll("[data-agentrad]")).toHaveLength(2);
  });
  it("säger även på engelska att AI ingår i antalet", () => {
    render(<OpsGruppSida grupp={grupp} agenter={agenter} sprak="en" />);
    expect(screen.getByRole("heading", { name: "Members including AI (2)" })).toBeTruthy();
  });

});
