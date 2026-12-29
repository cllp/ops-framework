import { useRef, useState } from "react";
import { ChevronHogerIkon, ChevronNedIkon } from "./icons.jsx";
import { KARTIKON_FOR } from "./kartikoner.js";
import { OpsButton } from "./OpsButton.jsx";
import { OpsSwitch } from "./OpsToggle.jsx";
import { lagerFargCss } from "../lib/karta.js";
import { KartaNal } from "./KartaMarken.jsx";
import { landmarkesikon } from "./useLandmarken.js";

/**
 * Panelen Lager (cllp/lifehub.app#1842, steg 2): kartans platser, landmärkena ur kartans rutor och vädret, i grupper som går att fälla ihop och slå av och på i ett tryck.
 *
 * ⛔ GRUPPENS REGLAGE MINNS VALEN. Slås gruppen av och på igen kommer samma lager tillbaka, inte alla.
 *
 * @typedef {import("../lib/kartlager.js").Lagergrupp} Lagergrupp
 * @typedef {import("../lib/kartlager.js").Lagerrad} Lagerrad
 */

/**
 * @param {object} props
 * @param {Lagergrupp[]} props.grupper
 * @param {(rad: Lagerrad) => boolean} props.arPa
 * @param {(rader: Lagerrad[], pa: boolean) => void} props.onSatt
 * @param {(rad: Lagerrad) => string} props.under Raden under namnet: antalet, eller varför inget syns.
 * @param {(rad: Lagerrad) => boolean} props.saknas Lagret går inte att använda här.
 * @param {{ farg: string, fran: number }[]} props.skala Vindens färger, tom utan vind.
 * @param {(typ: string) => { farg: string, ikon: string } | null} props.nal Platsernas egen nål, så att raden ser ut som kartan.
 * @param {Record<string, string>} props.texter
 */
export function KartaLager({ grupper, arPa, onSatt, under, saknas, skala, nal, texter }) {
  const [oppna, setOppna] = useState(/** @type {Record<string, boolean>} */ ({}));
  const minns = useRef(/** @type {Record<string, string[]>} */ ({}));
  if (!grupper.length) return <p className="m-0 text-etikett text-ink-secondary" data-karta-lager-tomt="">{texter.lagerTomt}</p>;
  return (
    <div className="flex flex-col gap-2" data-karta-lagerlista="">
      {grupper.map((g) => {
        const oppen = oppna[g.id] ?? g.oppen;
        const gar = g.rader.filter((r) => !saknas(r));
        const paslagna = gar.filter(arPa);
        const namn = g.namn.toLowerCase();
        const ord = (oppen ? texter.stangGrupp : texter.oppnaGrupp).replace("{grupp}", () => namn);
        return (
          <section key={g.id} aria-label={g.namn} data-karta-lagergrupp={g.id}>
            <div className="flex items-center gap-1">
              <OpsButton variant="ghost" size="sm" iconOnly ariaLabel={ord} title={ord} onClick={() => setOppna((nu) => ({ ...nu, [g.id]: !oppen }))}>
                {oppen ? <ChevronNedIkon size={18} /> : <ChevronHogerIkon size={18} />}
              </OpsButton>
              <div className="min-w-0 flex-1">
                <OpsSwitch
                  placering="rad"
                  label={g.namn}
                  hint={texter.platserAlla.replace("{n}", String(g.rader.length)).replace("{pa}", String(paslagna.length))}
                  checked={paslagna.length > 0}
                  disabled={!gar.length}
                  onChange={(pa) => {
                    if (!pa) {
                      minns.current[g.id] = paslagna.map((r) => r.id);
                      onSatt(paslagna, false);
                      return;
                    }
                    const forut = gar.filter((r) => minns.current[g.id]?.includes(r.id));
                    onSatt(forut.length ? forut : gar, true);
                  }}
                />
              </div>
            </div>
            {oppen ? (
              <div className="flex flex-col pl-10">
                {g.rader.map((r) => (
                  <div key={r.id} data-karta-lagerrad={r.id}>
                    <OpsSwitch placering="rad" label={r.namn || texter.utanTyp} hint={under(r)} checked={arPa(r) && !saknas(r)} disabled={saknas(r)} onChange={(pa) => onSatt([r], pa)} ikon={<Radnal rad={r} nal={nal} />} />
                    {r.id === "vind" && skala.length && arPa(r) ? <Vindskala skala={skala} texter={texter} /> : null}
                  </div>
                ))}
              </div>
            ) : null}
          </section>
        );
      })}
    </div>
  );
}

/** Lagrets nål: samma som på kartan. @param {{ rad: Lagerrad, nal: (typ: string) => { farg: string, ikon: string } | null }} props */
function Radnal({ rad, nal }) {
  const egen = rad.sort === "slag" ? nal(rad.typer[0]) : null;
  return <KartaNal marke={{ farg: egen?.farg ?? lagerFargCss(rad.farg), ikon: egen?.ikon ?? rad.ikon, status: "" }} storlek={24} />;
}

/** @param {{ skala: { farg: string, fran: number }[], texter: Record<string, string> }} props */
function Vindskala({ skala, texter }) {
  return (
    <div role="img" aria-label={`${texter.vindskala}: ${skala.map((s) => s.fran).join(", ")}`} data-karta-vindskala="" className="flex pb-2">
      {skala.map((s) => (
        <span key={s.fran} aria-hidden="true" className="flex flex-1 flex-col gap-0.5 text-liten text-ink-muted">
          <span className="h-1.5" style={{ background: s.farg }} />
          {s.fran}
        </span>
      ))}
    </div>
  );
}

/** Ikonerna landmärkenas bilder ritas ur, gömda i sidan. @param {{ hem: import("react").RefObject<HTMLDivElement | null>, ids: string[] }} props */
export function Landmarkesikoner({ hem, ids }) {
  return (
    <div ref={hem} hidden aria-hidden="true">
      {ids.map((id) => {
        const Ikon = KARTIKON_FOR[landmarkesikon(id)] ?? KARTIKON_FOR.plats;
        return <span key={id} data-ikon={id}><Ikon size={24} /></span>;
      })}
    </div>
  );
}
