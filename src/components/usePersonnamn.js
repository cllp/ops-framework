import { useCallback } from "react";
import { useInloggad } from "../auth/auth.jsx";
import { NAMN_RESERV, personnamn, varnaNamnSaknas } from "../lib/personnamn.js";
import { useOpsSprak } from "./OpsSprak.jsx";

/**
 * Löser en persons visningsnamn i en vy (0.40.1, #218): medlemskapets namn, annars den inloggades namn ur
 * inloggningen om raden är hens, annars hens e-post, annars "Ny medlem" (0.323.0, cllp/lifehub.app#1334: en annan persons
 * adress visas aldrig, och inte heller en del av den). Ett namn som är uid:t räknas som saknat (lifehub.app#714). Aldrig
 * ett id. Se `lib/personnamn.js`.
 *
 * ⛔ RADENS `epost` RITAS INTE LÄNGRE FÖR ANDRA (0.323.0, #1334). Parametern finns kvar så att anropen inte ändras.
 * CP 2026-11-16 ville ha adressen som reserv ("Det får ALDRIG stå namn saknas"), men en ny medlem utan namn visades då
 * med sin adress för hela gruppen. Reserven är nu den neutrala texten "Ny medlem".
 *
 * Fungerar utan `OpsAuthProvider` (då finns ingen inloggad att låna namn av), så en vy som ritas i ett prov eller
 * i en app utan ramverkets inloggning faller till "Namn saknas" i stället för att kasta.
 *
 * ⛔ `laddar` (0.240.0): sant medan vyn hämtar namn eller adresser. Raden säger då "Hämtar namn …" och ingen varning
 * skrivs, eftersom inget saknas än. CP 2026-11-18: "Namn Saknas skall aldrig finnas inte ens under progress."
 * Reservorden följer appens språk (`useOpsSprak`).
 *
 * @returns {(namn: unknown, id?: string, epost?: unknown, laddar?: boolean) => { text: string, saknas: boolean, laddar?: boolean }}
 */
export function usePersonnamn() {
  const inloggad = useInloggad();
  const sprak = useOpsSprak();
  return useCallback(
    (namn, id, epost, laddar = false) => {
      const ord = NAMN_RESERV[sprak === "en" ? "en" : "sv"];
      const svar = personnamn(namn, { id, inloggad, epost, laddar, saknas: ord.saknas, laddas: ord.laddar });
      if (svar.saknas && !svar.laddar && id) varnaNamnSaknas(id);
      return svar;
    },
    [inloggad, sprak],
  );
}
