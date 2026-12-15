import { createRoot } from "react-dom/client";
import { useState } from "react";
import * as Ops from "OPS_DIST";

/*
 * Ytan för skärmbilderna av kalendervalet (0.323.0, cllp/lifehub.app#1342, `scripts/kalendervalet-montage.mjs`). Filterbladet som Idag har det (Status, Vem och
 * Kalendrar), med samma kalendrar som skissen: gruppens Ekonomikalendern på, fyra egna av från start och Apple skrivskyddad. Under det kalendern, vars väljare i
 * verktygsraden är samma lista. Valen ligger i minnet på sidan, så varje bild börjar från samma läge.
 */

const KALENDRAR = [
  { id: "ekonomi", namn: "Ekonomikalendern", farg: 3, grupp: true, forvald: true },
  { id: "byten", namn: "Barnveckor · Byten", farg: 1, avFranStart: true },
  { id: "pappa", namn: "Barnveckor · Pappa", farg: 5, avFranStart: true },
  { id: "mamma", namn: "Barnveckor · Mamma", farg: 3, avFranStart: true },
  { id: "lov", namn: "Lov & Helgdagar", farg: 2, avFranStart: true },
  { id: "apple", namn: "Apple Calendar", farg: 5, sektion: "Från Apple", marke: "Skrivskyddad", avFranStart: true },
];
const SEKTIONER = [{ namn: "Gruppens kalendrar" }, { namn: "Mina kalendrar" }, { namn: "Från Apple" }];

const minne = () => {
  const varden = new Map();
  return { getItem: (/** @type {string} */ n) => (varden.has(n) ? varden.get(n) : null), setItem: (/** @type {string} */ n, /** @type {string} */ v) => void varden.set(n, v) };
};

function Bladet() {
  const [lagring] = useState(minne);
  const syn = Ops.useKalenderSynlighet({ minne: "person:grupp", kalendrar: KALENDRAR, lagring });
  const [urval, setUrval] = useState({});
  const [sort, setSort] = useState("narmast");
  return (
    <Ops.OpsFilterPanel
      layout="blad"
      ariaLabel="Filter och sortering"
      groups={[
        { id: "status", label: "Status", options: [{ value: "ny", label: "Ny" }, { value: "pagar", label: "Pågår" }, { value: "vantar", label: "Väntar" }, { value: "klar", label: "Klar" }, { value: "akut", label: "Akut" }] },
        { id: "vem", label: "Vem", options: [{ value: "jag", label: "Jag" }, { value: "james", label: "James" }] },
      ]}
      value={urval}
      onChange={setUrval}
      extraAktiv={!syn.arForval}
      sorting={{ label: "Sortering", value: sort, fallback: "narmast", options: [{ value: "narmast", label: "Närmast först" }, { value: "titel", label: "Titel A-Ö" }], onChange: setSort }}
    >
      {/* Som appen efter #1342: ingen egen rubrik och ingen ruta. `-mx-2` låter radernas hovring gå ut i bladets kant medan texten linjerar med de andra rubrikerna. */}
      <div className="-mx-2">
        <Ops.OpsKalenderLista kalendrar={KALENDRAR} syn={syn} sektioner={SEKTIONER} />
      </div>
    </Ops.OpsFilterPanel>
  );
}

function Kalendern() {
  const [lagring] = useState(minne);
  return (
    <Ops.OpsCalendar
      ariaLabel="Kalender"
      today={new Date(2026, 11, 15, 12)}
      monthsBack={0}
      monthsForward={0}
      entries={[]}
      kalendrar={KALENDRAR}
      kalendersektioner={SEKTIONER}
      kalenderMinne="person:grupp"
      lagring={lagring}
      onHanteraKalendrar={() => {}}
    />
  );
}

function App() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-4 p-4">
      <div className="flex justify-end">
        <Bladet />
      </div>
      <Kalendern />
    </div>
  );
}

createRoot(/** @type {HTMLElement} */ (document.getElementById("root"))).render(<App />);
