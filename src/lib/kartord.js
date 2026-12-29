/**
 * Kartvyns egna ord (cllp/lifehub.app#1842). ⛔ EN EGEN FIL SOM BARA DEN LATA VYN LÄSER: `ORD_OPSKARTA` ligger i appens startbunt, och varje ord där räknas mot
 * första vyn. Nya ord för kartan skrivs här. En app byter ett ord med samma `ord` som förut: `<OpsKarta ord={{ statusKlar: "Avgjort" }} />`.
 *
 * @type {import("./ord.js").Ordbok}
 */
export const ORD_KARTVY = {
  helaKartan: { sv: "Hela kartan", en: "Whole map" },
  visaPaneler: { sv: "Visa panelerna", en: "Show the panels" },
  doljPaneler: { sv: "Dölj panelerna", en: "Hide the panels" },
  sok: { sv: "Sök på kartan", en: "Search the map" },
  sokEllerFraga: { sv: "Sök eller fråga", en: "Search or ask" },
  fraga: { sv: "Fråga assistenten: {text}", en: "Ask the assistant: {text}" },
  filterStatus: { sv: "Visa efter status", en: "Show by status" },
  filterSlag: { sv: "Visa efter slag", en: "Show by type" },
  platslista: { sv: "Platser på kartan", en: "Places on the map" },
  ingaTraffar: { sv: 'Inga platser för "{text}".', en: 'No places for "{text}".' },
  allaDolda: { sv: "Filtret döljer alla platser.", en: "The filter hides all places." },
  visaAlla: { sv: "Visa alla", en: "Show all" },
  delAvAlla: { sv: "Visar {n} av {alla}. Sök för att hitta resten.", en: "Showing {n} of {alla}. Search to find the rest." },
  statusKlar: { sv: "Klart", en: "Settled" },
  statusOppen: { sv: "Öppet", en: "Open" },
  statusStangd: { sv: "Stängt", en: "Closed" },
  oppnaLank: { sv: "Öppna länken", en: "Open the link" },
  kalla: { sv: "Källa: {kalla}", en: "Source: {kalla}" },
  kallaHamtad: { sv: "Källa: {kalla}, hämtad {datum}", en: "Source: {kalla}, retrieved {datum}" },
  kallaSaknas: { sv: "Källan är inte angiven.", en: "The source is not given." },
  matvarden: { sv: "Mätvärden", en: "Readings" },
  fleraHar: { sv: "{n} platser här: {namn}", en: "{n} places here: {namn}" },
  andraPlats: { sv: "Ändra platsen", en: "Edit the place" },
  taBortPlats: { sv: "Ta bort platsen", en: "Remove the place" },
  markerad: { sv: "Markerad plats", en: "Marked place" },
  nyPlats: { sv: "Lägg till som plats", en: "Add as a place" },
  nyPlatsHjalp: { sv: "Håll in på kartan, eller högerklicka, för att lägga till en plats.", en: "Press and hold on the map, or right-click, to add a place." },
  dela: { sv: "Dela", en: "Share" },
  platsnamn: { sv: "Namn på platserna", en: "Names of the places" },
  taBort: { sv: "Stäng kortet", en: "Close the card" },
};
