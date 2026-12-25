/**
 * Generell hjälp: grundfunktionerna som alltid finns (0.92.1).
 *
 * ⛔ TEXTEN ÄR RAMVERKETS. Appens egna appar bär sin hjälp i modulens `hjalp`.
 * Här står bara det som finns utan någon installerad modul: Idag, kalender,
 * ärenden, grupper, medlemskap, inställningar och konto.
 *
 * ⛔ BÅDA SPRÅKEN I SAMMA AVSNITT (0.307.0, #719, cllp/lifehub.app#1111). Med engelska valt stod grundfunktionerna på svenska, eftersom
 * de bara fanns på svenska. Nu bär varje fält som ritas `{ sv, en }`, bredvid varandra, i samma form som appens avsnitt. En engelsk
 * kopia av filen hade glidit isär första gången någon rättade en mening. Hjälpsidan lägger ut dem på personens språk
 * (`hjalpPaSprak`), och ett fält som saknar ett språk är ett fel med sökvägen, aldrig svenska i stället. Provet
 * `hjalp-sprak-719.test.jsx` kör vakten `saknadeHjalpsprak` över hela filen.
 */

/** Id på grundsektionen i djuplänken `#hjalp/grund`. */
export const GRUND_ID = "grund";

/**
 * @typedef {import("../lib/modilhjalp.js").HjalpAvsnittKalla} HjalpAvsnittKalla
 * @typedef {import("../lib/modilhjalp.js").HjalpText} HjalpText
 */

/**
 * Ett område i källan, på båda språken.
 *
 * @typedef {object} HjalpOmradeKalla
 * @property {string} id
 * @property {HjalpText} rubrik
 * @property {ReadonlyArray<HjalpAvsnittKalla>} avsnitt
 */

/**
 * Ett område utlagt på ett språk, som hjälpsidan ritar och söker i.
 *
 * @typedef {object} HjalpOmrade
 * @property {string} id
 * @property {string} rubrik
 * @property {ReadonlyArray<import("../lib/modilhjalp.js").HjalpAvsnitt>} avsnitt
 */

/**
 * @param {string} id
 * @param {HjalpText} fraga
 * @param {HjalpText} svar
 * @param {{ sv: string[], en: string[] }} sokord
 * @returns {HjalpAvsnittKalla}
 */
function a(id, fraga, svar, sokord) {
  return Object.freeze({
    id,
    fraga: Object.freeze(fraga),
    svar: Object.freeze(svar),
    sokord: Object.freeze({ sv: Object.freeze(sokord.sv), en: Object.freeze(sokord.en) }),
  });
}

