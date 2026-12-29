import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { OpsField } from "../components/OpsField.jsx";
import { OpsIdentity } from "../components/OpsIdentity.jsx";
import { OpsSelect } from "../components/OpsSelect.jsx";

/** cllp/lifehub.app#1853. CP 2026-12-29: "Agentens ikon skall alltid visas, det är så man känner igen den." */
const ansikte = (/** @type {string} */ namn, agent = false) => <OpsIdentity name={namn} seed={namn} size="sm" rund={!agent} agent={agent} />;
const VEM = [
  { value: "cp", label: "Claes Philip", ikon: ansikte("Claes Philip") },
  { value: "claude", label: "Claude", ikon: ansikte("Claude", true) },
  { value: "ingen", label: "Ingen" },
];
const rita = (/** @type {any} */ extra = {}) =>
  render(
    <OpsField label="Vem gör kartan?">
      <OpsSelect options={VEM} value="claude" onChange={() => {}} {...extra} />
    </OpsField>,
  );
const ikoner = (/** @type {Element} */ el) => el.querySelectorAll("[data-alternativ-ikon]").length;

describe("OpsSelect med ikon (cllp/lifehub.app#1853)", () => {
  it("⛔ den stängda väljaren visar det valdas ikon före namnet, och namnet är bara etiketten", () => {
    rita();
    const valjare = screen.getByRole("combobox", { name: "Vem gör kartan?" });
    const ikon = valjare.querySelector("[data-alternativ-ikon]");
    expect(ikon?.getAttribute("aria-hidden")).toBe("true");
    expect(ikon?.compareDocumentPosition(screen.getByText("Claude", { selector: "span" }))).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it("⛔ varje alternativ i listan har sin ikon, och det tillgängliga namnet är exakt etiketten, också med initialer i bilden", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    rita({ onChange });
    await user.click(screen.getByRole("combobox"));
    const cp = screen.getByRole("option", { name: "Claes Philip" });
    expect(ikoner(cp)).toBe(1);
    expect(ikoner(screen.getByRole("option", { name: "Claude" }))).toBe(1);
    expect(ikoner(screen.getByRole("option", { name: "Ingen" }))).toBe(0);
    await user.click(cp);
    expect(onChange).toHaveBeenCalledWith("cp");
  });

  it("bokstavshoppet läser namnet och inte initialerna", async () => {
    const user = userEvent.setup();
    rita({ options: [{ value: "a", label: "Bertil", ikon: <span>X</span> }, { value: "b", label: "Xerxes", ikon: <span>B</span> }], value: "a" });
    await user.click(screen.getByRole("combobox"));
    await user.keyboard("x");
    expect(screen.getByRole("option", { name: "Xerxes" })).toHaveFocus();
  });

  it("⛔ utan ikon är väljaren exakt som förut", async () => {
    const user = userEvent.setup();
    rita({ options: VEM.map(({ value, label }) => ({ value, label })) });
    const valjare = screen.getByRole("combobox");
    expect(document.querySelector("[data-alternativ-ikon], [data-vald-ikon]")).toBeNull();
    expect([...valjare.children].map((b) => b.tagName)).toEqual(["SPAN", "SPAN"]);
    await user.click(valjare);
    expect([...screen.getByRole("option", { name: "Claes Philip" }).children].map((b) => b.tagName)).toEqual(["SPAN"]);
  });
});
