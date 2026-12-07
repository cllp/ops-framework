import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  OpsDataProvider,
  createDataSource,
  createMemorySource,
  createRoutingSource,
  glomLasningar,
  medAktivGrupp,
  useCollection,
  useDocument,
} from "../index.js";
import { cached, documentKey, throughCache } from "../data/readCache.js";

/**
 * En sparning glömmer det den ändrar i läscachen (#699).
 *
 * ⛔ HÄNDELSEN, cllp/lifehub.app#863: CP valde Svea för gruppen i Inställningar,
 * och Bokföring sa fortfarande "ingen bank vald" tills sidan laddades om. Valet
 * var sparat. Bokföring hade läst gruppens rad genom läscachen tidigare samma
 * besök, och ingenting glömde den.
 *
 * Varje prov går som händelsen: en vy läser, vyn stängs, något sparas, vyn
 * öppnas igen. Det är ommonteringen cachen finns för (#256), och därför är det
 * också där ett gammalt svar syns.
 */

/** @param {{ source: any, children: import("react").ReactNode }} props */
function Med({ source, children }) {
  return <OpsDataProvider source={source}>{children}</OpsDataProvider>;
}

function Bank() {
  const { data, loading } = useDocument("groups", "my");
  if (loading) return <p>laddar</p>;
  return <p>{`bank: ${data?.bank ?? "ingen"}`}</p>;
}

function Antal() {
  const { data, loading } = useCollection("groups");
  return <p>{loading ? "laddar" : `grupper: ${data.length}`}</p>;
}

/**
 * Monterar vyn, väntar på texten och stänger den igen.
 * @param {any} source @param {import("react").ReactElement} vy @param {string} text
 */
async function oppnaOchStang(source, vy, text) {
  const ut = render(<Med source={source}>{vy}</Med>);
  await waitFor(() => expect(screen.getByText(text)).toBeInTheDocument());
  ut.unmount();
}