/** @type {ReadonlyArray<HjalpOmradeKalla>} */
export const GENERELL_OMRADEN = Object.freeze([
  Object.freeze({
    id: "kom-igang",
    rubrik: Object.freeze({ sv: "Kom igång", en: "Getting started" }),
    avsnitt: Object.freeze([
      a(
        "idag-oversikt",
        { sv: "Vad är Idag och Översikt?", en: "What are Today and Overview?" },
        {
          sv: `**Idag** svarar på vad som kräver dig nu. **Översikt** (eller hubben) visar gruppens verktyg och genvägar.

Det är två frågor. En sida som försöker svara på båda svarar sämre på den ena.`,
          en: `**Today** answers what needs you right now. **Overview** (or the hub) shows the group's tools and shortcuts.

Those are two questions. A page that tries to answer both answers one of them worse.`,
        },
        {
          sv: ["hem", "startsida", "hubb", "verktyg", "appar"],
          en: ["home", "start page", "hub", "tools", "apps"],
        },
      ),
      a(
        "navigering",
        { sv: "Hur hittar jag runt?", en: "How do I find my way around?" },
        {
          sv: `Bottenraden på telefonen (och menyn på större skärm) tar dig till Idag, kalender, inkorg, verktyg och mer.

Står **Hem** först i raden är det startsidan för gruppen du är i. Byter du grupp följer Hem med dit.

**Verktyg** öppnar gruppens installerade verktyg. Ett verktyg du inte installerat syns inte där, och har ingen hjälp heller.

Plusknappen (**Ny**) skapar något: ett ärende, en anteckning, en inspelning eller det verktygen erbjuder.`,
          en: `The bar at the bottom of the phone (and the menu on a larger screen) takes you to Today, the calendar, the inbox, tools and more.

If **Home** is first in the bar, it is the start page of the group you are in. When you switch groups, Home follows you there.

**Tools** opens the group's installed tools. A tool you have not installed does not show up there, and has no help either.

The plus button (**New**) creates something: a case, a note, a recording or whatever the tools offer.`,
        },
        {
          sv: ["meny", "botten", "plus", "ny", "verktyg", "appar"],
          en: ["menu", "bottom", "plus", "new", "tools", "apps"],
        },
      ),
    ]),
  }),
  Object.freeze({
    id: "kalender",
    rubrik: Object.freeze({ sv: "Kalender", en: "Calendar" }),
    avsnitt: Object.freeze([
      a(
        "kalender-vy",
        { sv: "Vad visar kalendern?", en: "What does the calendar show?" },
        {
          sv: `Kalendern samlar händelser från gruppen och från dig: möten, uppgifter med datum och det verktygen lägger in.

Du kan byta mellan månad, vecka och dag. En dag utan poster är tom med flit, inte ett fel.`,
          en: `The calendar gathers events from the group and from you: meetings, tasks with a date and whatever the tools add.

You can switch between month, week and day. A day without entries is empty on purpose, not an error.`,
        },
        {
          sv: ["månad", "vecka", "dag", "händelse"],
          en: ["month", "week", "day", "event"],
        },
      ),
      a(
        "kalender-egna",
        { sv: "Gruppens kalender och mina kalendrar", en: "The group's calendar and my calendars" },
        {
          sv: `**Gruppens kalendrar** syns för alla i gruppen. En händelse hamnar i den förvalda om inget annat väljs.

**Dina egna kalendrar** syns bara för dig. Poster i dem kan blockera din tillgänglighet när andra bokar.`,
          en: `**The group's calendars** are visible to everyone in the group. An event goes into the default one unless you choose another.

**Your own calendars** are visible only to you. Entries in them can block your availability when others book.`,
        },
        {
          sv: ["tillgänglighet", "frånvaro", "förvald"],
          en: ["availability", "absence", "default"],
        },
      ),
    ]),
  }),
  Object.freeze({
    id: "arenden",
    rubrik: Object.freeze({ sv: "Ärenden och inkorg", en: "Cases and inbox" }),
    avsnitt: Object.freeze([
      a(
        "inkorg",
        { sv: "Vad är inkorgen?", en: "What is the inbox?" },
        {
          sv: `Inkorgen samlar det som väntar på dig: nya poster, saker att godkänna och det verktygen skickar in.

När du tar hand om en post lämnar den inkorgen. Det betyder att den är omvandlad eller avklarad enligt sorten, inte alltid att hela arbetet är slut.

Ett ärende kan ha läget Pågår: någon har tagit det men det är inte klart. Det räknas som öppet tills det är hanterat.

Ett ärende kan också vara parkerat. Det ska kommas ihåg men inte göras just nu, och det räknas inte som öppet.`,
          en: `The inbox gathers what is waiting for you: new entries, things to approve and whatever the tools send in.

When you take care of an entry it leaves the inbox. That means it has been converted or completed according to its kind, not always that all the work is done.

A case can be In progress: someone has taken it but it is not finished. It counts as open until it is handled.

A case can also be parked. It should be remembered but not done right now, and it does not count as open.`,
        },
        {
          sv: ["ärende", "kö", "hanterad", "ny", "pågår", "parkerad"],
          en: ["case", "queue", "handled", "new", "in progress", "parked"],
        },
      ),
      a(
        "arende-svar",
        { sv: "Svara på ett ärende", en: "Reply to a case" },
        {
          sv: `Öppna posten och skriv i tråden. Vissa sorter går vidare till ett externt ärende (till exempel GitHub). Då står det vart kommentaren tar vägen innan du skickar.

En post utan förfallodatum syns i inkorgen men blir inte en kalenderhändelse.`,
          en: `Open the entry and write in the thread. Some kinds continue to an external issue (GitHub, for example). Then it says where the comment goes before you send it.

An entry without a due date shows up in the inbox but does not become a calendar event.`,
        },
        {
          sv: ["kommentar", "tråd", "förfallodatum"],
          en: ["comment", "thread", "due date"],
        },
      ),
    ]),
  }),
  Object.freeze({
    id: "grupper",
    rubrik: Object.freeze({ sv: "Grupper och medlemmar", en: "Groups and members" }),
    avsnitt: Object.freeze([
      a(
        "grupper-byta",
        { sv: "Byta grupp", en: "Switch group" },
        {
          sv: `Gruppmärket högst upp (eller i menyn) byter aktiv grupp. Allt du ser: verktyg, inkorg, kalender och meddelanden, gäller den gruppen.

En grupp du lämnat eller inte är med i syns inte i listan.`,
          en: `The group mark at the top (or in the menu) switches the active group. Everything you see: tools, inbox, calendar and messages, belongs to that group.

A group you have left or are not part of does not show in the list.`,
        },
        {
          sv: ["gruppväxlare", "aktiv", "medlemskap"],
          en: ["group switcher", "active", "membership"],
        },
      ),
      a(
        "inbjudan",
        { sv: "Bjuda in och gå med", en: "Invite and join" },
        {
          sv: `Ägare och admin skickar inbjudningar. Den inbjudna öppnar länken, loggar in och blir medlem.

Har du tidigare varit med och sedan avslutat medlemskapet kan en ny inbjudan ta in dig igen.`,
          en: `Owners and admins send invitations. The invited person opens the link, signs in and becomes a member.

If you were a member before and then ended your membership, a new invitation can bring you back in.`,
        },
        {
          sv: ["invite", "länk", "ägare", "admin"],
          en: ["invitation", "link", "owner", "admin"],
        },
      ),
      a(
        "roller",
        { sv: "Roller i gruppen", en: "Roles in the group" },
        {
          sv: `**Ägare** styr gruppen: ägaren gör allt en admin gör, och dessutom arkiverar gruppen, godkänner externa datakällor och bjuder in någon som ägare. **Admin** är en delegerad förvaltare som ändrar gruppens utseende och uppgifter, slår av och på gruppens verktyg, byter deras ordning, väljer vad som visas i huvudmenyn och ser inbjudningarna. **Medlem** använder det som finns.

Vem som får läsa och skriva appens egen data bestämmer appen. Ramverket skyddar medlemskap, konfiguration och sin egen data.`,
          en: `**Owner** runs the group: the owner does everything an admin does, and also archives the group, approves external data sources and invites someone as owner. **Admin** is a delegated steward who changes the group's appearance and details, turns the group's tools on and off, changes their order, chooses what is shown in the main menu and sees the invitations. **Member** uses what is there.

Who may read and write the app's own data is up to the app. The framework protects memberships, configuration and its own data.`,
        },
        {
          sv: ["behörighet", "ägare", "admin", "medlem"],
          en: ["permission", "owner", "admin", "member"],
        },
      ),
    ]),
  }),
  Object.freeze({
    id: "installningar",
    rubrik: Object.freeze({ sv: "Inställningar och konto", en: "Settings and account" }),
    avsnitt: Object.freeze([
      a(
        "installningar-vy",
        { sv: "Var hittar jag inställningarna?", en: "Where do I find the settings?" },
        {
          sv: `**Inställningar** i menyn täcker språk, tema, notiser och gruppens gemensamma val.

Varje installerat verktyg har dessutom egna inställningar bakom kugghjulet i verktygets huvud. Där sätter du om verktyget syns i huvudet, kopplingar och verktygets egna fält.`,
          en: `**Settings** in the menu covers language, theme, notifications and the group's shared choices.

Each installed tool also has its own settings behind the gear in the tool's header. There you choose whether the tool shows in the header, its connections and the tool's own fields.`,
        },
        {
          sv: ["kugghjul", "tema", "språk", "notiser"],
          en: ["gear", "theme", "language", "notifications"],
        },
      ),
      a(
        "mitt-konto",
        { sv: "Mitt konto", en: "My account" },
        {
          sv: `Under profilen ligger namn, bild och hur du syns i gruppen. Utloggning finns i samma meny.

Kontot är ditt. Byter du grupp tar du med dig dig själv, inte gruppens data.`,
          en: `Your profile holds your name, picture and how you appear in the group. Signing out is in the same menu.

The account is yours. When you switch groups you bring yourself along, not the group's data.`,
        },
        {
          sv: ["profil", "utloggning", "konto"],
          en: ["profile", "sign out", "account"],
        },
      ),
      a(
        "ai-nycklar",
        { sv: "AI-nycklar", en: "AI keys" },
        {
          sv: `Egna nycklar till språkmodeller ligger på **dig**, i identitetens valv. De syns aldrig i klartext i en appvy.

En **agent** ägs av en person i Identity och bjuds in till grupper. En **API-nyckel** ger bara ett program åtkomst.`,
          en: `Your own keys for language models belong to **you**, in the identity vault. They are never shown in plain text in an app view.

An **agent** is owned by a person in Identity and is invited to groups. An **API key** only gives a program access.`,
        },
        {
          sv: ["byok", "valv", "openai", "grok", "nyckel", "agent"],
          en: ["byok", "vault", "openai", "grok", "key", "agent"],
        },
      ),
    ]),
  }),
]);

/**
 * Grundfunktionernas sektion, som hjälpsidan ritar först. Källan, på båda språken: hjälpsidan lägger ut den med `hjalpPaSprak`.
 *
 * @type {{ id: string, rubrik: HjalpText, omraden: ReadonlyArray<HjalpOmradeKalla> }}
 */
export const GENERELL_HJALP = Object.freeze({
  id: GRUND_ID,
  rubrik: Object.freeze({ sv: "Grundfunktioner", en: "Basics" }),
  omraden: GENERELL_OMRADEN,
});
