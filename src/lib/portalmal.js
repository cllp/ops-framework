import { createContext } from "react";

/**
 * Vart en dialog eller meny ritas (cllp/lifehub.app#1502). `null` är förvalet: sist i `<body>`.
 *
 * ⛔ EN YTA I WEBBLÄSARENS HELSKÄRM VISAR BARA SITT EGET INNEHÅLL. Det som ritas i `<body>` syns inte. Årsvyn sätter därför sin yta här för dagrutan,
 * och `OpsModal` och långtrycksmenyn (`OpsAtgardsblad`) ritas inne i den. ⛔ En modal med ett mål ligger inne i ett lager över hela skärmen och räknas
 * inte som en panel: bottenraden är inte framme och ska inte lyftas över den.
 */
export const PortalMalKontext = createContext(/** @type {HTMLElement | null} */ (null));
