import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { OpsEventList } from "../components/OpsEventList.jsx";

it("visar små märken, rubrik och tid i ordning och öppnar detaljerna i samma postpanel utan utfällningspil", async () => {
  render(<OpsEventList rader events={[{ id: "prov", title: "Betala fakturan", daysLeft: -1, when: "I går", slag: 1, slagLabel: "Uppgift", kind: "Uppgift", details: <p>Underlaget finns här</p>, skapadAv: { namn: "Prov Person", typ: "manniska" }, skapad: "2026-12-13T10:00:00Z" }]} />);
  const rad = screen.getByText("Betala fakturan").closest("li");
  expect(within(rad).getByText("Försenat")).toBeInTheDocument();
  expect(within(rad).queryByText(/Skapad av/)).toBeNull();
  expect(rad.querySelector("button[aria-expanded]")).toBeNull();
  expect(rad.querySelector("[data-titel]")).toHaveClass("text-radrubrik");
  expect(rad.querySelector(".border-l-3.rounded-none")).not.toBeNull();
  const datum = rad.querySelector("[data-datumrad]");
  expect(rad.querySelector("[data-titel]").compareDocumentPosition(datum) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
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
  expect(panel).toHaveTextContent("2026-09-30 10:00");
  expect(panel).toHaveTextContent("i Ekonomi");
  expect(within(panel).getByRole("link", { name: "Öppna inkorgen" })).toHaveAttribute("href", "/inkorg");
});
