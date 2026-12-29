import { SvepRad } from "./SvepRad.jsx";
import { useRadMeny } from "./useRadMeny.jsx";
import { cx } from "../lib/cx.js";

/**
 * Svepet och långtrycket på en rad i Idag och Kommande (0.322.0, lifehub.app#1240, Idag 2.4 del 2).
 *
 * ⛔ LÅNGTRYCKET VISAR SAMMA ÅTGÄRDER SOM RADENS PANEL: Öppna, källans egna (`radkallor.atgarder`) och Dela. Inga nya åtgärder (CP:s beslut
 * 2026-12-14: "Samma åtgärder som detaljvyn. Inga nya åtgärder i bladet."). Utan poster finns inget långtryck, och raden är som förut.
 *
 * ⛔ INGEN ⋮ PÅ RADEN. Skissen CP valde har ingen, och tangentbordet och skärmläsaren når samma åtgärder genom att öppna raden. Menyn
 * öppnas vid punkten där fingret höll in (`OpsAtgardsblad` med `oppnadVid`), som chattens bubbla på pekskärm.
 *
 * @param {object} props
 * @param {string} props.namn Radens titel, för menyns namn.
 * @param {import("./OpsAtgardsblad.jsx").Atgard[]} props.poster
 * @param {(() => void | Promise<unknown>) | undefined} [props.bockaAv] Svepet åt höger. Utan den går raden inte att svepa.
 * @param {string} [props.bockaAvEtikett] Ordet för svepet åt höger. Krävs med `bockaAv`.
 * @param {import("react").ReactNode} props.children
 */
export function RadGester({ namn, poster, bockaAv, bockaAvEtikett, children }) {
  if (bockaAv && !bockaAvEtikett) throw new Error(`RadGester: svepet på raden "${namn}" saknar sitt ord (bockaAvEtikett). Ett svep utan ord är en gest ingen kan läsa upp.`);
  // Ett tryck på en rads egen öppna-knapp (`OpsListrad`, `oppna`) är inget tryck på raden (cllp/lifehub.app#1489), och inte på knappen till höger
  // (`hoger`) eller i menyn den öppnar, som ligger i en portal utanför raden (#1840).
  const radMeny = useRadMeny({ namn, poster, hoppaOver: (mal) => mal instanceof Element && (Boolean(mal.closest("[data-listrad-oppna], [data-listrad-hoger]")) || !mal.closest("[data-ops-radgester]")) });
  const inre = (
    <div data-ops-radgester="" className={cx(radMeny.klass)} {...radMeny.props}>
      {children}
    </div>
  );
  return (
    <>
      {bockaAv ? (
        <SvepRad onBockaAv={bockaAv} etikett={bockaAvEtikett ?? ""} avbruten={radMeny.oppen}>
          {inre}
        </SvepRad>
      ) : (
        inre
      )}
      {radMeny.meny}
    </>
  );
}
