import { useState } from "react";
import { act, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OpsBibliotek } from "../components/OpsBibliotek.jsx";
import { byggPost } from "../lib/bibliotek.js";

/**
 * Kvittot efter en uppladdning försvinner av sig själv (cllp/lifehub.app#1090, testsvepet). Svepet såg "2 files are added." stå kvar
 * efter uppladdningen. Samma form som kvittot på en kopierad länk (lifehub.app#801): bara kvittot släcks, efter 2,5 s, och ett fel står kvar.
 */

const tid = 1_700_000_000_000;
const skapare = { uid: "uid-1", namn: "Kim", typ: "manniska", kalla: "bibliotek" };
const poster = [{ ...byggPost({ groupId: "cps-ab", typ: "anteckning", rubrik: "Protokoll", text: "Vi beslutade.", skapadAv: skapare, skapad: tid, andrad: tid }), id: "a" }];

/** @param {{ onLaddaUpp: (p: { rubrik: string, fil: File }) => Promise<unknown> }} p */
function Bibliotek({ onLaddaUpp }) {
  const [vald, setVald] = useState(/** @type {any} */ (null));
  return (
    <OpsBibliotek
      poster={poster}
      fel={null}
      jag={/** @type {any} */ ({ uid: "uid-1", roll: "medlem" })}
      vald={vald}
      skapar={null}
      onOppna={(p) => setVald(p)}
      onStang={() => setVald(null)}
      onSkapa={() => {}}
      onSpara={() => {}}
      onLaddaUpp={onLaddaUpp}
      hubHref="/hub"
    />
  );
}

/** @param {File[]} filer */
const filData = (filer) => ({ dataTransfer: { types: ["Files"], files: filer, dropEffect: "none" } });
const slappyta = () => /** @type {HTMLElement} */ (document.querySelector("[data-bibliotek-panel]"));
const pdf = (/** @type {string} */ namn) => new File(["x"], namn, { type: "application/pdf" });

/** Låter uppladdningskön gå klart: varje fil är ett löfte som redan är uppfyllt. */
async function tomKon() {
  for (let i = 0; i < 10; i += 1) await act(async () => { await Promise.resolve(); });
}

describe("kvittot efter ett släpp på listan (#1090)", () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it("⛔ \"2 filer är tillagda.\" står en stund och försvinner sedan", async () => {
    render(<Bibliotek onLaddaUpp={vi.fn(async () => {})} />);
    fireEvent.drop(slappyta(), filData([pdf("a.pdf"), pdf("b.pdf")]));
    await tomKon();
    expect(document.querySelector("[data-bibliotek-slapp-klar]")?.textContent).toMatch(/2 filer/);
    await act(async () => { vi.advanceTimersByTime(2000); });
    expect(document.querySelector("[data-bibliotek-slapp-klar]")).not.toBeNull();
    await act(async () => { vi.advanceTimersByTime(1000); });
    expect(document.querySelector("[data-bibliotek-slapp-klar]")).toBeNull();
  });

  it("⛔ ett fel från samma släpp står kvar när kvittot är borta", async () => {
    render(<Bibliotek onLaddaUpp={vi.fn(async () => {})} />);
    fireEvent.drop(slappyta(), filData([pdf("a.pdf"), new File(["x"], "d.rar", { type: "application/x-rar-compressed" })]));
    await tomKon();
    expect(document.querySelector("[data-bibliotek-slapp-klar]")).not.toBeNull();
    await act(async () => { vi.advanceTimersByTime(3000); });
    expect(document.querySelector("[data-bibliotek-slapp-klar]")).toBeNull();
    expect(document.querySelector("[data-bibliotek-slapp-fel]")?.textContent).toMatch(/d\.rar/);
  });
});
