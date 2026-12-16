import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Plusmeny, Skrivfalt, texterPa } from "../components/OpsMeddelanden.jsx";

/**
 * "Lägg till från Biblioteket" i chattens plus (0.164.0, lifehub.app#226). Raden ritas bara med `franBiblioteket`, väljaren söker,
 * och en vald post blir en fil som går till `onBifoga` som "fil", samma väg som "Välj fil".
 */
const texter = /** @type {any} */ ({
  bifoga: "Bifoga", bifogaBild: "Bifoga bild", taFoto: "Ta foto", valjFil: "Välj fil",
  franBiblioteket: "Lägg till från Biblioteket", sokBiblioteket: "Sök i Biblioteket", bibliotekTomt: "Inget i Biblioteket matchar.", bibliotekLaddar: "Hämtar Biblioteket …",
});
const POSTER = [{ id: "a", namn: "Låten.m4a" }, { id: "b", namn: "Noter.pdf" }];

describe("plus: Lägg till från Biblioteket", () => {
  it("⛔ raden ritas inte utan franBiblioteket", () => {
    render(<Plusmeny onBifoga={() => {}} texter={texter} kamera={false} />);
    fireEvent.click(screen.getByRole("button", { name: "Bifoga" }));
    expect(screen.queryByRole("button", { name: "Lägg till från Biblioteket" })).toBeNull();
  });

  it("⛔ söker, och en vald post går till onBifoga som en fil", async () => {
    const onBifoga = vi.fn();
    const fil = vi.fn(async (/** @type {string} */ id) => new File(["x"], POSTER.find((p) => p.id === id)?.namn ?? id));
    render(<Plusmeny onBifoga={onBifoga} franBiblioteket={{ poster: async () => POSTER, fil }} texter={texter} kamera={false} />);
    fireEvent.click(screen.getByRole("button", { name: "Bifoga" }));
    fireEvent.click(await screen.findByRole("button", { name: "Lägg till från Biblioteket" }));
    expect(await screen.findByText("Låten.m4a")).toBeInTheDocument();
    fireEvent.change(screen.getByRole("searchbox", { name: "Sök i Biblioteket" }), { target: { value: "not" } });
    expect(screen.queryByText("Låten.m4a")).toBeNull();
    fireEvent.click(screen.getByText("Noter.pdf"));
    await waitFor(() => expect(onBifoga).toHaveBeenCalledTimes(1));
    expect(fil).toHaveBeenCalledWith("b");
    expect(onBifoga.mock.calls[0][0][0].name).toBe("Noter.pdf");
    expect(onBifoga.mock.calls[0][1]).toBe("fil");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("⛔ ett fel skrivs ut i väljaren, aldrig tyst", async () => {
    const onBifoga = vi.fn();
    render(<Plusmeny onBifoga={onBifoga} franBiblioteket={{ poster: async () => POSTER, fil: async () => { throw new Error("Filen gick inte att hämta."); } }} texter={texter} kamera={false} />);
    fireEvent.click(screen.getByRole("button", { name: "Bifoga" }));
    fireEvent.click(await screen.findByRole("button", { name: "Lägg till från Biblioteket" }));
    fireEvent.click(await screen.findByText("Låten.m4a"));
    expect(await screen.findByRole("alert")).toHaveTextContent("Filen gick inte att hämta.");
    expect(onBifoga).not.toHaveBeenCalled();
  });
  it("lägger en intern postlänk i utkastet utan att hämta eller kopiera en fil", async () => {
    const onLank = vi.fn();
    const onBifoga = vi.fn();
    const fil = vi.fn();
    const lank = vi.fn(async () => "https://hub.example/bibliotek?plats=g&post=anteckning");
    render(<Plusmeny onBifoga={onBifoga} onLank={onLank} franBiblioteket={{ poster: async () => [{ id: "anteckning", namn: "Planen" }], fil, lank }} texter={texter} kamera={false} />);
    fireEvent.click(screen.getByRole("button", { name: "Bifoga" }));
    fireEvent.click(await screen.findByRole("button", { name: "Lägg till från Biblioteket" }));
    fireEvent.click(await screen.findByText("Planen"));
    await waitFor(() => expect(onLank).toHaveBeenCalledWith("https://hub.example/bibliotek?plats=g&post=anteckning"));
    expect(fil).not.toHaveBeenCalled();
    expect(onBifoga).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("ett nekat länkval står kvar som fel och får inte bifogas eller skickas", async () => {
    const onLank = vi.fn();
    const onBifoga = vi.fn();
    render(<Plusmeny onBifoga={onBifoga} onLank={onLank} franBiblioteket={{ poster: async () => POSTER, lank: async () => { throw new Error("Du har inte längre tillgång till posten."); } }} texter={texter} kamera={false} />);
    fireEvent.click(screen.getByRole("button", { name: "Bifoga" }));
    fireEvent.click(await screen.findByRole("button", { name: "Lägg till från Biblioteket" }));
    fireEvent.click(await screen.findByText("Låten.m4a"));
    expect(await screen.findByRole("alert")).toHaveTextContent("Du har inte längre tillgång till posten.");
    expect(onLank).not.toHaveBeenCalled();
    expect(onBifoga).not.toHaveBeenCalled();
  });

  it("skrivfältet behåller texten och infogar länken i utkastet utan att skicka", async () => {
    const setText = vi.fn(); const onSkicka = vi.fn();
    const lank = "https://hub.example/bibliotek?plats=g&post=a";
    render(<Skrivfalt text="Läs planen" setText={setText} skickar={false} onSkicka={onSkicka} texter={texterPa("sv", {})} franBiblioteket={{ poster: async () => POSTER, lank: async () => lank }} />);
    fireEvent.click(screen.getByRole("button", { name: "Bifoga" }));
    fireEvent.click(await screen.findByRole("button", { name: "Lägg till från Biblioteket" }));
    fireEvent.click(await screen.findByText("Noter.pdf"));
    await waitFor(() => expect(setText).toHaveBeenCalledWith(`Läs planen\n${lank}`));
    expect(onSkicka).not.toHaveBeenCalled();
  });

  it("ett val som slutförs efter stängning infogas inte i ett annat samtal", async () => {
    let losa = (/** @type {string} */ _v) => {};
    const lofte = new Promise((resolve) => { losa = resolve; });
    const onLank = vi.fn();
    render(<Plusmeny onLank={onLank} franBiblioteket={{ poster: async () => POSTER, lank: () => lofte }} texter={texter} kamera={false} />);
    fireEvent.click(screen.getByRole("button", { name: "Bifoga" }));
    fireEvent.click(await screen.findByRole("button", { name: "Lägg till från Biblioteket" }));
    fireEvent.click(await screen.findByText("Noter.pdf"));
    expect(screen.getByRole("button", { name: "Hämtar Biblioteket …" })).toHaveAttribute("aria-busy", "true");
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    losa("https://hub.example/bibliotek?plats=g&post=a");
    await lofte;
    expect(onLank).not.toHaveBeenCalled();
  });

  it("behåller också text som skrevs medan länkvalet väntade", async () => {
    let losa = (/** @type {string} */ _v) => {};
    const lofte = new Promise((resolve) => { losa = resolve; });
    const kalla = { poster: async () => POSTER, lank: () => lofte };
    const setText = vi.fn();
    const props = { setText, skickar: false, onSkicka: () => {}, texter: texterPa("sv", {}), franBiblioteket: kalla };
    const vy = render(<Skrivfalt text="Först" {...props} />);
    fireEvent.click(screen.getByRole("button", { name: "Bifoga" }));
    fireEvent.click(await screen.findByRole("button", { name: "Lägg till från Biblioteket" }));
    fireEvent.click(await screen.findByText("Noter.pdf"));
    vy.rerender(<Skrivfalt text="Först och sedan mer" {...props} />);
    losa("https://hub.example/bibliotek?plats=g&post=a");
    await waitFor(() => expect(setText).toHaveBeenCalledWith("Först och sedan mer\nhttps://hub.example/bibliotek?plats=g&post=a"));
  });

});
