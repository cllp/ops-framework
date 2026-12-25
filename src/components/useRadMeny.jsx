import { useRef, useState } from "react";
import { OpsAtgardsblad } from "./OpsAtgardsblad.jsx";
import { useLangtryck, arKontextTangent, LANGTRYCK_KLASS } from "./useLangtryck.js";

/**
 * Menyn bakom ett långtryck på en rad (lifehub.app#1340): håll fingret på raden, högerklicka eller Shift+F10. Samma väg för Idags rader
 * (`RadGester`), kalenderns dagpanel, gruppanelen och Bibliotekets platser.
 *
 * Radens element får `props`, och `meny` ritas BREDVID elementet, aldrig inuti: menyn ligger i en portal, men React bubblar händelserna
 * upp genom trädet, så ett val i en meny inuti raden hade också tryckt på raden.
 *
 * @param {object} val
 * @param {string} val.namn Radens namn, för menyns namn.
 * @param {import("./OpsAtgardsblad.jsx").Atgard[]} val.poster Utan poster finns inget långtryck, och `props` är tomma.
 * @param {(mal: EventTarget | null) => boolean} [val.hoppaOver] Delar av raden med sitt eget tryck.
 */
export function useRadMeny({ namn, poster, hoppaOver }) {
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
    hoppaOver,
  });
  /** @param {any} e */
  const minnsPunkt = (e) => {
    if (typeof e.clientX !== "number") return;
    senaste.current = { x: e.clientX, y: e.clientY, rad: e.currentTarget instanceof Element ? e.currentTarget : null };
    aterFokus.current = null;
  };
  // ⛔ TANGENTEN HAR INGEN PUNKT (lifehub.app#1340). Utan den här stod menyn i skärmens hörn, eller där ett tidigare klick hade träffat. Nu öppnas den
  // vid det som har fokus, under raden, och fokus går dit igen när den stängs.
  /** @param {any} e */
  const minnsTangent = (e) => {
    if (!arKontextTangent(e) || !(e.target instanceof HTMLElement) || !(e.currentTarget instanceof Element)) return;
    senaste.current = { x: e.target.getBoundingClientRect().left, y: e.currentTarget.getBoundingClientRect().bottom, rad: e.currentTarget };
    aterFokus.current = e.target;
  };
  /** @type {Record<string, any>} */
  const props = harMeny
    ? {
        ...handelser,
        onPointerDownCapture: minnsPunkt,
        onContextMenuCapture: minnsPunkt,
        onKeyDownCapture: minnsTangent,
        // Klicket som följer släppet efter ett långtryck väljer inte raden.
        onClickCapture: stoppaSlappet,
      }
    : {};
  const meny = harMeny ? (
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
  ) : null;
  return { aktiv: harMeny, oppen: punkt !== null, klass: harMeny ? LANGTRYCK_KLASS : "", props, meny };
}

/**
 * `useRadMeny` för rader i en lista, där en krok per rad inte går att anropa i själva listan: barnet får radens egenskaper och klass.
 *
 * @param {object} props
 * @param {string} props.namn
 * @param {import("./OpsAtgardsblad.jsx").Atgard[]} props.poster
 * @param {(mal: EventTarget | null) => boolean} [props.hoppaOver]
 * @param {(rad: { props: Record<string, any>, klass: string }) => import("react").ReactNode} props.children
 */
export function RadMeny({ namn, poster, hoppaOver, children }) {
  const { props, klass, meny } = useRadMeny({ namn, poster, hoppaOver });
  return (
    <>
      {children({ props, klass })}
      {meny}
    </>
  );
}
