import { useCallback, useState } from "react";
import { bottenReservPx, toppReservPx } from "../lib/menyAnkare.js";

/**
 * Var en rullgardin (en Radix-`Popover` ur en knapp) får ligga, och hur hög den får vara (0.333.0, cllp/lifehub.app#1366, punkt 2).
 *
 * ⛔ HÄNDELSEN: CP 2026-12-15, Kalenderns filter på telefon: "rullgardinen ligger inte under sin knapp. Den täcker verktygsraden och veckodagarna och klipps vid
 * bottenraden." Rutan var `max-h-[70vh]` oavsett hur mycket plats som fanns, och Radix räknar bara med fönstrets kanter: bottenraden ligger ovanpå sidan, så
 * rutan växte ned under den, och på en lägre skärm (Safari med sin adressrad, liggande telefon) fick den inte plats under knappen och vändes uppåt över
 * verktygsraden. Utan `collisionPadding` låg den dessutom mot fönstrets vänsterkant.
 *
 * Samma lösning som `OpsAtgardsblad` (0.185.0): bottenradens höjd och toppradens underkant räknas som kanter (`bottenReservPx`, `toppReservPx`), mätta när rutan
 * öppnas, och höjden är utrymmet Radix säger finns (`--radix-popover-content-available-height`) i stället för en andel av fönstret. Det som inte ryms rullar i rutan.
 *
 * Användning: `const kant = useMenyKant();` `<Popover.Root open={kant.oppen} onOpenChange={kant.onOpenChange}>` och `<Popover.Content {...kant.innehall}>`.
 *
 * @returns {{ oppen: boolean, onOpenChange: (oppen: boolean) => void, innehall: { collisionPadding: { top: number, left: number, right: number, bottom: number } } }}
 */
export function useMenyKant() {
  const [oppen, setOppen] = useState(false);
  const [kant, setKant] = useState({ top: 8, left: 8, right: 8, bottom: 8 });
  const onOpenChange = useCallback((/** @type {boolean} */ v) => {
    // Mäts när rutan öppnas, så att en ändrad höjd (tangentbord, vridning, tema) följer med. Före `setOppen`, så att första ritningen har rätt kant.
    if (v) setKant({ top: 8 + toppReservPx(), left: 8, right: 8, bottom: 8 + bottenReservPx() });
    setOppen(v);
  }, []);
  return { oppen, onOpenChange, innehall: { collisionPadding: kant } };
}

/** Rutans höjd: det utrymme Radix säger finns, aldrig mer. Tailwind måste se klassen i klartext, därför en konstant och inte en sammansättning. */
export const MENY_HOJD_KLASS = "max-h-(--radix-popover-content-available-height) overscroll-contain";
