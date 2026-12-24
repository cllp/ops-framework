/**
 * Orden i svaren på en händelse, på ett ställe (cllp/lifehub.app#1457). Egen fil och inte i `OpsSvar.jsx`, för sammanställningen
 * (`sammanstallSvar`) räknas också på servern, som inte kan läsa en komponentfil.
 *
 * @type {import("./ord.js").Ordbok}
 */
export const ORD_OPSSVAR = {
  gast: { sv: "Gäst", en: "Guest" },
  rubrik: { sv: "Svar", en: "Replies" },
  kommer: { sv: "Kommer", en: "Coming" },
  kanske: { sv: "Kanske", en: "Maybe" },
  kommerInte: { sv: "Kommer inte", en: "Not coming" },
  ejSvarat: { sv: "Har inte svarat", en: "No reply yet" },
  du: { sv: "du", en: "you" },
  sparadesInte: { sv: "Svaret sparades inte", en: "The reply was not saved" },
  svarOnskas: { sv: "Svar önskas", en: "Reply requested" },
};
