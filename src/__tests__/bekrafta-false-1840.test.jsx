import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useState } from "react";

import { OpsBibliotek, OpsInstallningar } from "../index.js";

/** cllp/lifehub.app#1840: `false` ur appens egen funktion håller inte frågan öppen. Ramverkets ytor stängde den oavsett svar. */
const SVAR = [
  ["direkt", () => false],
  ["som löfte", () => Promise.resolve(false)],
];

const stangd = () => waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

describe.each(SVAR)("appens funktion svarar false %s", (_namn, svara) => {
  it("OpsInstallningar: den farliga åtgärdens fråga stängs", async () => {
    const onValj = vi.fn(svara);
    render(
      <OpsInstallningar
        sektioner={[{ id: "a", rubrik: "A", sammanfattning: "", innehall: <p>x</p> }]}
        vald={null}
        onValj={() => {}}
        farliga={[{ id: "radera", etikett: "Radera gruppen", onValj, bekrafta: { titel: "Radera gruppen?", text: "Den går inte att ångra.", knapp: "Radera", vantar: "Raderar…" } }]}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Radera gruppen" }));
    fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Radera" }));
    expect(onValj).toHaveBeenCalledTimes(1);
    await stangd();
  });

  const POST = { id: "a", groupId: "g", typ: "anteckning", rubrik: "Protokoll", text: "x", skapadAv: { uid: "uid-1" }, skapad: 1, andrad: 1, taggar: [] };
  function Yta(props) {
    const [vald, setVald] = useState(/** @type {any} */ (null));
    return <OpsBibliotek poster={[POST]} fel={null} trasiga={[]} vald={vald} skapar={null} onOppna={setVald} onStang={() => setVald(null)} onSkapa={() => {}} onSpara={() => {}} hubHref="/hub" {...props} />;
  }
  const radera = () => {
    fireEvent.click(screen.getByRole("button", { name: "Protokoll" }));
    fireEvent.click(screen.getByRole("button", { name: "Åtgärder för Protokoll" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Radera" }));
    fireEvent.click(screen.getByRole("button", { name: "Radera posten" }));
  };

  it("OpsBibliotek: onRadera stänger frågan", async () => {
    const onRadera = vi.fn(svara);
    render(<Yta jag={{ uid: "uid-1", roll: "medlem" }} onRadera={onRadera} />);
    radera();
    expect(onRadera).toHaveBeenCalledWith("a");
    await stangd();
  });

  it("OpsBibliotek: gästens onTaBort stänger frågan", async () => {
    const onTaBort = vi.fn(svara);
    render(<Yta jag={null} gastAndring={{ onBytNamn: async () => {}, onTaBort }} />);
    radera();
    await waitFor(() => expect(onTaBort).toHaveBeenCalledWith({ id: "a" }));
    await stangd();
  });
});
