import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { registreraFelmottagare } from "../lib/felrapport.js";
import { OpsSprakProvider } from "../components/OpsSprak.jsx";
import { OpsToastProvider } from "../components/OpsToast.jsx";
import { OpsTalkPaminnelse } from "../components/OpsTalkPaminnelse.jsx";
afterEach(cleanup);
const nu = new Date("2026-12-05T13:23:00Z");
function visa(props={}) { return render(<OpsSprakProvider sprak="sv"><OpsToastProvider><OpsTalkPaminnelse text="Köpa bröd imorgon klockan 11" nu={nu} kanSpara onSpara={vi.fn(async()=>{})} onStang={vi.fn()} {...props} /></OpsToastProvider></OpsSprakProvider>); }
describe("den korta påminnelsen, #1118", () => {
  it("har rubrik, dag och tid och sparar de tolkade värdena", async () => {
    const spara=vi.fn(async()=>{}),stang=vi.fn();visa({onSpara:spara,onStang:stang});
    expect(screen.getByRole("dialog",{name:"Påminnelse"})).toBeTruthy();
    expect(screen.getByLabelText("Rubrik").value).toBe("Köpa bröd");
    expect(screen.queryByText("Deltagare")).toBeNull();
    fireEvent.change(screen.getByLabelText("Rubrik"),{target:{value:"Köp bröd"}});
    await act(async()=>fireEvent.click(screen.getByRole("button",{name:"Spara",exact:true})));
    expect(spara).toHaveBeenCalledWith({rubrik:"Köp bröd",datum:"2026-12-06",tid:"11:00"});expect(stang).toHaveBeenCalledOnce();
  });
  it("visar väntan och behåller texten när sparandet avslås", async () => {
    const fanga=vi.fn(),avregistrera=registreraFelmottagare({fanga,satt:vi.fn()});
    let neka;const stang=vi.fn();visa({onStang:stang,onSpara:()=>new Promise((_,reject)=>{neka=reject;})});
    fireEvent.click(screen.getByRole("button",{name:"Spara",exact:true}));
    expect(screen.getByRole("button",{name:"Sparar…"}).getAttribute("aria-busy")).toBe("true");
    await act(async()=>neka(new Error("Nätet svarar inte")));
    expect(document.querySelector("[data-toast-kvar]")?.textContent).toContain("Påminnelsen kunde inte sparas. Försök igen.");
    expect(fanga).toHaveBeenCalledWith(expect.objectContaining({message:"Nätet svarar inte"}),{yta:"OpsTalkPaminnelse",steg:"spara"});avregistrera();expect(stang).not.toHaveBeenCalled();expect(screen.getByLabelText("Rubrik").value).toContain("Köpa bröd");
  });
  it("sparar inget om det inte finns en synlig kalender", () => {
    const spara=vi.fn();visa({kanSpara:false,onSpara:spara});fireEvent.click(screen.getByRole("button",{name:"Spara",exact:true}));expect(spara).not.toHaveBeenCalled();expect(document.querySelector("[data-toast-kvar]")?.textContent).toMatch(/En synlig kalender/);
  });
});
