import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { OpsSprakProvider } from "../components/OpsSprak.jsx";
import { OpsSvar, OpsSvarSummor, OpsSvarsrad, ORD_OPSSVAR } from "../components/OpsSvar.jsx";
import { sammanstallSvar } from "../lib/handelsemodell.js";

/*
 * Svaren på en händelse stod på svenska också på engelska (cllp/lifehub.app#1457).
 */

afterEach(cleanup);

const medlemmar = [{ uid: "anna", namn: "Anna" }, { uid: "bo", namn: "Bo" }, { uid: "cia", namn: "Cia" }];
const svar = [{ id: "bo", svar: "kommerInte" }];
const en = (/** @type {any} */ nod) => render(<OpsSprakProvider sprak="en">{nod}</OpsSprakProvider>);
const SVENSKA = /Kommer|Kanske|Har inte svarat|har inte svarat|Svar|\(du\)/;

/** All synlig text och alla aria-etiketter. @param {HTMLElement} el */
const allt = (el) => [el.textContent, ...[...el.querySelectorAll("[aria-label]")].map((n) => n.getAttribute("aria-label"))].join(" | ");

describe("Svaren på det valda språket (#1457)", () => {
  it("OpsSvar på engelska ur OpsSprakProvider", () => {
    const { container } = en(<OpsSvar svar={svar} medlemmar={medlemmar} uid="anna" onSvara={() => {}} />);
    expect(screen.getByRole("region", { name: "Replies" })).toBeInTheDocument();
    expect(container.textContent).toContain("Anna (you)");
    expect(container.textContent).toContain("0 coming, 0 maybe, 1 not coming, 2 no reply yet");
    expect(screen.getByText("Not coming", { selector: "li > span" })).toBeInTheDocument();
    expect(screen.getByText("No reply yet", { selector: "li > span" })).toBeInTheDocument();
    for (const namn of ["Coming, Anna", "Maybe, Anna", "Not coming, Anna"]) expect(screen.getByRole("button", { name: namn })).toBeInTheDocument();
    expect(allt(container)).not.toMatch(SVENSKA);
  });

  it("sprak-propen går före", () => {
    render(<OpsSvar svar={svar} medlemmar={medlemmar} uid="anna" onSvara={() => {}} sprak="en" />);
    expect(screen.getByRole("button", { name: "Coming, Anna" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Replies" })).toBeInTheDocument();
  });

  it("inkorgens rad och felraden", async () => {
    const { container } = en(<OpsSvarsrad titel="Board" nar="Monday" onSvara={() => Promise.reject(new Error("offline"))} />);
    expect(screen.getByText("Monday · Reply requested")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Coming, Board" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("The reply was not saved: offline");
    expect(allt(container)).not.toMatch(SVENSKA);
  });

  it("summorna byter språk på serverns svenska mening", () => {
    const summa = { ...sammanstallSvar(svar, ["anna", "bo"]), mitt: null };
    const { container } = en(<OpsSvarSummor summa={summa} onSvara={() => {}} rubrik="Answer" />);
    expect(container.textContent).toContain("0 coming, 0 maybe, 1 not coming, 1 no reply yet");
    expect(allt(container)).not.toMatch(SVENSKA);
  });

  it("appens egna ord står kvar: rubrik och en egen sammanställning", () => {
    const summa = { kommer: 1, kanske: 0, kommerInte: 0, ejSvarat: 0, text: "Alla är med", mitt: null };
    en(<OpsSvarSummor summa={summa} onSvara={() => {}} rubrik="Attendance" />);
    expect(screen.getByText("Alla är med")).toBeInTheDocument();
    cleanup();
    en(<OpsSvar svar={[]} medlemmar={medlemmar} uid="anna" onSvara={() => {}} rubrik="Attendance" />);
    expect(screen.getByRole("region", { name: "Attendance" })).toBeInTheDocument();
  });

  it("svenskan är ordagrant som förut", () => {
    const { container } = render(<OpsSvar svar={svar} medlemmar={medlemmar} uid="anna" onSvara={() => {}} />);
    expect(screen.getByRole("region", { name: "Svar" })).toBeInTheDocument();
    expect(container.textContent).toContain("Anna (du)");
    expect(container.textContent).toContain("0 kommer, 0 kanske, 1 kommer inte, 2 har inte svarat");
    expect(screen.getByRole("button", { name: "Kommer inte, Anna" })).toBeInTheDocument();
    expect(sammanstallSvar(svar, ["anna", "bo"]).text).toBe("0 kommer, 0 kanske, 1 kommer inte, 1 har inte svarat");
    expect(sammanstallSvar(svar, ["anna", "bo"], "en").text).toBe("0 coming, 0 maybe, 1 not coming, 1 no reply yet");
    expect(ORD_OPSSVAR.svarOnskas).toEqual({ sv: "Svar önskas", en: "Reply requested" });
  });
});
