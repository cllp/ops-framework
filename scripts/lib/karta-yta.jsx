/**
 * Ytan `karta-montage.mjs` fotograferar (cllp/lifehub.app#1842): `OpsKarta` ur källan, i en ruta som i Biblioteket, i helskärm, eller i full yta som i verktyget Kartor.
 */
import { createRoot } from "react-dom/client";
import { OpsKarta } from "OPS_SRC/components/OpsKarta.jsx";
import { OpsKartaInnehall } from "OPS_SRC/components/OpsKartaVy.jsx";
import { OpsSprakProvider } from "OPS_SRC/components/OpsSprak.jsx";
import { forvalda } from "OPS_SRC/lib/ord.js";
import { ORD_OPSKARTA } from "OPS_SRC/components/OpsKarta.jsx";

const { data, lage, props = {}, tidsrad } = window.__scen;
window.__besked = [];
const besked = (namn) => (v) => window.__besked.push([namn, v]);
const med = { ...props, ...(props.andra ? { onPlats: besked("plats") } : {}), ...(props.fraga ? { onFraga: besked("fraga"), onDela: besked("dela") } : {}), onPanel: besked("panel") };
delete med.fraga;
/** Bara för att mäta att platsen räcker: tidsraden själv kommer i steg 2. */
const Tidsrad = () => <div className="flex h-14 items-center justify-center rounded-xl border border-dashed border-line bg-raised text-meta text-ink-secondary">Platsen för tidsraden</div>;

createRoot(document.getElementById("root")).render(
  <OpsSprakProvider sprak="sv">
    {lage === "ruta" ? (
      <div className="mx-auto max-w-2xl p-4">
        <OpsKarta data={data} {...med} />
      </div>
    ) : (
      <div className="h-dvh">{tidsrad ? <OpsKartaInnehall beskrivning={data} sprak="sv" texter={forvalda(ORD_OPSKARTA, "sv")} fyll {...med} tidsrad={<Tidsrad />} /> : <OpsKarta data={data} fyll={lage === "fyll"} {...med} />}</div>
    )}
  </OpsSprakProvider>,
);