describe("läscachen glömmer det en sparning ändrar (#699)", () => {
  it("en vy som öppnas efter en sparning visar det sparade, inte läget före", async () => {
    const source = createMemorySource({ groups: [{ id: "my", bank: null }] });
    await oppnaOchStang(source, <Bank />, "bank: ingen");

    await source.update("groups", "my", { bank: "svea" });

    render(<Med source={source}><Bank /></Med>);
    await waitFor(() => expect(screen.getByText("bank: svea")).toBeInTheDocument());
  });

  it("en ny rad syns i listningen som lästes före den", async () => {
    const source = createMemorySource({ groups: [{ id: "my" }] });
    await oppnaOchStang(source, <Antal />, "grupper: 1");

    await source.create("groups", { namn: "Travel" });

    render(<Med source={source}><Antal /></Med>);
    await waitFor(() => expect(screen.getByText("grupper: 2")).toBeInTheDocument());
  });

  it("ett dokument som inte fanns syns när det skapats med sitt id", async () => {
    // ⛔ "Finns inte" cachas (#256), och det svaret är just det som måste glömmas.
    const source = createMemorySource();
    await oppnaOchStang(source, <Bank />, "bank: ingen");

    await source.create("groups", { id: "my", bank: "svea" });

    render(<Med source={source}><Bank /></Med>);
    await waitFor(() => expect(screen.getByText("bank: svea")).toBeInTheDocument());
  });

  it("glömmer också när hookarna läser genom medAktivGrupp och skrivningen går genom källan bakom", async () => {
    /*
     * ⛔ SÅ SER LIFEHUB UT. Hookarna läser genom `medAktivGrupp(kalla)`, ett nytt
     * objekt, och appen behåller `kalla` (`ursprung`). En glömska per källa hade
     * hamnat i en låda ingen läser ur.
     */
    const kalla = createMemorySource({ groups: [{ id: "my", groupId: "my", bank: null }] });
    const svept = medAktivGrupp(kalla, { groupId: "my", gruppade: ["groups"] });
    await oppnaOchStang(svept, <Bank />, "bank: ingen");

    await kalla.update("groups", "my", { bank: "svea" });

    render(<Med source={svept}><Bank /></Med>);
    await waitFor(() => expect(screen.getByText("bank: svea")).toBeInTheDocument());
  });

  it("glömmer när skrivningen går genom en routande källa", async () => {
    const minne = createMemorySource({ groups: [{ id: "my", bank: null }] });
    const routing = createRoutingSource({ fallback: createMemorySource(), routes: { groups: minne } });
    await oppnaOchStang(routing, <Bank />, "bank: ingen");

    await routing.update("groups", "my", { bank: "svea" });

    render(<Med source={routing}><Bank /></Med>);
    await waitFor(() => expect(screen.getByText("bank: svea")).toBeInTheDocument());
  });

  it("glömmer också när skrivningen kastar, eftersom ett fel inte säger att inget skrevs", async () => {
    const rad = { id: "my", bank: null };
    const source = createDataSource({
      name: "tidsgräns",
      read: async () => ({ ...rad }),
      list: async () => [{ ...rad }],
      create: async (_s, d) => d,
      // Skrivningen landar, men svaret kommer aldrig fram.
      update: async (_s, _id, d) => {
        Object.assign(rad, d);
        throw new Error("deadline-exceeded");
      },
      remove: async () => {},
    });
    await oppnaOchStang(source, <Bank />, "bank: ingen");

    await expect(source.update("groups", "my", { bank: "svea" })).rejects.toThrow("deadline-exceeded");

    render(<Med source={source}><Bank /></Med>);
    await waitFor(() => expect(screen.getByText("bank: svea")).toBeInTheDocument());
  });

  it("glomLasningar glömmer efter en skrivning som inte gick genom någon källa", async () => {
    // En callable i appens functions: raden ändras utan att källan ser det.
    const rad = { id: "my", bank: null };
    const source = createDataSource({
      name: "utanfor",
      read: async () => ({ ...rad }),
      list: async () => [{ ...rad }],
      create: async (_s, d) => d,
      update: async (_s, id, d) => ({ id, ...d }),
      remove: async () => {},
    });
    await oppnaOchStang(source, <Bank />, "bank: ingen");
    rad.bank = "svea";

    // ⛔ Utan glömskan står det gamla kvar: det är därför vägen behövs.
    await oppnaOchStang(source, <Bank />, "bank: ingen");

    glomLasningar("groups", "my");

    render(<Med source={source}><Bank /></Med>);
    await waitFor(() => expect(screen.getByText("bank: svea")).toBeInTheDocument());
  });

  it("glomLasningar nekar ett anrop som inte säger vad som ska glömmas", () => {
    expect(() => glomLasningar("")).toThrow("samlingens namn krävs");
    expect(() => glomLasningar("groups", "")).toThrow("id är dokumentets id");
  });

  it("en läsning som startade före sparningen sparar inte läget före den", async () => {
    /*
     * ⛔ LOPPET. Bokföring börjar läsa, Inställningar sparar, och Bokförings svar
     * landar efteråt med läget före sparningen. Sparades det svaret hade nästa vy
     * visat "ingen bank vald" igen, och glömskan hade ångrats av sig själv.
     */
    const lagret = createMemorySource({ groups: [{ id: "my", bank: null }] });
    const nyckel = documentKey("groups", "my");
    const agare = {};

    /** @type {(v: any) => void} */
    let slapp = () => {};
    const gammal = throughCache(agare, nyckel, () => new Promise((r) => (slapp = r)));

    await lagret.update("groups", "my", { bank: "svea" });

    // Den som frågar efter sparningen får inte den pågående läsningen före den.
    const ny = throughCache(agare, nyckel, () => lagret.read("groups", "my"));
    expect(ny).not.toBe(gammal);

    slapp({ id: "my", bank: null });
    await gammal;
    expect(await ny).toEqual({ id: "my", bank: "svea" });
    expect(cached(agare, nyckel)).toEqual({ has: true, value: { id: "my", bank: "svea" } });
  });

  it("createDataSource nekar en fryst adapter i stället för att tyst sakna glömskan", () => {
    const fryst = Object.freeze({
      name: "fryst",
      read: async () => null,
      list: async () => [],
      create: async (_s, d) => d,
      update: async (_s, id, d) => ({ id, ...d }),
      remove: async () => {},
    });
    expect(() => createDataSource(fryst)).toThrow("är fryst");
  });
});
