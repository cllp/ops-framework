/**
 * En tom sökväg läser inget och tar aldrig ned sidan (cllp/lifehub.app#1661).
 *
 * Källan i provet är Firestores: `createFirestoreSource` ovanpå SDK:ns egen `collection`, som kastar på en tom sökväg. Med minnesadaptern var proven gröna medan Ärenden gick sönder för
 * alla. Därför provas minnesadaptern också: den ska neka det Firestore nekar.
 */
import { describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";

import { OpsDataProvider, useCollection, useLiveCollection } from "../data/useData.jsx";
import { createFirestoreSource } from "../data/firestore.js";
import { createMemorySource } from "../data/adapters.js";

/** SDK:n som Firestore-adaptern får. `collection` kastar som den riktiga (mätt mot firebase/firestore i lifehub.app). */
function attrapp() {
  const collection = vi.fn((_db, /** @type {string} */ vag) => {
    if (!vag || vag.split("/").includes("")) throw new Error("Function collection() cannot be called with an empty path.");
    return { vag };
  });
  const rader = { docs: [{ id: "r1", data: () => ({ namn: "Rad" }) }] };
  const avsluta = vi.fn();
  return {
    collection,
    avsluta,
    sdk: /** @type {any} */ ({
      ...Object.fromEntries(["doc", "getDoc", "addDoc", "setDoc", "updateDoc", "deleteDoc"].map((n) => [n, vi.fn()])),
      collection,
      query: (/** @type {any} */ c) => c,
      where: () => ({}),
      orderBy: () => ({}),
      limit: () => ({}),
      getDocs: async () => rader,
      onSnapshot: (/** @type {any} */ _q, /** @type {any} */ onData) => {
        onData(rader);
        return avsluta;
      },
    }),
  };
}

const KROKAR = /** @type {const} */ ([
  ["useLiveCollection", useLiveCollection],
  ["useCollection", useCollection],
]);

describe.each(KROKAR)("%s", (_namn, krok) => {
  /** @type {any[]} */
  let svar = [];
  function Vy({ vag }) {
    const s = krok(vag, { where: { a: 1 } });
    svar.push(s);
    return <p>{`${s.data.length} ${s.loading ? "laddar" : "klar"} ${s.error ? "fel" : "utan fel"}`}</p>;
  }
  const yta = (/** @type {any} */ kalla, /** @type {any} */ vag) => (
    <OpsDataProvider source={kalla}>
      <Vy vag={vag} />
    </OpsDataProvider>
  );

  it.each([[""], [null], [undefined]])("⛔ sökvägen %j läser inget, laddar inte och kastar inte, mot Firestore", async (vag) => {
    svar = [];
    const { sdk, collection } = attrapp();
    const kalla = createFirestoreSource({ db: /** @type {any} */ ({}), sdk });
    const { rerender } = render(yta(kalla, vag));
    await act(async () => {});
    expect(screen.getByText("0 klar utan fel")).toBeTruthy();
    expect(collection).not.toHaveBeenCalled();
    rerender(yta(kalla, vag));
    expect(new Set(svar.map((s) => s.data)).size).toBe(1);
  });

  it("en sökväg som kommer efteråt läses och laddar från första ritningen, och försvinner den är raderna borta", async () => {
    const { sdk } = attrapp();
    const kalla = createFirestoreSource({ db: /** @type {any} */ ({}), sdk });
    const { rerender } = render(yta(kalla, ""));
    await act(async () => {});
    svar = [];
    await act(async () => rerender(yta(kalla, "ting")));
    expect(svar[0].loading).toBe(true);
    expect(await screen.findByText("1 klar utan fel")).toBeTruthy();
    svar = [];
    await act(async () => rerender(yta(kalla, "")));
    expect(svar.every((s) => s.data.length === 0 && s.loading === false)).toBe(true);
  });
});

describe("minnesadaptern nekar det Firestore nekar", () => {
  it.each([[""], ["groups//arenden"], ["groups/a/"]])("⛔ %j är ingen samling", async (vag) => {
    const kalla = createMemorySource({});
    await expect(kalla.list(vag)).rejects.toThrow(/ingen samling/);
    await expect(kalla.read(vag, "x")).rejects.toThrow(/ingen samling/);
    await expect(kalla.create(vag, /** @type {any} */ ({ id: "x" }))).rejects.toThrow(/ingen samling/);
  });
});
