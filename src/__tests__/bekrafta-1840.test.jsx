import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { OpsBekrafta, OpsSprakProvider } from "../index.js";

/** cllp/lifehub.app#1840: en fråga före det som inte går att ångra. */
function uppskjuten() {
  /** @type {(v?: any) => void} */
  let los = () => {};
  /** @type {(e: unknown) => void} */
  let avslag = () => {};
  const lofte = new Promise((r, n) => {
    los = r;
    avslag = n;
  });
  return { lofte, los, avslag };
}

const bas = { open: true, title: "Ta bort kartan?", text: "Platserna sparas i Biblioteket." };

describe("OpsBekrafta", () => {
  it("visar rubrik, en mening, listan och en röd Ta bort bredvid Avbryt", () => {
    render(<OpsBekrafta {...bas} items={["Visby", "Dahab"]} onOpenChange={() => {}} onConfirm={() => {}} />);
    const ruta = screen.getByRole("dialog", { name: "Ta bort kartan?" });
    expect(ruta).toHaveAccessibleDescription("Platserna sparas i Biblioteket.");
    expect(screen.getAllByRole("listitem").map((li) => li.textContent)).toEqual(["Visby", "Dahab"]);
    expect(screen.getByRole("button", { name: "Ta bort" }).className).toContain("danger");
    expect(screen.getByRole("button", { name: "Avbryt" })).toBeInTheDocument();
  });

  it("tar språket ur appen och en vanlig knapp när det inte är farligt", () => {
    render(
      <OpsSprakProvider sprak="en">
        <OpsBekrafta {...bas} danger={false} confirmLabel="Archive" onOpenChange={() => {}} onConfirm={() => {}} />
      </OpsSprakProvider>,
    );
    expect(screen.getByRole("button", { name: "Archive" }).className).not.toContain("danger");
    expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Close" })).toBeInTheDocument();
  });

  it("väntar med verbet, går inte att stänga eller trycka två gånger och stängs när det är klart", async () => {
    const d = uppskjuten();
    const onOpenChange = vi.fn();
    const onConfirm = vi.fn(() => d.lofte);
    render(<OpsBekrafta {...bas} busyLabel="Tar bort…" onOpenChange={onOpenChange} onConfirm={onConfirm} />);
    const knapp = screen.getByRole("button", { name: "Ta bort" });
    act(() => {
      knapp.click();
      knapp.click();
    });
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Tar bort…")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Avbryt" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Stäng" }));
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(onOpenChange).not.toHaveBeenCalled();
    await act(async () => d.los());
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("felet står i en banderoll, dialogen är kvar och knappen ledig", async () => {
    const onOpenChange = vi.fn();
    render(<OpsBekrafta {...bas} errorProps={{ "data-mitt-fel": "" }} onOpenChange={onOpenChange} onConfirm={() => Promise.reject(new Error("Nätet föll."))} />);
    fireEvent.click(screen.getByRole("button", { name: "Ta bort" }));
    const fel = await screen.findByRole("alert");
    expect(fel).toHaveTextContent("Nätet föll.");
    expect(fel.closest("[data-mitt-fel]")).not.toBeNull();
    expect(screen.getByRole("button", { name: "Ta bort" })).not.toBeDisabled();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("ett kast direkt syns också, och false lämnar stängningen åt appen", async () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(
      <OpsBekrafta
        {...bas}
        onOpenChange={onOpenChange}
        onConfirm={() => {
          throw new Error("Inte kopplat.");
        }}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Ta bort" }));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Inte kopplat."));
    rerender(<OpsBekrafta {...bas} onOpenChange={onOpenChange} onConfirm={() => false} />);
    fireEvent.click(screen.getByRole("button", { name: "Ta bort" }));
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("felet glöms när dialogen öppnas på nytt", async () => {
    const gor = () => Promise.reject(new Error("Nej."));
    const { rerender } = render(<OpsBekrafta {...bas} onOpenChange={() => {}} onConfirm={gor} />);
    fireEvent.click(screen.getByRole("button", { name: "Ta bort" }));
    await screen.findByRole("alert");
    rerender(<OpsBekrafta {...bas} open={false} onOpenChange={() => {}} onConfirm={gor} />);
    rerender(<OpsBekrafta {...bas} onOpenChange={() => {}} onConfirm={gor} />);
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
