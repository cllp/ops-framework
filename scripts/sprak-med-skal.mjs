/**
 * Texterna som `check-sprak` hittar och som SKA stå utanför en ordbok, var och en med skälet (cllp/lifehub.app#1769).
 *
 * ⛔ TAKET ÄR NOLL FÖR ALLT ANNAT. En rad hör hit bara när texten aldrig översätts: till den som bygger, till loggen, ett namn, kod eller en enhet.
 * En rad vars text inte längre finns i filen gör vakten röd, så att listan inte växer till en lista över gamla lov.
 */
const UTVECKLARFEL = "Fel till den som bygger appen (kastas som Error). Personen ser det aldrig.";
const LOGG = "Går bara till felrapporten och loggen, aldrig till skärmen.";

/** @type {{ fil: string, text: string, antal?: number, skal: string }[]} */
export const MED_SKAL = [
  { fil: "components/OpsAppShell.jsx", text: "Svara är borta: dialogen med agenten står i chatten, och Agent tar dit det sagda (talk.onAgent).", skal: UTVECKLARFEL },
  { fil: "components/OpsAppShell.jsx", text: "Meddelande heter talk.onMeddelande, och Fortsätt i chatten är Agent (talk.onAgent).", skal: UTVECKLARFEL },
  { fil: "components/OpsAppShell.jsx", text: "Fortsätt i chatten är Agent (talk.onAgent), och Meddelande har ett fast ord.", skal: UTVECKLARFEL },
  { fil: "components/OpsMeddelanden.jsx", text: "ska vara ett objekt, fick", skal: UTVECKLARFEL },
  { fil: "components/OpsMeddelanden.jsx", text: "samtal ska vara samtalets id", skal: UTVECKLARFEL },
  { fil: "components/OpsMeddelanden.jsx", text: "text ska vara en sträng som inte är tom", skal: UTVECKLARFEL },
  { fil: "components/OpsMeddelanden.jsx", text: "nyckel ska vara en sträng eller ett tal", skal: UTVECKLARFEL },
  { fil: "components/OpsPlatsfiler.jsx", text: "en händelses plats", skal: UTVECKLARFEL },
  { fil: "components/OpsPlatsfiler.jsx", text: "ett ärendes plats", skal: UTVECKLARFEL },
  { fil: "components/OpsMeddelanden.jsx", text: "filen saknas i svaret", skal: LOGG },
  { fil: "components/OpsMeddelanden.jsx", text: "läsningen föll", skal: LOGG },
  { fil: "components/OpsKalenderLista.jsx", text: "Gruppens kalendrar", skal: "Jämförs med namnet appen skickar, ritas aldrig: rubriken står i ordboken." },
  { fil: "components/OpsKalenderLista.jsx", text: "Group calendars", skal: "Jämförs med namnet appen skickar, ritas aldrig." },
  { fil: "components/OpsKalenderLista.jsx", text: "Mina kalendrar", skal: "Jämförs med namnet appen skickar, ritas aldrig." },
  { fil: "components/OpsInloggning.jsx", text: "Swe", skal: "Språkväljarens knapp: språkets eget kortnamn, lika på båda språken." },
  { fil: "components/OpsInloggning.jsx", text: "Eng", skal: "Språkväljarens knapp: språkets eget kortnamn, lika på båda språken." },
  { fil: "components/OpsByLifeHub.jsx", text: "by Life Hub", skal: "Varumärket." },
  { fil: "components/OpsTalkRostdel.jsx", text: "TALK", skal: "Funktionens namn." },
  { fil: "components/OpsMeny.jsx", text: "ops-framework v", skal: "Paketets namn och version." },
  { fil: "components/OpsMeddelanden.jsx", text: "AI", skal: "Samma förkortning på båda språken." },
  { fil: "components/OpsMedlemmar.jsx", text: "AI", skal: "Samma förkortning på båda språken." },
  { fil: "components/OpsIkonValjare.jsx", text: "Aa", skal: "Teckenprov, inget ord." },
  { fil: "components/OpsFilePicker.jsx", text: "px ·", skal: "Enheten för bildens mått." },
  { fil: "components/OpsFargval.jsx", text: "#8e7a4e", skal: "Ett färgvärde som exempel." },
  { fil: "components/OpsBeskrivenApp.jsx", text: "https://", skal: "Början av en adress." },
  { fil: "components/OpsBibliotek.jsx", text: "https://", skal: "Början av en adress." },
  { fil: "components/DelaLankFalt.jsx", text: "/g/", skal: "En del av adressen." },
];
