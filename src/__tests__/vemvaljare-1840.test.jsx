import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { OpsSprakProvider, OpsVemValjare } from "../index.js";

/** cllp/lifehub.app#1840: en väljare för vem, människor och agenter, som rad och som blad. */
const VAL = [
  { id: "anna", namn: "Anna Ek" },
  { id: "agent_bo", namn: "Bo", agent: true, under: "Agent" },
  { id: "cia", namn: "Cia Berg", disabled: true, under: "Kan inte just nu" },
];

const rita = (props) => render(<OpsSprakProvider sprak="sv"><OpsVemValjare val={VAL} onChange={() => {}} value="" {...props} /></OpsSprakProvider>);

describe("OpsVemValjare", () => {
  it("raden visar vem som är vald, och ett val stänger bladet", () => {
    const onChange = vi.fn();
    rita({ value: "anna", onChange, title: "Ansvarig", ingenNamn: "Ingen ansvarig" });
    fireEvent.click(screen.getByRole("button", { name: "Ansvarig: Anna Ek" }));
    const blad = screen.getByRole("dialog", { name: "Ansvarig" });
    expect(within(blad).getByRole("radio", { name: /Anna Ek/ })).toHaveAttribute("aria-checked", "true");
    fireEvent.click(within(blad).getByRole("radio", { name: /Bo/ }));
    expect(onChange).toHaveBeenCalledWith("agent_bo");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("ingen går att välja, och den som inte kan går inte att trycka på", () => {
    const onChange = vi.fn();
    rita({ value: "anna", onChange, ingenNamn: "Ingen ansvarig" });
    fireEvent.click(screen.getByRole("button", { name: "Vem: Anna Ek" }));
    expect(screen.getByRole("radio", { name: /Cia Berg/ })).toBeDisabled();
    fireEvent.click(screen.getByRole("radio", { name: /Ingen ansvarig/ }));
    expect(onChange).toHaveBeenCalledWith("");
  });

  it("människor är runda och agenter fyrkantiga med antenn", () => {
    rita({ form: "ark", open: true });
    expect(screen.getByRole("radio", { name: /Bo/ }).querySelector("[data-agentmarke], [data-agentplatta], [data-antenn]")).not.toBeNull();
    expect(screen.getByRole("radio", { name: /Anna Ek/ }).querySelector("[data-agentplatta]")).toBeNull();
  });

  it("flera: ordningen syns, bladet ligger kvar till Klar", () => {
    const onChange = vi.fn();
    const onOpenChange = vi.fn();
    rita({ form: "ark", open: true, flera: true, value: ["agent_bo", "anna"], onChange, onOpenChange });
    expect(screen.getByRole("checkbox", { name: /Bo/ }).querySelector("[data-ordning]").textContent).toBe("1");
    expect(screen.getByRole("checkbox", { name: /Anna Ek/ }).querySelector("[data-ordning]").textContent).toBe("2");
    fireEvent.click(screen.getByRole("checkbox", { name: /Bo/ }));
    expect(onChange).toHaveBeenCalledWith(["anna"]);
    expect(onOpenChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Klar" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("en tom lista säger det", () => {
    rita({ val: [], form: "ark", open: true });
    expect(screen.getByText("Det finns ingen att välja.")).toBeInTheDocument();
  });
});
