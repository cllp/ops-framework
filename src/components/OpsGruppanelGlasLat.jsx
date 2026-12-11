import { Suspense, lazy, useEffect, useState } from "react";
import { LatGrans } from "./LatGrans.jsx";
import { OpsVantar } from "./OpsVantar.jsx";
import { useOpsSprak } from "./OpsSprak.jsx";
import { ordet } from "../lib/ord.js";
import { forladdaModul } from "../lib/forladdaModul.js";

// Den publicerade 0.312.0 växte appens startbunt över taket redan utan dagfliken.
// Gruppen hämtas efter första vyn och monteras vid första öppningen. Sedan står
// den kvar: panelen äger sin historikpost och måste få avsluta samma stängning.
const ladda = () => import("./OpsGruppanelGlas.jsx");
const Panel = lazy(() => ladda().then((m) => ({ default: m.OpsGruppanelGlas })));

/** @type {import("../lib/ord.js").Ordbok} */
export const ORD_GRUPPANEL_LAT = {
  oppnar: { sv: "Öppnar grupper", en: "Opening groups" },
  lasfel: { sv: "Grupperna gick inte att öppna. Ladda om sidan.", en: "Groups could not be opened. Reload the page." },
};

/** @param {import("react").ComponentProps<typeof import("./OpsGruppanelGlas.jsx").OpsGruppanelGlas>} props */
export function OpsGruppanelGlasLat(props) {
  const sprak = useOpsSprak();
  const [oppnad, setOppnad] = useState(Boolean(props.oppen));
  if (props.oppen && !oppnad) setOppnad(true);
  useEffect(() => forladdaModul(ladda), []);
  if (!oppnad) return null;
  const ruta = "fixed inset-x-4 top-(--sloja-topp) mt-4 z-(--z-modal) rounded-lg border border-line bg-raised p-3 text-etikett";
  return (
    <LatGrans fel={props.oppen ? <p role="alert" className={ruta}>{ordet(ORD_GRUPPANEL_LAT, "lasfel", sprak)}</p> : null}>
      <Suspense fallback={props.oppen ? <div className={ruta}><OpsVantar text={ordet(ORD_GRUPPANEL_LAT, "oppnar", sprak)} /></div> : null}>
        <Panel {...props} />
      </Suspense>
    </LatGrans>
  );
}
