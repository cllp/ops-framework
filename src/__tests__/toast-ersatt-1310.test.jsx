import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { OpsToastProvider, useOpsToast } from "../components/OpsToast.jsx";
function Visa() {
 const { show } = useOpsToast();
 return <><button onClick={() => show({ title: "En kalender kunde inte hämtas", nyckel: "kallor", kompakt: true })}>Första felet</button>
 <button onClick={() => show({ title: "Två kalendrar kunde inte hämtas", nyckel: "kallor", kompakt: true })}>Nästa fel</button></>;
}
describe("samlade varningar, 1310", () => {
 it("uppdaterar samma varning i stället för att stapla en ruta per fel", async () => {
  render(<OpsToastProvider><Visa /></OpsToastProvider>);
  await act(async () => fireEvent.click(screen.getByText("Första felet")));
  expect(await screen.findByText("En kalender kunde inte hämtas")).toBeTruthy();
  await act(async () => fireEvent.click(screen.getByText("Nästa fel")));
  expect(await screen.findByText("Två kalendrar kunde inte hämtas")).toBeTruthy();
  expect(screen.queryByText("En kalender kunde inte hämtas")).toBeNull();
 });
});
