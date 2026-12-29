import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { OpsEventList } from "../components/OpsEventList.jsx";

// Klockan är ställd: årtalet och "i går" i en tid i ord beror på dagen (cllp/lifehub.app#1840), och ett prov med riktig klocka blir rött vid årsskiftet.
beforeEach(() => void vi.useFakeTimers({ now: Date.UTC(2026, 11, 29, 11, 0), toFake: ["Date"] }));
afterEach(() => void vi.useRealTimers());

it("ritar raden som en OpsListrad, och titeln öppnar detaljerna i samma postpanel medan pilen fäller ut på plats (lifehub.app#1346)", async () => {
  render(<OpsEventList rader events={[{ id: "prov", title: "Betala fakturan", daysLeft: -1, when: "I går", slag: 1, slagLabel: "Uppgift", kind: "Uppgift", details: <p>Underlaget finns här</p>, skapadAv: { namn: "Prov Person", typ: "manniska" }, skapad: "2026-12-13T10:00:00Z" }]} />);
  const rad = screen.getByText("Betala fakturan").closest("li");
  expect(within(rad).getByText("Försenat:")).toHaveClass("sr-only");
  expect(within(rad).queryByText(/Skapad av/)).toBeNull();
  expect(rad.querySelector("[data-titel]")).toHaveClass("text-etikett", "font-medium");
  expect(rad.querySelector("[data-listrad-kant]")).toHaveClass("bg-slag-1");
  // Meta-raden står under titeln, inte ovanför.
  const meta = rad.querySelector("[data-listrad-meta]");
  expect(rad.querySelector("[data-titel]").compareDocumentPosition(meta) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  const pil = within(rad).getByRole("button", { name: "Visa detaljer för Betala fakturan" });
  fireEvent.click(pil);
  expect(within(rad).getByText("Underlaget finns här")).toBeVisible();
  fireEvent.click(within(rad).getByRole("button", { name: "Betala fakturan", exact: true }));
  const panel = await screen.findByRole("dialog");
  expect(within(panel).getByText("Underlaget finns här")).toBeInTheDocument();
  expect(panel).toHaveTextContent("Skapad av Prov Person");
});

it("behåller skapare, tid och ursprung i panelen även för en rad med registrerad källa", async () => {
  render(<OpsEventList rader radkallor={{ inkorg: { etikett: "Inkorgen" } }} events={[{ id: "inkorg:prov", title: "Kvitto taxi", slag: 1, slagLabel: "Uppgift", kind: "Uppgift", skapadAv: { namn: "ops-agent", typ: "agent" }, skapad: "2026-09-30T08:00:00Z", ursprung: { modul: "Ekonomi", url: "/inkorg", urlEtikett: "Öppna inkorgen" } }]} />);
  expect(screen.queryByText(/Skapad av/)).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Kvitto taxi", exact: true }));
  const panel = await screen.findByRole("dialog");
  expect(panel).toHaveTextContent("Skapad av ops-agent");
  expect(panel).toHaveTextContent("30 sep 10:00");
  expect(panel).toHaveTextContent("i Ekonomi");
  expect(within(panel).getByRole("link", { name: "Öppna inkorgen" })).toHaveAttribute("href", "/inkorg");
});
