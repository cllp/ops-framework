import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { OpsPublikHuvud } from "../index.js";

/** cllp/lifehub.app#1837 punkt 2: från vilken bredd toppradens länkar visas. jsdom kör ingen CSS, så provet läser klasserna. */
const TEXTER = { huvudnavigering: "Huvudnavigering", oppnaMeny: "Öppna meny", stangMeny: "Stäng meny", mobilmeny: "Mobilmeny" };
const LOGGA = { src: "/logga.svg", alt: "Exempelhubben" };
const LANKAR = ["a", "b", "c", "d", "e"].map((x) => ({ href: `/${x}`, label: x.toUpperCase() }));
const SPRAK = { aktiv: "sv", val: [{ kod: "sv", label: "SV" }], onVal: () => {}, etikett: "Språk" };
const alla = { logga: LOGGA, lankar: LANKAR, texter: TEXTER, sprak: SPRAK, loggaIn: { href: "/in", label: "Logga in" }, kom: { href: "/kom", label: "Kom igång" } };

const klasser = (el) => el.className.split(/\s+/);
function oppna() {
  fireEvent.click(screen.getByRole("button", { name: "Öppna meny" }));
  return screen.getByRole("dialog", { name: "Mobilmeny" });
}

describe("OpsPublikHuvud: lankarFran", () => {
  it("lg: länkarna från 1024 px, menyknappen och menyn till dess, och resten av raden kvar från md", () => {
    render(<OpsPublikHuvud {...alla} lankarFran="lg" />);
    const nav = screen.getByRole("navigation", { name: "Huvudnavigering" });
    expect(klasser(nav.querySelector("ul"))).toEqual(expect.arrayContaining(["hidden", "lg:flex"]));
    expect(klasser(nav.querySelector("ul"))).not.toContain("md:flex");
    const knapp = within(nav).getByRole("button", { name: "Öppna meny" });
    expect(klasser(knapp)).toContain("lg:hidden");
    expect(klasser(knapp)).not.toContain("md:hidden");
    // Språk, Logga in och Kom igång står i raden från md, och hålls ihop till höger när länkarna är borta.
    const hoger = within(nav).getByText("Logga in").parentElement;
    expect(klasser(hoger)).toEqual(expect.arrayContaining(["hidden", "md:flex", "md:ml-auto", "lg:ml-0"]));
    const meny = oppna();
    expect(klasser(meny)).toContain("lg:hidden");
    expect(within(meny).getByText("E")).toBeTruthy();
    // Det som redan står i raden visas inte en gång till i menyn från md.
    expect(klasser(within(meny).getByText("Logga in").closest("li"))).toContain("md:hidden");
    expect(klasser(within(meny).getByText("Kom igång"))).toContain("md:hidden");
    expect(klasser(within(meny).getByRole("group", { name: "Språk" }).parentElement)).toContain("md:hidden");
  });

  it("lg med konto: menyknappen bredvid kontot visas till 1024 px", () => {
    render(<OpsPublikHuvud {...alla} konto={<span>K</span>} lankarFran="lg" />);
    expect(klasser(screen.getByRole("button", { name: "Öppna meny" }))).toContain("lg:hidden");
  });

  it("utan egenskapen, och med md, är raden som förut", () => {
    const { container, unmount } = render(<OpsPublikHuvud {...alla} />);
    const forut = container.innerHTML.replace(/radix-[^"]+/g, "r");
    const menyForut = oppna().outerHTML.replace(/radix-[^"]+/g, "r");
    expect(menyForut).toContain("md:hidden");
    expect(menyForut).not.toContain("lg:");
    unmount();
    const andra = render(<OpsPublikHuvud {...alla} lankarFran="md" />);
    expect(andra.container.innerHTML.replace(/radix-[^"]+/g, "r")).toBe(forut);
    expect(forut).not.toContain("lg:hidden");
    expect(forut).not.toContain("ml-auto");
  });

  it("ett okänt värde kastar", () => {
    const tyst = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<OpsPublikHuvud {...alla} lankarFran="xl" />)).toThrow(/lankarFran/);
    tyst.mockRestore();
  });
});
