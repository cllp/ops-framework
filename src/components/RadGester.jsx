import { useRef, useState } from "react";
import { OpsAtgardsblad } from "./OpsAtgardsblad.jsx";
import { SvepRad } from "./SvepRad.jsx";
import { useLangtryck, arKontextTangent, LANGTRYCK_KLASS } from "./useLangtryck.js";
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
  const [punkt, setPunkt] = useState(/** @type {{ x: number, y: number, rad?: Element | null } | null} */ (null));
  // Punkten där fingret gick ner, och raden den träffade, så att menyn öppnas vid raden och inte i ett hörn (0.329.0: raden bestämmer höjden, se `radSidoRekt`).
  const senaste = useRef(/** @type {{ x: number, y: number, rad?: Element | null } | null} */ (null));
  /** Dit fokus går när en meny som öppnats med tangentbordet stängs. */
  const aterFokus = useRef(/** @type {HTMLElement | null} */ (null));
  const harMeny = poster.length > 0;
  const { handelser, stoppaSlappet } = useLangtryck({
    onLangtryck: harMeny ? () => setPunkt(senaste.current ?? { x: 0, y: 0 }) : null,
    hogerklick: true,
    utanMus: true,
    haptik: true,
    // Ett tryck på en rads egen öppna-knapp (`OpsListrad`, `oppna`) är inget tryck på raden (cllp/lifehub.app#1489).
    hoppaOver: (mal) => mal instanceof Element && Boolean(mal.closest("[data-listrad-oppna]")),
  });
  /** @param {any} e */
  const minnsPunkt = (e) => {
    if (typeof e.clientX === "number") senaste.current = { x: e.clientX, y: e.clientY, rad: e.currentTarget instanceof Element ? e.currentTarget : null };
  };
  // ⛔ TANGENTEN HAR INGEN PUNKT (lifehub.app#1340). Utan den här stod menyn i skärmens hörn, eller där ett tidigare klick hade träffat. Nu öppnas den
  // vid det som har fokus, under raden, och fokus går dit igen när den stängs.
  /** @param {any} e */
  const minnsTangent = (e) => {
    if (!arKontextTangent(e) || !(e.target instanceof HTMLElement) || !(e.currentTarget instanceof Element)) return;
    senaste.current = { x: e.target.getBoundingClientRect().left, y: e.currentTarget.getBoundingClientRect().bottom, rad: e.currentTarget };
    aterFokus.current = e.target;
  };
  const inre = (
    <div
      data-ops-radgester=""
      className={cx(harMeny && LANGTRYCK_KLASS)}
      {...handelser}
      onPointerDownCapture={minnsPunkt}
      onContextMenuCapture={minnsPunkt}
      onKeyDownCapture={minnsTangent}
      // Klicket som följer släppet efter ett långtryck öppnar inte raden.
      onClickCapture={stoppaSlappet}
    >
      {children}
    </div>
  );
  return (
    <>
      {bockaAv ? (
        <SvepRad onBockaAv={bockaAv} etikett={bockaAvEtikett ?? ""} avbruten={punkt !== null}>
          {inre}
        </SvepRad>
      ) : (
        inre
      )}
      {harMeny ? (
        <OpsAtgardsblad
          namn={namn}
          poster={poster}
          baraKnapp
          utanKnapp
          aterFokus={aterFokus}
          oppnadVid={punkt}
          onOppnadVid={(oppen) => {
            if (!oppen) setPunkt(null);
          }}
        />
      ) : null}
    </>
  );
}
