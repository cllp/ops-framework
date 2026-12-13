import { describe, it, expect, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { OpsToastProvider, useOpsToast } from "../components/OpsToast.jsx";
function Visa() {
  const { show } = useOpsToast();
  return <button onClick={() => show({ title: "2 kalendrar kunde inte hämtas", kompakt: true, tone: "info", atgard: { etikett: "Försök igen", onKlick: igen } })}>Visa</button>;
}
const igen = vi.fn();
describe("kompakt varning, LifeHub 1310", () => {
  it("behåller hela beskedet, åtgärden och krysset i ett gemensamt kompakt läge", async () => {
    render(<OpsToastProvider><Visa /></OpsToastProvider>);
    await act(async () => fireEvent.click(screen.getByText("Visa")));
    const title = await screen.findByText("2 kalendrar kunde inte hämtas");
    const toast = title.closest("[data-toast-kompakt]");
    expect(toast).not.toBeNull();
    expect(toast.querySelector('[data-toast-atgard-ram]')).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Stäng" }));
    await waitFor(() => expect(screen.queryByText("2 kalendrar kunde inte hämtas")).toBeNull());
    expect(igen).not.toHaveBeenCalled();
  });
});
