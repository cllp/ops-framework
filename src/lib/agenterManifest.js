import { AGENTER_ID } from "./agenter.js";

/*
 * ⛔ EN EGEN FIL, SOM INTE IMPORTERAR VYN (0.304.0, cllp/lifehub.app#1151). Manifestet stod i `components/OpsAgenter.jsx`, och en app
 * läser det vid start (`validateModuler([agenterManifest(), ...])`) medan vyn laddas lat. En bundler lägger en hel modul i en bit, så
 * startbunten fick hela vyn med sig, cirka 30 kB minifierat. Den här filen importerar bara id:t ur `lib/agenter.js`. Provet
 * `agenter-manifest-1151.test.js` går igenom importerna härifrån och är rött om någon av dem når en komponent.
 */

/**
 * Manifestet, så att id och namn har ett hem.
 *
 * ⛔ INGEN SAMLING OCH INGET KORT (0.90.6). Agenter är inte en app. Den bor under
 * gruppens inställningar. `hubb: null` gör att Appar och hubben inte ritar den.
 * Ett gammalt id i gruppens appar tas bort med `utanAgenterSomApp`.
 *
 * @returns {Record<string, any>} Råmanifestet. Appen kör det genom `validateModuler`.
 */
export function agenterManifest() {
  return {
    id: AGENTER_ID,
    namn: { sv: "Agenter", en: "Agents" },
    nav: [],
    routes: [],
    samlingar: [],
    kallor: {},
    skapar: [],
    hubb: null,
    /*
     * ⛔ HJÄLPEN HÖR TILL MODULEN (0.92.1). Agenter är ramverkets modul, så
     * texten bor här och följer med varje app som registrerar manifestet.
     */
    hjalp: {
      rubrik: "Agenter",
      avsnitt: [
        {
          id: "vad-ar-agent",
          fraga: "Vad är en agent?",
          svar: `En **agent** är en medlem i gruppen som svarar med hjälp av en språkmodell. Den har namn, roll och regler för vad den får göra.

Agenten hör till **gruppen**. Byter du grupp ser du den gruppens agenter, inte dina privata.`,
          sokord: ["assistent", "bot", "ai"],
        },
        {
          id: "nycklar-vs-agent",
          fraga: "Hör nycklarna till mig eller till gruppen?",
          svar: `**Agenter** hör till gruppen: namn, roll, verktyg och minne.

**AI-nycklar** hör till **dig**. De ligger i identitetens valv och syns aldrig i klartext i en appvy. Agenten anropar med den nyckel du (eller gruppen via valvet) har kopplat, men nyckeln sparas inte i chatten.`,
          sokord: ["byok", "valv", "openai", "grok", "api"],
        },
        {
          id: "hitta-installningar",
          fraga: "Var ändrar jag en agent?",
          svar: `Öppna **Inställningar** och välj **Agenter**, eller gå via agenten i ett samtal. Där sätter du namn, roll, modell och vad den får använda.

Bara ägare och admin ändrar. Medlemmar kan läsa.`,
          sokord: ["inställningar", "modell", "kugghjul"],
        },
      ],
    },
  };
}
