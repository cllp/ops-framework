/**
 * Ytan `karta-montage.mjs` fotograferar (cllp/lifehub.app#1842): `OpsKarta` ur källan, i en ruta som i Biblioteket, i helskärm, eller i full yta som i verktyget Kartor.
 */
import { createRoot } from "react-dom/client";
import { OpsKarta } from "OPS_SRC/components/OpsKarta.jsx";
import { OpsSprakProvider } from "OPS_SRC/components/OpsSprak.jsx";

const { data, lage, props = {} } = window.__scen;
window.__besked = [];
const besked = (namn) => (v) => window.__besked.push([namn, v]);
const med = { ...props, ...(props.andra ? { onPlats: besked("plats") } : {}), ...(props.fraga ? { onFraga: besked("fraga"), onDela: besked("dela") } : {}), onPanel: besked("panel") };
delete med.fraga;

createRoot(document.getElementById("root")).render(
  <OpsSprakProvider sprak="sv">
    {lage === "ruta" ? (
      <div className="mx-auto max-w-2xl p-4">
        <OpsKarta data={data} {...med} />
      </div>
    ) : (
      <div className="h-dvh"><OpsKarta data={data} fyll={lage === "fyll"} {...med} /></div>
    )}
  </OpsSprakProvider>,
);
