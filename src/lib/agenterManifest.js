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
     *
     * ⛔ BÅDA SPRÅKEN (0.307.0, #719, cllp/lifehub.app#1111). Rubriken och varje fält bär `{ sv, en }`, och hjälpsidan lägger ut dem på
     * personens språk. Saknas ett språk kastar `byggModulHjalp` med fältets sökväg när appen startar.
     */
    hjalp: {
      rubrik: { sv: "Agenter", en: "Agents" },
      avsnitt: [
        {
          id: "vad-ar-agent",
          fraga: { sv: "Vad är en agent?", en: "What is an agent?" },
          svar: {
            sv: `En **agent** är en medlem i gruppen som svarar med hjälp av en språkmodell. Den har namn, roll och regler för vad den får göra.

Gruppens assistent hör till **gruppen**. En egen agent ägs av en person i Identity och bjuds in till grupper.`,
            en: `An **agent** is a member of the group that answers with the help of a language model. It has a name, a role and rules for what it may do.

The group's assistant belongs to the **group**. A personal agent is owned by a person in Identity and is invited to groups.`,
          },
          sokord: { sv: ["assistent", "bot", "ai"], en: ["assistant", "bot", "ai"] },
        },
        {
          id: "nycklar-vs-agent",
          fraga: { sv: "Hör nycklarna till mig eller till gruppen?", en: "Do the keys belong to me or to the group?" },
          svar: {
            sv: `En **agent** ägs av en person i Identity och bjuds in till grupper. Gruppens assistent hör till gruppen.

**AI-nycklar** hör till **dig**. De ligger i identitetens valv och syns aldrig i klartext i en appvy. Agenten anropar med den nyckel du (eller gruppen via valvet) har kopplat, men nyckeln sparas inte i chatten.`,
            en: `An **agent** is owned by a person in Identity and is invited to groups. The group's assistant belongs to the group.

**AI keys** belong to **you**. They are kept in the identity vault and are never shown in plain text in an app view. The agent calls with the key you (or the group, through the vault) have connected, but the key is not saved in the chat.`,
          },
          sokord: { sv: ["byok", "valv", "openai", "grok", "api"], en: ["byok", "vault", "openai", "grok", "api"] },
        },
        {
          id: "hitta-installningar",
          fraga: { sv: "Var ändrar jag en agent?", en: "Where do I change an agent?" },
          svar: {
            sv: `Öppna **Inställningar** och välj **Agenter**, eller gå via agenten i ett samtal. Där sätter du namn, roll, modell och vad den får använda.

Bara ägare och admin ändrar. Medlemmar kan läsa.`,
            en: `Open **Settings** and choose **Agents**, or go through the agent in a conversation. There you set the name, role, model and what it may use.

Only owners and admins make changes. Members can read.`,
          },
          sokord: { sv: ["inställningar", "modell", "kugghjul"], en: ["settings", "model", "gear"] },
        },
      ],
    },
  };
}
