import { useState } from "react";
import { createRoot } from "react-dom/client";
import { IKON_FOR, OpsIdentity, OpsProcess, OpsView } from "OPS_DIST";

/** Ytan för `check-process.mjs` (cllp/lifehub.app#1630): en process att visa, och samma process att ändra med `#andra`. */
const agent = (namn, tone) => <OpsIdentity name={namn} seed={namn} tone={tone} icon={IKON_FOR.agent} />;
const person = (namn, tone) => <OpsIdentity name={namn} seed={namn} tone={tone} rund />;
const Skold = ({ size }) => <IKON_FOR.integritet size={size} />;
const START = [
  { id: "kvitton", namn: "Kvitton", text: "Samlar in och kopplar till köpen", vem: "Ekonomiagenten", marke: agent("Ekonomiagenten", 1), lage: { text: "Pågår" } },
  { id: "bokforing", namn: "Bokföring", text: "Bokför och märker det som är oklart", vem: "Ekonomiagenten", marke: agent("Ekonomiagenten", 1), innehall: <button type="button" id="eget">Hyran</button> },
  { id: "oklart", namn: "Oklart", text: "Svarar på frågorna", vem: "Anna", marke: person("Anna", 4) },
  { id: "avstamning", namn: "Avstämning", text: "Ser att banken och boken stämmer", vem: "Life Hub", ikon: Skold },
  { id: "godkann", namn: "Godkänn", text: "Säger ja till månaden", vem: "Du", marke: person("Claes Philip", 2) },
];

function Yta() {
  const [steg, setSteg] = useState(START);
  const [oppnat, setOppnat] = useState("");
  const andra = location.hash === "#andra" || window.__andra;
  return (
    <OpsView>
      <OpsProcess
        steg={steg}
        ariaLabel="Månadens bokföring"
        onOppna={setOppnat}
        andra={
          andra
            ? {
                onOrdning: (ids) => setSteg(ids.map((id) => steg.find((s) => s.id === id))),
                onLaggTill: (i) => setSteg([...steg.slice(0, i), { id: `ny${steg.length}`, namn: "Nytt steg" }, ...steg.slice(i)]),
                onTaBort: (id) => setSteg(steg.filter((s) => s.id !== id)),
                utanMellanplus: andra === "utan" || undefined,
              }
            : undefined
        }
      />
      <output id="oppnat" className="sr-only">{oppnat}</output>
    </OpsView>
  );
}
createRoot(document.getElementById("root")).render(<Yta />);
