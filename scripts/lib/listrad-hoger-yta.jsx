import { createRoot } from "react-dom/client";
import * as Ops from "OPS_DIST";

/**
 * Ytan för mätningen och bilderna av listradens plats till höger (cllp/lifehub.app#1840): värdet, knappen, båda, med och utan pil, ett långt namn mot ett
 * långt belopp, och en rad utan något av det nya som jämförelse. Allt är syntetiskt. Språket kommer från `window.__lage`.
 */
const { sprak } = /** @type {any} */ (window).__lage;
const sv = sprak !== "en";
const LANGT = sv ? "Provbolaget Försäkringar och Pensioner Aktiebolag, gruppavtalet" : "The Example Insurance and Pensions Company Limited, group plan";
const IKON = (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 6h18v12H3zM3 10h18" />
  </svg>
);
const belopp = (/** @type {number} */ n) => Ops.formatCurrency(n, { decimals: "auto", ...(sv ? {} : { locale: "en-GB" }) });
const andra = (/** @type {string} */ namn) => (
  <Ops.OpsButton variant="ghost" size="sm" ariaLabel={`${sv ? "Ändra" : "Edit"} ${namn}`} onClick={() => ((/** @type {any} */ (window).__knapp = namn))}>
    {sv ? "Ändra" : "Edit"}
  </Ops.OpsButton>
);
const meny = (/** @type {string} */ namn) => (
  <Ops.OpsAtgardsblad baraKnapp namn={namn} poster={[{ id: "andra", etikett: sv ? "Ändra" : "Edit", onValj: () => {} }, { id: "bort", etikett: sv ? "Ta bort" : "Remove", onValj: () => {} }]} />
);
const meta = [{ id: "d", innehall: sv ? "12 dec" : "12 Dec" }, { id: "k", innehall: sv ? "Försäkring, dras varje månad" : "Insurance, monthly" }];
const text = <p className="m-0">{sv ? "Dras den 12:e varje månad." : "Charged on the 12th of every month."}</p>;

const RADER = [
  { id: "utan", titel: sv ? "En rad som förut" : "A row as before", meta, utfallning: text },
  { id: "varde", titel: LANGT, meta, varde: belopp(1284567.5) },
  { id: "varde-pil", titel: LANGT, meta, varde: belopp(249), utfallning: text },
  { id: "knapp", titel: LANGT, meta, hoger: andra(LANGT) },
  { id: "knapp-pil", titel: LANGT, meta, hoger: andra(LANGT), utfallning: text },
  { id: "meny", titel: LANGT, meta, hoger: meny(LANGT) },
  { id: "bada", titel: LANGT, meta, varde: belopp(12400), hoger: andra(LANGT) },
  { id: "bada-pil", titel: LANGT, meta, varde: belopp(12400), hoger: meny(LANGT), utfallning: text },
  { id: "kort", titel: sv ? "Hyra" : "Rent", varde: belopp(8950), hoger: meny(sv ? "Hyra" : "Rent"), utfallning: text },
  { id: "etikett", titel: LANGT, meta, etikett: sv ? "Ny" : "New", varde: belopp(249), utfallning: text },
];

function Yta() {
  return (
    <Ops.OpsSprakProvider sprak={sprak}>
      <main className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-5">
        <h1 className="m-0 text-titel text-ink">{sv ? "Till höger på raden" : "At the end of the row"}</h1>
        <Ops.OpsListradLista ariaLabel="Prov">
          {RADER.map((r) => (
            <Ops.OpsListrad key={r.id} {...r} namn={r.titel} ikon={IKON} markor={{ "data-prov": r.id }} />
          ))}
        </Ops.OpsListradLista>
      </main>
    </Ops.OpsSprakProvider>
  );
}

createRoot(/** @type {HTMLElement} */ (document.getElementById("root"))).render(<Yta />);
