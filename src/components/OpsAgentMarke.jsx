import { useState } from "react";
import { cx } from "../lib/cx.js";
import { ORD_AGENTPAUS, agentutseende } from "../lib/agentutseende.js";
import { forvalda } from "../lib/ord.js";
import { useAgentikonkatalog } from "./agentikonerLat.js";
import { AgentAntenn, AgentIkon } from "./icons.jsx";
import { useOpsSprak } from "./OpsSprak.jsx";

/**
 * En agents märke: en fyrkant med rundade hörn, ikon eller bild, och en antenn uppe till höger (cllp/lifehub.app#1633).
 *
 * CP 2026-12-23: "Det ska alltid synas att det är en agent. Med någon typ av antenn på bubblan."
 *
 * CP samma dag: antennen sitter på alla AI-agenter, vilken bild eller ikon de än har. Den följer av att raden är en agent, aldrig av att
 * ett utseende är valt.
 *
 * ⛔ ANTENNEN GÅR INTE ATT STÄNGA AV. Ingen prop, ingen variant. En människa är rund, en agent är fyrkantig med antenn.
 *
 * ⛔ SAMMA YTTERMÅTT SOM MÄNNISKANS AVATAR. Antennen ritas utanför rutan (ovanför) och tar ingen plats i layouten, så raden bredvid flyttar inte.
 * Den sticker upp 29 procent av storleken. En förälder med `overflow: hidden` eller en rullande yta utan luft ovanför klipper den:
 * `check:agentmarke` mäter det i webbläsaren för ramverkets egna ytor.
 *
 * ⛔ VAD SOM STÅR I RUTAN, i ordning: en egen bild (till exempel en logga), den valda ikonen, appens egen ikon för agenten (`icon`, till exempel
 * gruppens inbyggda assistent), annars agentikonen. Bilden fyller rutan och rundas som den; antennen ligger utanför rutan och klipps inte av
 * rundningen. Går bilden inte att hämta ritas nästa steg i ordningen, aldrig en tom ruta. Antennen har den valda färgen, annars förvalets.
 *
 * Ramverkets ytor ritar märket genom `OpsIdentity` med `agent`, så att en lista med människor och agenter har en väg.
 */

/** Sidan i px. Namnen är `OpsIdentity`s, så att människa och agent får samma yttermått. `visning` är väljarens förhandsvisning. */
export const AGENTMARKE_STORLEKAR = Object.freeze({ xs: 20, sm: 24, avatar: 28, medlem: 32, rail: 34, md: 36, lg: 48, xl: 56, visning: 96 });

/** ⛔ Klassnamnen står utskrivna: Tailwind läser källkoden som text. Numrerade tokens, inte färgnamn (`check-tokens`). */
const TONER = {
  gron: "text-agent-1 [&>[data-agentplatta]]:bg-agent-1",
  bla: "text-agent-2 [&>[data-agentplatta]]:bg-agent-2",
  rosa: "text-agent-3 [&>[data-agentplatta]]:bg-agent-3",
  orange: "text-agent-4 [&>[data-agentplatta]]:bg-agent-4",
  sand: "text-agent-5 [&>[data-agentplatta]]:bg-agent-5",
  turkos: "text-agent-6 [&>[data-agentplatta]]:bg-agent-6",
  lila: "text-agent-7 [&>[data-agentplatta]]:bg-agent-7",
  gra: "text-agent-8 [&>[data-agentplatta]]:bg-agent-8",
};

/**
 * @param {object} props
 * @param {string} props.name Agentens namn, märkets alternativtext.
 * @param {import("../lib/agentutseende.js").Agentutseende | null} [props.utseende] Saknat eller okänt värde: agentikonen på grått.
 * @param {keyof typeof AGENTMARKE_STORLEKAR} [props.size] Förval `md` (36 px).
 * @param {string} [props.imageUrl] Agentens egen bild.
 * @param {import("react").ComponentType<{ size?: number }>} [props.icon] Agentens egen ikon från appen, när ingen av de 24 är vald.
 * @param {boolean} [props.pausad] (cllp/lifehub.app#1739) Agenten är pausad: hela märket (ikon, bild och antenn) tonas ned, och alternativtexten säger
 *   "Namn, pausad". ⛔ Nedtoningen bär aldrig läget ensam: den som ritar märket bredvid ett namn säger det också i text.
 */
export function OpsAgentMarke({ name, utseende, size = "md", imageUrl, icon, pausad = false }) {
  const sprak = useOpsSprak();
  const sida = AGENTMARKE_STORLEKAR[size];
  if (!sida) {
    throw new Error(`OpsAgentMarke: okänd size "${size}". Giltiga: ${Object.keys(AGENTMARKE_STORLEKAR).join(", ")}.`);
  }
  const { ikon, farg } = agentutseende(utseende);
  // Adressen som inte gick att hämta, inte en flagga: en ny adress prövas igen.
  const [trasig, setTrasig] = useState("");
  const bild = imageUrl && imageUrl !== trasig ? imageUrl : null;
  const katalog = useAgentikonkatalog(!bild && ikon !== null);
  const Vald = !bild && ikon && katalog ? katalog[ikon] : null;
  // Den valda ikonen laddas: då står förvalet, inte appens ikon som sedan byts.
  const Ikon = Vald ?? (ikon === null ? icon : null);
  const ikonSida = Math.round(sida * (sida >= 48 ? 0.46 : 0.55));
  return (
    <span
      className={cx("relative inline-block shrink-0 align-middle", TONER[farg], pausad && "opacity-50 grayscale")}
      style={{ width: sida, height: sida }}
      role="img"
      aria-label={pausad ? `${name}, ${forvalda(ORD_AGENTPAUS, sprak).pausad}` : name}
      data-agent-pausad={pausad ? "" : undefined}
      data-agentmarke=""
      data-agent-ikon={Vald ? ikon : "bot"}
      data-agent-farg={farg}
    >
      <span aria-hidden="true" data-agentplatta="" className="absolute inset-0 flex items-center justify-center overflow-hidden rounded-[30%] [&_.lucide]:[stroke-width:2]">
        {bild ? (
          <img src={bild} alt="" data-agentbild="" onError={() => setTrasig(bild)} className="size-full object-cover" />
        ) : (
          <span className="flex text-on-agent">{Ikon ? <Ikon size={ikonSida} aria-hidden="true" /> : <AgentIkon size={ikonSida} />}</span>
        )}
      </span>
      <AgentAntenn sida={sida} />
    </span>
  );
}
