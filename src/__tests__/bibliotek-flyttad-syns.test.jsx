import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { OpsBibliotek } from "../components/OpsBibliotek.jsx";
import { byggPost, platsBibliotek } from "../lib/bibliotek.js";
import { pekhandelser, taGreppet } from "./hjalp/greppdragning.js";

/**
 * En post som dragits till en annan plats syns där (CP 2026-11-30, med skärmbild ur gruppen TAM): "jag har skapat testfiler och dragit släppt dom, men filerna
 * försvinner och dyker inte upp på rätt plats."
 *
 * Skälet: listan döljer en flyttad post direkt, innan servern svarat, genom att komma ihåg postens id. Sedan #952 flyttar servern posten PÅ PLATS, med samma id,
 * och id:t glömdes aldrig. När man gick till platsen posten flyttats till dolde listan den där också, för resten av besöket. Före #952 fick en flyttad post ett
 * nytt id, och då märktes det inte. Det gamla provet (`bibliotek-platspanel-988.test.jsx`) lät posterna ligga kvar på sin gamla plats, så det såg inte felet.
 *
 * Här gör `onDela` det servern gör: posten får den nya platsen och behåller sitt id.
 */

const tid = 1_700_000_000_000;
const JAG = { uid: "uid-kim", roll: "medlem" };
const KIM = { uid: "uid-kim", namn: "Kim", typ: "manniska", kalla: "bibliotek" };
const GRUPP = "cps-ab";
const BARN = platsBibliotek(GRUPP, "barnplan");
const PLATSER = [{ id: GRUPP, namn: "CPS" }, { id: BARN, namn: "Barnplan" }];
const POST = { ...byggPost({ groupId: GRUPP, typ: "anteckning", rubrik: "Testfil", text: "x", skapadAv: KIM, skapad: tid, andrad: tid }), id: "p1" };

beforeEach(() => {
  pekhandelser();
  try {
    localStorage.removeItem("ops-bibliotek-platspanel");
  } catch {
    /* ingen lagring i provet */
  }
  window.matchMedia = /** @type {any} */ ((q) => ({ matches: q.includes("min-width: 1024px") || q.includes("pointer: fine"), media: q, addEventListener: () => {}, removeEventListener: () => {} }));
});
afterEach(() => {
  delete (/** @type {any} */ (window)).matchMedia;
});

/** Biblioteket med en "server": `onDela` flyttar posten på plats, med samma id, som `flyttaIBiblioteket` gör. */
function Vy() {
  const [plats, setPlats] = useState(GRUPP);
  const [alla, setAlla] = useState([POST]);
  return (
    <OpsBibliotek
      poster={alla.filter((p) => p.groupId === plats)}
      jag={JAG}
      grupper={PLATSER}
      platser={PLATSER}
      plats={plats}
      onPlats={setPlats}
      onOppna={() => {}}
      onStang={() => {}}
      onSkapa={() => {}}
      onSpara={() => {}}
      onRadera={() => {}}
      onDela={async ({ id, groupId }) => {
        setAlla((a) => a.map((p) => (p.id === id ? { ...p, groupId } : p)));
      }}
      hubHref="/hub"
    />
  );
}

const platsKnapp = (id) => /** @type {HTMLElement} */ (document.querySelector(`[data-platspanel-plats="${id}"]`));
const raden = () => /** @type {HTMLElement} */ (screen.getByText("Testfil").closest("[data-bibliotek-kort]"));

describe("⛔ en flyttad post syns på platsen den flyttats till (samma id efter #952)", () => {
  it("dra till Barnplan, gå till Barnplan: posten står där", async () => {
    render(<Vy />);
    const g = taGreppet(raden());
    g.over(platsKnapp(BARN));
    g.slapp(platsKnapp(BARN));
    await waitFor(() => expect(screen.queryByText("Testfil")).toBeNull());
    await waitFor(() => expect(document.querySelector("[data-bibliotek-flyttad]")?.textContent).toContain("Flyttad till Barnplan."));
    await act(async () => {
      fireEvent.click(platsKnapp(BARN));
    });
    expect(screen.getByText("Testfil")).toBeTruthy();
  });

  it("och tillbaka till CPS igen: posten står där, inte dold av den första flytten", async () => {
    render(<Vy />);
    const flytta = async (till) => {
      const g = taGreppet(raden());
      g.over(platsKnapp(till));
      g.slapp(platsKnapp(till));
      await waitFor(() => expect(document.querySelector("[data-bibliotek-flyttad]")).not.toBeNull());
      await act(async () => {
        fireEvent.click(platsKnapp(till));
      });
    };
    await flytta(BARN);
    expect(screen.getByText("Testfil")).toBeTruthy();
    await flytta(GRUPP);
    expect(screen.getByText("Testfil")).toBeTruthy();
  });
});
