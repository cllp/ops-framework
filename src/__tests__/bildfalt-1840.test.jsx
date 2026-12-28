import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { OpsBildfalt, OpsField, OpsSprakProvider } from "../index.js";
import * as heic from "../lib/heic.js";
import { MAX_BILDBYTE } from "../lib/grupp.js";
import { lagringsregelfragment } from "../lib/regler.js";

/** cllp/lifehub.app#1840: ett bildfält. Välj ur Biblioteket eller ladda upp, en bild eller flera i ordning. Appen ger listan och laddar upp. */
const BILDER = [
  { id: "a", namn: "Hamnen", bild: "https://x/a.jpg" },
  { id: "b", namn: "Stranden", bild: "https://x/b.jpg" },
  { id: "c", namn: "Kyrkan", bild: "https://x/c.jpg" },
];
const png = (namn = "ny.png", byte = 3) => new File([new Uint8Array(byte)], namn, { type: "image/png" });
const filfaltet = () => /** @type {HTMLInputElement} */ (document.querySelector('input[type="file"]'));
const valjFiler = (...files) => fireEvent.change(filfaltet(), { target: { files } });
const knapp = (name) => screen.getByRole("button", { name });

/** Fältet med appens tillstånd. */
function Falt({ start = "", sparat, ...props }) {
  const [v, setV] = useState(start);
  return (
    <OpsSprakProvider sprak={props.sprak ?? "sv"}>
      <OpsField label="Bild">
        <OpsBildfalt value={v} onChange={(n, b) => { sparat?.(n, b); setV(n); }} {...props} />
      </OpsField>
    </OpsSprakProvider>
  );
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("OpsBildfalt, en bild", () => {
  it("tomt: Välj ur Biblioteket och Ladda upp, och fältet heter som etiketten", () => {
    render(<Falt bilder={BILDER} onLaddaUpp={vi.fn()} />);
    expect(screen.getByRole("group", { name: "Bild" })).toBeInTheDocument();
    expect(knapp("Välj ur Biblioteket")).toBeInTheDocument();
    expect(knapp("Ladda upp")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Ta bort" })).toBeNull();
  });

  it("utan bilder finns bara Ladda upp, och utan onLaddaUpp bara Biblioteket", () => {
    const { unmount } = render(<Falt onLaddaUpp={vi.fn()} />);
    expect(screen.queryByRole("button", { name: "Välj ur Biblioteket" })).toBeNull();
    unmount();
    render(<Falt bilder={BILDER} />);
    expect(screen.queryByRole("button", { name: "Ladda upp" })).toBeNull();
    expect(filfaltet()).toBeNull();
  });

  it("ett val stänger bladet, bilden syns i fältet, och Byt och Ta bort finns", () => {
    const sparat = vi.fn();
    render(<Falt bilder={BILDER} onLaddaUpp={vi.fn()} sparat={sparat} />);
    fireEvent.click(knapp("Välj ur Biblioteket"));
    const blad = screen.getByRole("dialog", { name: "Välj bild" });
    fireEvent.click(within(blad).getByRole("radio", { name: "Stranden" }));
    expect(sparat).toHaveBeenCalledWith("b", BILDER[1]);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("img", { name: "Stranden" })).toHaveAttribute("src", "https://x/b.jpg");
    fireEvent.click(knapp("Byt"));
    expect(screen.getByRole("radio", { name: "Stranden" })).toHaveAttribute("aria-checked", "true");
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    fireEvent.click(knapp("Ta bort"));
    expect(sparat).toHaveBeenLastCalledWith("", undefined);
    expect(knapp("Ladda upp")).toBeInTheDocument();
  });

  it("en uppladdad bild syns direkt, också innan appens lista har den", async () => {
    const onLaddaUpp = vi.fn(async (fil) => ({ id: "ny", namn: fil.name, bild: "https://x/ny.png" }));
    const sparat = vi.fn();
    render(<Falt bilder={BILDER} onLaddaUpp={onLaddaUpp} sparat={sparat} />);
    const fil = png();
    valjFiler(fil);
    expect(await screen.findByRole("img", { name: "ny.png" })).toHaveAttribute("src", "https://x/ny.png");
    expect(onLaddaUpp).toHaveBeenCalledWith(fil);
    expect(sparat).toHaveBeenCalledTimes(1);
  });

  it("⛔ ett andra tryck medan en bild laddas upp gör ingenting", async () => {
    let klar = /** @type {(v: any) => void} */ (() => {});
    const onLaddaUpp = vi.fn(() => new Promise((r) => { klar = r; }));
    render(<Falt bilder={BILDER} onLaddaUpp={onLaddaUpp} />);
    valjFiler(png("ett.png"));
    await waitFor(() => expect(onLaddaUpp).toHaveBeenCalledTimes(1));
    valjFiler(png("tva.png"));
    expect(knapp("Välj ur Biblioteket")).toBeDisabled();
    expect(screen.getByRole("button", { name: /Laddar upp/ })).toHaveAttribute("aria-busy", "true");
    await act(async () => klar({ id: "ett", namn: "ett.png", bild: "https://x/1.png" }));
    expect(onLaddaUpp).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("img", { name: "ett.png" })).toBeInTheDocument();
  });

  it("⛔ en SVG och en för stor bild når aldrig appen, och felet säger vad som går", async () => {
    const onLaddaUpp = vi.fn();
    render(<Falt onLaddaUpp={onLaddaUpp} />);
    expect(filfaltet().accept).toBe("image/jpeg,image/png,image/webp,image/gif");
    valjFiler(new File(["<svg/>"], "a.svg", { type: "image/svg+xml" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Välj JPEG, PNG, WebP eller GIF.");
    valjFiler(png("stor.png", MAX_BILDBYTE));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Bilden är för stor. Högst 2 MB."));
    expect(onLaddaUpp).not.toHaveBeenCalled();
  });

  it("taket går att höja för en plats som tar större filer, och är annars lagringsregelns", async () => {
    expect(lagringsregelfragment({ gruppbilder: { prefix: "g" } })).toContain(`request.resource.size < ${MAX_BILDBYTE / 1024 / 1024} * 1024 * 1024`);
    const onLaddaUpp = vi.fn(async () => ({ id: "s", namn: "stor.png", bild: "https://x/s.png" }));
    render(<Falt onLaddaUpp={onLaddaUpp} maxByte={MAX_BILDBYTE * 4} />);
    valjFiler(png("stor.png", MAX_BILDBYTE));
    await waitFor(() => expect(onLaddaUpp).toHaveBeenCalled());
  });

  it("med heic blir telefonens bild en JPEG innan appen får den, och utan är den fel typ", async () => {
    vi.spyOn(heic, "heicTillJpeg").mockResolvedValue(new Blob(["j"], { type: "image/jpeg" }));
    const onLaddaUpp = vi.fn(async (fil) => ({ id: "h", namn: fil.name, bild: "https://x/h.jpg" }));
    const { unmount } = render(<Falt onLaddaUpp={onLaddaUpp} heic />);
    expect(filfaltet().accept).toContain(".heic");
    valjFiler(new File(["h"], "IMG_1.HEIC", { type: "" }));
    await waitFor(() => expect(onLaddaUpp).toHaveBeenCalled());
    expect(onLaddaUpp.mock.calls[0][0]).toMatchObject({ name: "IMG_1.jpg", type: "image/jpeg" });
    unmount();
    render(<Falt onLaddaUpp={onLaddaUpp} />);
    valjFiler(new File(["h"], "IMG_1.HEIC", { type: "image/heic" }));
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(onLaddaUpp).toHaveBeenCalledTimes(1);
  });

  it("ett fel vid uppladdningen står i en banner, och det går att försöka igen", async () => {
    const onLaddaUpp = vi.fn().mockRejectedValueOnce(new Error("Nätet svarar inte.")).mockResolvedValue({ id: "n", namn: "ny.png", bild: "https://x/n.png" });
    render(<Falt onLaddaUpp={onLaddaUpp} />);
    valjFiler(png());
    expect(await screen.findByRole("alert")).toHaveTextContent("Nätet svarar inte.");
    valjFiler(png());
    expect(await screen.findByRole("img", { name: "ny.png" })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("onChange får svara med ett löfte: faller Ta bort står felet där och bilden är kvar", async () => {
    render(<OpsBildfalt value={BILDER[0]} onChange={async () => { throw new Error("Gick inte."); }} onLaddaUpp={vi.fn()} />);
    fireEvent.click(knapp("Ta bort"));
    expect(await screen.findByRole("alert")).toHaveTextContent("Gick inte.");
    expect(screen.getByRole("img", { name: "Hamnen" })).toBeInTheDocument();
  });

  it("medan ett val sparas snurrar rutan, och ett andra tryck gör ingenting", async () => {
    let klar = () => {};
    const onChange = vi.fn(() => new Promise((r) => { klar = () => r(undefined); }));
    render(<OpsBildfalt flera value={[]} onChange={onChange} bilder={BILDER} />);
    fireEvent.click(knapp("Välj ur Biblioteket"));
    fireEvent.click(screen.getByRole("checkbox", { name: "Hamnen" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Stranden" }));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("checkbox", { name: "Hamnen" })).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("checkbox", { name: "Stranden" })).toHaveAttribute("aria-busy", "false");
    await act(async () => klar());
    expect(screen.getByRole("checkbox", { name: "Stranden" })).toBeEnabled();
  });

  it("en vald bild som inte finns kvar säger det, men inte medan listan hämtas", () => {
    const { rerender } = render(<OpsBildfalt value="borta" onChange={() => {}} bilder={[]} laddar />);
    expect(screen.queryByText("Bilden finns inte kvar.")).toBeNull();
    rerender(<OpsBildfalt value="borta" onChange={() => {}} bilder={BILDER} />);
    expect(screen.getByText("Bilden finns inte kvar.")).toBeInTheDocument();
    expect(knapp("Ta bort")).toBeInTheDocument();
  });

  it("bladet visar väntan, fel och tomt läge", () => {
    const { rerender } = render(<OpsBildfalt value="" onChange={() => {}} bilder={[]} laddar onLaddaUpp={vi.fn()} />);
    fireEvent.click(knapp("Välj ur Biblioteket"));
    const blad = () => within(screen.getByRole("dialog"));
    expect(blad().getByText("Hämtar bilderna.")).toBeInTheDocument();
    rerender(<OpsBildfalt value="" onChange={() => {}} bilder={[]} fel="Du har inte behörighet." onLaddaUpp={vi.fn()} />);
    expect(blad().getByRole("alert")).toHaveTextContent("Du har inte behörighet.");
    expect(blad().queryByText("Det finns inga bilder än.")).toBeNull();
    rerender(<OpsBildfalt value="" onChange={() => {}} bilder={[]} onLaddaUpp={vi.fn()} />);
    expect(blad().getByText("Det finns inga bilder än.")).toBeInTheDocument();
    expect(blad().getByRole("button", { name: "Ladda upp" })).toBeInTheDocument();
  });

  it("engelska, spärrat och utan Ta bort när en bild krävs", () => {
    render(<Falt start="a" bilder={BILDER} onLaddaUpp={vi.fn()} sprak="en" disabled kravs />);
    expect(knapp("Change")).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Remove" })).toBeNull();
  });
});

describe("OpsBildfalt, adresser", () => {
  it("⛔ en adress hämtas först när rutan syns, och en gång per bild", async () => {
    /** @type {{ cb: (e: any[]) => void, el?: Element }[]} */
    const vakter = [];
    vi.stubGlobal("IntersectionObserver", class {
      constructor(cb) { this.v = { cb }; vakter.push(this.v); }
      observe(el) { this.v.el = el; }
      disconnect() {}
    });
    const hamta = vi.fn(async (id) => `https://x/${id}.jpg`);
    const manga = Array.from({ length: 200 }, (_, i) => ({ id: `p${i}`, namn: `Bild ${i}`, bild: () => hamta(`p${i}`) }));
    render(<Falt bilder={manga} />);
    fireEvent.click(knapp("Välj ur Biblioteket"));
    expect(screen.getAllByRole("radio")).toHaveLength(200);
    expect(hamta).not.toHaveBeenCalled();
    await act(async () => vakter.slice(0, 3).forEach((v) => v.cb([{ isIntersecting: true, target: v.el }])));
    expect(hamta.mock.calls.map((c) => c[0])).toEqual(["p0", "p1", "p2"]);
    expect(document.querySelectorAll("[role=dialog] img")).toHaveLength(3);
    // Stäng och öppna igen: samma bilder hämtas inte en gång till.
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    fireEvent.click(knapp("Välj ur Biblioteket"));
    await act(async () => vakter.slice(-200, -197).forEach((v) => v.cb([{ isIntersecting: true, target: v.el }])));
    expect(hamta).toHaveBeenCalledTimes(3);
  });

  it("en adress som inte går att hämta säger det i rutan", async () => {
    render(<OpsBildfalt value="a" onChange={() => {}} bilder={[{ id: "a", namn: "Hamnen", bild: async () => { throw new Error("nej"); } }]} />);
    expect(await screen.findByText("Bilden kunde inte hämtas.")).toBeInTheDocument();
  });
});

describe("OpsBildfalt, flera bilder", () => {
  it("ordningen syns som siffror, bladet ligger kvar till Klar, och en bild går att ta bort i fältet", () => {
    const sparat = vi.fn();
    render(<Falt flera start={["c"]} bilder={BILDER} sparat={sparat} />);
    fireEvent.click(knapp("Välj ur Biblioteket"));
    fireEvent.click(screen.getByRole("checkbox", { name: "Hamnen" }));
    expect(sparat).toHaveBeenLastCalledWith(["c", "a"], undefined);
    expect(screen.getByRole("checkbox", { name: "Kyrkan, 1" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("checkbox", { name: "Hamnen, 2" }).querySelector("[data-ordning]").textContent).toBe("2");
    fireEvent.click(knapp("Klar"));
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(knapp("Ta bort Kyrkan"));
    expect(sparat).toHaveBeenLastCalledWith(["a"], undefined);
  });

  it("max: fler går inte att välja, och det sägs", () => {
    render(<Falt flera max={2} start={["a", "b"]} bilder={BILDER} onLaddaUpp={vi.fn()} />);
    expect(screen.queryByRole("button", { name: "Ladda upp" })).toBeNull();
    fireEvent.click(knapp("Välj ur Biblioteket"));
    expect(screen.getByRole("checkbox", { name: "Kyrkan" })).toBeDisabled();
    expect(screen.getByRole("checkbox", { name: "Hamnen, 1" })).toBeEnabled();
    expect(within(screen.getByRole("dialog")).getByText("Det får plats 2 bilder.")).toBeInTheDocument();
  });

  it("flera filer laddas upp i ordning, och en som faller nämns vid namn utan att de andra tappas", async () => {
    const onLaddaUpp = vi.fn(async (fil) => {
      if (fil.name === "tva.png") throw new Error("Nej.");
      return { id: fil.name, namn: fil.name, bild: `https://x/${fil.name}` };
    });
    const sparat = vi.fn();
    render(<Falt flera max={4} start={["a"]} bilder={BILDER} onLaddaUpp={onLaddaUpp} sparat={sparat} />);
    valjFiler(png("ett.png"), png("tva.png"), png("tre.png"), png("fyra.png"));
    await waitFor(() => expect(sparat).toHaveBeenCalledWith(["a", "ett.png", "tre.png"], undefined));
    const larm = await screen.findByRole("alert");
    expect(larm).toHaveTextContent("tva.png: Nej.");
    expect(larm).toHaveTextContent("Det får plats 4 bilder.");
    expect(onLaddaUpp).toHaveBeenCalledTimes(3);
  });
});
