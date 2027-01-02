/**
 * Sidan `check-skalyta` mäter i en riktig webbläsare. Den är INTE en app och
 * exporteras inte: den finns för att skalet, menyn och inställningsvyn ska
 * ritas med RIKTIG CSS, som jsdom aldrig gör.
 *
 * Scenariot väljs med `window.__skal` (satt av vakten före sidan laddas).
 * Allt hämtas ur ramverkets `dist` som `Ops`, med `Ops.X` och inte `import { X }`:
 * en komponent som inte finns i den byggda versionen (t.ex. `OpsHub` i 0.29)
 * blir då `undefined` och scenariot hoppar över sin del, i stället för att hela
 * bygget dör. Så kan SAMMA vakt köras mot en äldre `dist` och visa sig röd.
 */
import { createRoot } from "react-dom/client";
import { useEffect, useState } from "react";
import * as Ops from "OPS_DIST";
import { getWorkerUrl, setWorkerUrl } from "maplibre-gl";
import { Bell, Calendar, CalendarDays, CheckSquare, FileText, Inbox, LayoutGrid, Search, Settings, Sparkles, Wallet } from "lucide-react";

// ⛔ KARTANS WORKER I EN IIFE (0.228.0, #765). Kartvyn sätter workerns adress med `new URL(..., import.meta.url)`, och `import.meta` är tomt i den här bunten, så vyn hade fallit
// vid laddning och bara felraden ritats. En tom worker räcker: vakten mäter rutans storlek, inte brickorna (sidan har inget nät). Kartvyn sätter ingen adress när en redan finns.
if (!getWorkerUrl()) setWorkerUrl(URL.createObjectURL(new Blob([""], { type: "text/javascript" })));

const { OpsModulTyper } = Ops;
// 0.131.0: gästernas två vyer. Saknas de i dist (äldre bygge) ritas en markör, och provet blir rött på rätt sak i stället för att sidan kastar.
const OpsGastLista = Ops.OpsGastLista ?? (() => <span data-saknas="OpsGastLista">OpsGastLista saknas</span>);
const OpsGastSida = Ops.OpsGastSida ?? (() => <span data-saknas="OpsGastSida">OpsGastSida saknas</span>);
// 0.132.0: det bantade gränssnittet för en gruppgäst (avsnitt 56). Saknas det i dist ritas en markör.
const OpsMedlemmar = Ops.OpsMedlemmar ?? (() => <span data-saknas="OpsMedlemmar">OpsMedlemmar saknas</span>);
// 0.132.0 (skiva 3): ärenden till en gäst. Saknas de i dist ritas en markör.
const OpsGastMottagare = Ops.OpsGastMottagare ?? (() => <span data-saknas="OpsGastMottagare">OpsGastMottagare saknas</span>);
const OpsMottagareSkal = Ops.OpsMottagare ?? (() => <span data-saknas="OpsMottagare">OpsMottagare saknas</span>);
const OpsGastGrupp = Ops.OpsGastGrupp ?? (() => <span data-saknas="OpsGastGrupp">OpsGastGrupp saknas</span>);
const { OpsEventList, OpsAttributes, OpsFact, OpsAppShell, OpsButton, OpsDatePicker, OpsField, OpsHub, OpsHubModul, OpsIconLink, OpsIdentity, OpsInloggning, OpsKatalogInstallning, OpsInput, OpsModal, OpsRadioGroup, OpsSelect, OpsThemeToggle, OpsCard, OpsPill, OpsPanelRow, OpsSegmented, OpsCheckbox, OpsSwitch, OpsTag, OpsChip, OpsFilterPanel, OpsFilterChip, OpsActivityListActions, OpsGruppvaljare } = Ops;
// `OpsTimePicker` finns inte i 0.30.1. Saknas den ritas en markör, och provet blir rött på rätt sak i stället för att sidan kastar.
const OpsTimePicker = Ops.OpsTimePicker ?? (() => <span data-saknas="OpsTimePicker">OpsTimePicker saknas</span>);

const IKON = 20;
const nav = [
  { href: "/", label: "Händelser", icon: <Calendar size={IKON} /> },
  { href: "/oversikt", label: "Översikt", icon: <LayoutGrid size={IKON} /> },
  { href: "/ekonomi", label: "Ekonomi", icon: <Wallet size={IKON} />, children: [{ href: "/inkomster", label: "Inkomster" }] },
];
const moduler = [
  { href: "/oversikt", label: "Översikt", icon: <LayoutGrid size={IKON} /> },
  { href: "/ekonomi", label: "Ekonomi", icon: <Wallet size={IKON} />, children: [{ href: "/inkomster", label: "Inkomster" }, { href: "/kostnader", label: "Kostnader" }] },
];

// 0.31.0: en undervy med en LÅNG rad, som en riktig aktivitetslista. Före 0.31.0 växte menyn med den till nästan hela bredden.
const aktivitetsvy = (
  <div>
    <p>Aktivitetslistan</p>
    <p>{"Claes Philip Staiger lade till en ny händelse i gruppen Claes Philip Staiger Konsulting och Förvaltning AB och bjöd in alla medlemmar att svara före fredag klockan tolv. ".repeat(3)}</p>
  </div>
);
const meny = {
  sektioner: [
    [
      { key: "aktivitet", etikett: "Aktivitet", ikon: <Settings size={16} />, undervy: aktivitetsvy },
      { key: "notiser", etikett: "Notiser", ikon: <Inbox size={16} />, onClick: () => {} },
    ],
    [{ key: "installningar", etikett: "Inställningar", ikon: <Settings size={16} />, onClick: () => {} }],
  ],
  app: [{ href: "/appsida", label: "Appens egen sida", icon: <Settings size={16} /> }, { href: "/primitiver", label: "Primitiver" }],
  onLoggaUt: () => {},
  appVersion: "app v1",
};

/** Kategorier med svenska sammansatta namn: långa ord utan blanksteg är normalfallet, inte ett hörnfall. */
const kategorier = [
  { id: "a", namn: { sv: "Leverantörsfakturaattesteringsunderlagsgranskning" }, farg: 1, ikon: "wallet", fas: "aktiv", ordning: 0, texter: {} },
  { id: "b", namn: { sv: "Kostnadsersättningsgranskningsärenden" }, farg: 2, ikon: "inbox", fas: "klar", ordning: 1, texter: {} },
  { id: "c", namn: { sv: "Övrigt" }, farg: 3, ikon: "wallet", fas: "aktiv", ordning: 2, texter: {} },
];

/*
 * 0.33.0 (#162): två grupper med OLIKA händelsetyper, och en inställningsvy som byter katalog när gruppen byts.
 * Knapparna står för appens gruppväxlare. `window.__sparat` samlar vad vyn skickade till onSpara.
 */
const GRUPPKATALOGER = {
  "cps-ab": [
    { id: "mote", namn: { sv: "Styrelsemöte" }, farg: 1, ikon: "wallet", fas: "aktiv", ordning: 0, texter: {}, groupId: "cps-ab" },
    { id: "deklaration", namn: { sv: "Deklaration" }, farg: 2, ikon: "inbox", fas: "aktiv", ordning: 1, texter: {}, groupId: "cps-ab" },
  ],
  "miranda-ab": [
    { id: "turne", namn: { sv: "Turné" }, farg: 3, ikon: "wallet", fas: "aktiv", ordning: 0, texter: {}, groupId: "miranda-ab" },
    { id: "repetition", namn: { sv: "Repetition" }, farg: 1, ikon: "inbox", fas: "aktiv", ordning: 1, texter: {}, groupId: "miranda-ab" },
  ],
};
/** @type {any[]} */
window.__sparat = [];
function InstallningTvaGrupper() {
  const [aktiv, setAktiv] = useState("cps-ab");
  return (
    <div className="px-4 py-4 flex flex-col gap-3">
      <div className="flex gap-2" data-gruppbyte="">
        {Object.keys(GRUPPKATALOGER).map((g) => (
          <OpsButton key={g} variant={g === aktiv ? "primary" : "ghost"} onClick={() => setAktiv(g)}>
            {g}
          </OpsButton>
        ))}
      </div>
      <OpsKatalogInstallning
        kategorier={GRUPPKATALOGER[/** @type {"cps-ab"} */ (aktiv)]}
        ikoner={["wallet", "inbox"]}
        kanAndra
        onSpara={(k) => window.__sparat.push(k)}
        onArkivera={() => {}}
        rubrik="Händelsetyper"
        groupId={aktiv}
      />
    </div>
  );
}

/*
 * 0.130.0 (lifehub.app, CP 2026-10-20): formuläret "Lägg till kategori" med inkorgens åtta texter, och i andra kataloger.
 * `sort`: inkorgens sorter, utan färger och faser, åtta texter (de åtta nycklarna ur lifehub.app `TEXTNYCKLAR_SORTER`).
 * `status`: en statuskatalog (färg och fas, inga texter), alltså händelsetyper, prioriteter och aktivitetstyper.
 * `window.__sparat` samlar vad vyn skickade till onSpara. `window.__sparaHall = true` gör att onSpara ger ett löfte som
 * väntar tills `window.__sparaSlapp()` körs, och `window.__sparaAvslag = true` att det avslås, så att Spara-väntan går att mäta.
 */
const SORTTEXTER = [
  ["kort", "Kort namn"],
  ["titleLabel", "Rubrikens etikett"],
  ["titleHint", "Rubrikens hjälp"],
  ["titleExample", "Rubrikens exempel"],
  ["textHint", "Textens hjälp"],
  ["textExempel", "Textens exempel"],
  ["hint", "Hjälp"],
  ["gora", "Att göra"],
];
const FORMULAR_IKONER = ["inbox", "wallet", "star", "bell", "calendar", "home", "tag", "heart", "cart", "book", "camera", "car", "clock", "gift", "key", "mail", "map", "phone", "pin", "sun"];
const formularIkon = (/** @type {string} */ n) => (
  <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
    <circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" strokeWidth="1.5" />
    <text x="10" y="14" fontSize="10" textAnchor="middle" fill="currentColor">{n.charAt(0)}</text>
  </svg>
);
const SORTKATEGORIER = [
  {
    id: "arende", namn: { sv: "Ärende", en: "Case" }, ikon: "inbox", ordning: 0, groupId: "cps-ab",
    texter: Object.fromEntries(SORTTEXTER.map(([n]) => [n, { sv: `Text ${n}`, en: `Text ${n} en` }])),
  },
  { id: "ide", namn: { sv: "Idé" }, ikon: "star", ordning: 1, groupId: "cps-ab", texter: { kort: { sv: "Idé" }, hint: { sv: "Beskriv idén" } } },
];
const STATUSKATEGORIER = [
  { id: "planerad", namn: { sv: "Planerad" }, farg: 1, ikon: "calendar", fas: "ny", ordning: 0, texter: {}, groupId: "cps-ab" },
  { id: "pagar", namn: { sv: "Pågår" }, farg: 2, ikon: "clock", fas: "aktiv", ordning: 1, texter: {}, groupId: "cps-ab" },
];
/** @type {any} */ (window).__sparaSlapp = () => {};
function KategoriFormularScen({ typ }) {
  const sort = typ === "sort";
  return (
    <Skal>
      <div className="px-4 py-4">
        <OpsKatalogInstallning
          kategorier={sort ? SORTKATEGORIER : STATUSKATEGORIER}
          ikoner={FORMULAR_IKONER}
          ikonRitare={formularIkon}
          kanAndra
          faser={!sort}
          farger={!sort}
          textnycklar={sort ? SORTTEXTER.map(([nyckel, etikett]) => ({ nyckel, etikett: { sv: etikett } })) : []}
          onSpara={(k) => {
            const w = /** @type {any} */ (window);
            w.__sparat.push(k);
            if (!w.__sparaHall) return undefined;
            return new Promise((klar, avslag) => {
              w.__sparaSlapp = () => (w.__sparaAvslag ? avslag(new Error("Databasen svarade inte")) : klar(undefined));
            });
          }}
          onArkivera={() => {}}
          rubrik={sort ? "Inkorgstyper" : "Händelsetyper"}
          groupId="cps-ab"
        />
      </div>
    </Skal>
  );
}


/*
 * 0.131.0 (lifehub.app#389): gästernas två vyer i en riktig webbläsare.
 * `gastlista`: medlemmens lista med fyra gäster (ett långt namn och en lång adress måste få brytas) och 4 av 5 platser; `gastlista-full` har 5 av 5.
 * `gastsida-*`: gästens egen sida, ritad utan appens skal. `window.__gastanrop` samlar vad sidan anropade, och `window.__gastsvar` styr vad
 * servern "svarar". Sakens kort är en riktig omröstning i miniatyr (tre knappar per förslag), ritad av `renderSak` som appen gör det.
 */
const GAST_ID = "a".repeat(64);
const GAST_NYCKEL = "K".repeat(43);
const GAST_SESSION = "S".repeat(43);
const GAST_NU = 1_800_000_000_000;
const GASTER = [
  { id: "g1", epost: "anna@foretag.se", namn: "", aterkallad: null, forstInloggad: null, lankGiltigTill: GAST_NU + 1000 },
  { id: "g2", epost: "bo.bengtssonkarlssonandersson@domanutanbindestreckforettforetagmedlangtnamnochmer.example.se", namn: "Bo Bengtsson-Karlsson-Andersson-Lindqvist", aterkallad: null, forstInloggad: GAST_NU - 5, lankGiltigTill: GAST_NU + 1000 },
  { id: "g3", epost: "cia@foretag.se", namn: "Cia", aterkallad: GAST_NU - 9, forstInloggad: GAST_NU - 20, lankGiltigTill: GAST_NU + 1000 },
  { id: "g4", epost: "dan@foretag.se", namn: "Dan", aterkallad: null, forstInloggad: GAST_NU - 5, status: "har-rostat", lankGiltigTill: GAST_NU + 1000 },
];
/** @type {any} */ (window).__gastanrop = [];
function GastListaScen({ full }) {
  return (
    <Skal>
      <div className="px-4 py-4">
        <OpsGastLista
          gaster={GASTER}
          platser={{ anvanda: full ? 5 : 4, totalt: 5 }}
          nu={GAST_NU}
          onBjud={(v) => { /** @type {any} */ (window).__gastanrop.push(["bjud", v]); }}
          onSkickaOm={(v) => { /** @type {any} */ (window).__gastanrop.push(["skickaOm", v]); }}
          onAterkalla={(v) => { /** @type {any} */ (window).__gastanrop.push(["aterkalla", v]); }}
        />
      </div>
    </Skal>
  );
}

/*
 * 0.132.0 (lifehub.app#389, skiva 2): hela gruppen. `gastgrupp-lista` är medlemmens lista över personer med bekräftelsen "Bjud in gäst till hela gruppen" (öppnas av vakten);
 * `gastgrupp-sida` är gästens bantade gränssnitt, ritat av `OpsGastSida` med `OpsGastGrupp` och ett api som svarar som tjänsten gör (`window.__gastgruppanrop` samlar anropen).
 * Chatten har en lång rad, en bilaga, ett citat och en annan gästs meddelande (märkt Gäst); kalendern en vanlig händelse och en med Datum ej satt; biblioteket en PDF, ett ljud och en anteckning. Ärenden finns inte för en gäst.
 */
const GASTPERSONER = [
  { gastId: "g_" + "1".repeat(40), epost: "anna@foretag.se", namn: "", status: "inloggad", inbjudningar: [
    { id: "i1", omfang: { slag: "grupp" }, titel: null, status: "inloggad" },
    { id: "i2", omfang: { slag: "sak", funktion: "rosta", handelseId: "h1" }, titel: "Repetition på Östergatan med ett riktigt långt namn som måste få brytas", status: "vantar" },
  ] },
  { gastId: "g_" + "2".repeat(40), epost: "bo.bengtssonkarlssonandersson@domanutanbindestreckforettforetagmedlangtnamnochmer.example.se", namn: "Bo Bengtsson-Karlsson-Andersson-Lindqvist", status: "aterkallad", inbjudningar: [
    { id: "i3", omfang: { slag: "grupp" }, titel: null, status: "aterkallad" },
  ] },
  { gastId: "g_" + "3".repeat(40), epost: "cia@foretag.se", namn: "Cia", status: "vantar", inbjudningar: [
    { id: "i4", omfang: { slag: "grupp" }, titel: null, status: "vantar" },
  ] },
];
/** @type {any} */ (window).__gastgruppanrop = [];
function GastGruppListaScen() {
  return (
    <Skal>
      <div className="px-4 py-4">
        <OpsGastLista
          personer={GASTPERSONER}
          platser={{ anvanda: 3, totalt: 5 }}
          nu={GAST_NU}
          onBjudGrupp={(v) => { /** @type {any} */ (window).__gastgruppanrop.push(["bjudGrupp", v]); }}
          onSkickaOm={(v) => { /** @type {any} */ (window).__gastgruppanrop.push(["skickaOm", v]); }}
          onAterkalla={(v) => { /** @type {any} */ (window).__gastgruppanrop.push(["aterkalla", v]); }}
          onAterkallaAlla={(v) => { /** @type {any} */ (window).__gastgruppanrop.push(["aterkallaAlla", v]); }}
          onRadera={(v) => { /** @type {any} */ (window).__gastgruppanrop.push(["radera", v]); }}
        />
      </div>
    </Skal>
  );
}

/*
 * 0.197.0 (lifehub.app#661): Bjud in med Telefon. Listan har en gäst med telefonnummer (Ny länk på raden) och en med adress, och formuläret valet E-post eller Telefon (`medTelefon`).
 * `onBjudGrupp` svarar som tjänsten (`{ id, slag }`), och `onKopieraLank` med en telefonlänk (`&s=tel`). Anropen samlas i `window.__gastgruppanrop`.
 */
const GASTTELEFONLANK = `https://my.life-hub.app/guest#i=${"a".repeat(64)}&k=${"N".repeat(43)}&s=tel`;
function GastTelefonScen() {
  const w = /** @type {any} */ (window);
  return (
    <Skal>
      <div className="px-4 py-4">
        <OpsGastLista
          personer={[
            { gastId: "g_" + "4".repeat(40), epost: null, telefon: "+46701234567", namn: "Tove Telefonsson", status: "vantar", inbjudningar: [{ id: "i5", omfang: { slag: "grupp" }, titel: null, status: "vantar" }] },
            GASTPERSONER[0],
          ]}
          platser={{ anvanda: 2, totalt: 5 }}
          nu={GAST_NU}
          medTelefon
          gruppnamn="Källan"
          onBjudGrupp={async (v) => { w.__gastgruppanrop.push(["bjudGrupp", v]); return { id: "a".repeat(64), slag: "telefon" }; }}
          onKopieraLank={async (v) => { w.__gastgruppanrop.push(["kopieraLank", v]); return { url: GASTTELEFONLANK, lankGiltigTill: GAST_NU + 30 * 86400000 }; }}
          onSkickaOm={async (v) => { w.__gastgruppanrop.push(["skickaOm", v]); return { id: v.id, slag: "telefon" }; }}
          onAterkalla={(v) => { w.__gastgruppanrop.push(["aterkalla", v]); }}
          onRadera={(v) => { w.__gastgruppanrop.push(["radera", v]); }}
        />
      </div>
    </Skal>
  );
}

/** 0.132.0: gruppens medlemsvy med gäster. "Gäst (utan konto)" är ett val i Roll under Bjud in; väntande gäster står bland de väntande inbjudningarna. */
function GastMedlemmarScen() {
  return (
    <Skal>
      <div className="px-4 py-4">
        <OpsMedlemmar
          medlemmar={[
            { medlemskap: { id: "mig_g", userId: "mig", groupId: "g", roll: "agare", typ: "person", status: "aktiv", namn: "Agda Ägare" } },
            { medlemskap: { id: "maja_g", userId: "maja", groupId: "g", roll: "medlem", typ: "person", status: "aktiv", namn: "Maja Medlem" } },
          ]}
          inbjudningar={[{ id: "m1", epost: "vantande@foretag.se", roll: "medlem" }]}
          migUid="mig"
          kanAndra
          onBjudIn={() => {}}
          gaster={{
            personer: GASTPERSONER,
            platser: { anvanda: 3, totalt: 5 },
            nu: GAST_NU,
            onBjud: (v) => { /** @type {any} */ (window).__gastgruppanrop.push(["bjudGrupp", v]); },
            onSkickaOm: (v) => { /** @type {any} */ (window).__gastgruppanrop.push(["skickaOm", v]); },
            onAterkalla: (v) => { /** @type {any} */ (window).__gastgruppanrop.push(["aterkalla", v]); },
          }}
        />
      </div>
    </Skal>
  );
}
// (0.198.0) Med ärenden, som skissen för förslag B: rutan Ärenden står med "Inget till dig" när inget är delegerat till gästen, och fliken finns då inte.
const GASTGRUPP = { namn: "Källan", beskrivning: "Vi övar på tisdagar.", funktioner: ["chatt", "kalender", "bibliotek", "arenden"] };
/** (0.198.0) Gästens senaste besök: chatten i går, biblioteket för tio dagar sedan (scenens idag är 2026-10-20). */
const GAST_BESOK = { chatt: new Date(2026, 9, 19, 8, 0).getTime(), bibliotek: new Date(2026, 9, 10, 8, 0).getTime(), kalender: new Date(2026, 9, 19, 8, 0).getTime() };
const GASTGRUPP_SVAR = {
  // (0.198.0, cllp/ops-framework#536) Som tjänsten svarar: tre nya i chatten, två nya filer, och nästa händelse utan gästens svar.
  oversikt: () => ({ ok: true,
    chatt: { nya: 3, fler: false, senaste: [{ id: "m4", namn: "Bo Gäst", text: "Hej, jag är gäst här", tid: Date.UTC(2026, 9, 19, 9, 15), egen: false }] },
    kalender: { nasta: { id: "h-mote", titel: "Möte", plats: "Salen", datum: "2026-10-27", slutDatum: null, tid: "18:00", slutTid: "20:00", heldag: false, kravSvar: true, mitt: null } },
    bibliotek: { nya: 2, senaste: [{ id: "p-pdf", rubrik: "Låtlista", typ: "fil", tid: Date.UTC(2026, 9, 15, 12) }, { id: "p-ljud", rubrik: "Demo", typ: "fil", tid: Date.UTC(2026, 9, 12, 12) }, { id: "p-not", rubrik: "Kom ihåg tejp", typ: "anteckning", tid: Date.UTC(2026, 9, 8, 12) }] },
  }),
  arenden: () => ({ ok: true, avkortad: false, poster: [] }),
  chatt: () => ({ ok: true, fler: true, meddelanden: [
    { id: "m1", av: { namn: "Agda Ägare" }, text: "Välkommen till gruppen. Här samlar vi allt inför höstens spelningar, och det här är en lång rad som måste få brytas utan att sidan flödar över i sidled.", tid: Date.UTC(2026, 9, 19, 9, 0) },
    { id: "m2", av: { namn: "Maja Medlem" }, text: "Tack Agda", tid: Date.UTC(2026, 9, 19, 9, 5), svarPa: { id: "m1", namn: "Agda Ägare", text: "Välkommen till gruppen" } },
    { id: "m3", av: { namn: "Tidigare medlem" }, text: "Se bilden", tid: Date.UTC(2026, 9, 19, 9, 10), bilaga: { namn: "scen.png", typ: "image/png" } },
    { id: "m4", av: { namn: "Bo Gäst" }, text: "Hej, jag är gäst här", tid: Date.UTC(2026, 9, 19, 9, 15), gast: true, egen: false },
  ] }),
  kalender: () => ({ ok: true, avkortad: false, ejVisade: 0, kalendrar: [], handelser: [
    { id: "h-mote", titel: "Möte", beskrivning: "Vi ses i salen", plats: "Salen", datum: "2026-10-27", slutDatum: null, tid: "18:00", slutTid: "20:00", heldag: false, kalenderId: null, kravSvar: true, ejSatt: false },
    { id: "h-ejsatt", titel: "Fika", beskrivning: null, plats: null, datum: null, slutDatum: null, tid: null, slutTid: null, heldag: false, kalenderId: null, kravSvar: true, ejSatt: true },
  ] }),
  handelse: ({ handelseId }) => ({ ok: true, handelse: { id: handelseId, titel: handelseId === "h-mote" ? "Möte" : "Fika", beskrivning: "Vi ses i salen", plats: "Salen", datum: handelseId === "h-mote" ? "2026-10-27" : null, slutDatum: null, tid: "18:00", slutTid: "20:00", heldag: false, kalenderId: null, kravSvar: true, ejSatt: handelseId !== "h-mote" }, svar: { kommer: 3, kanske: 0, kommerInte: 1, ejSvarat: 2, text: "3 kommer, 0 kanske, 1 kommer inte, 2 har inte svarat", mitt: null } }),
  svara: () => ({ ok: true }),
  rosta: () => ({ ok: true }),
  skrivChatt: (arg) => ({ ok: true, meddelande: { id: "ny-" + String(arg.text).length, av: { namn: "Anna Gäst" }, text: arg.text, tid: Date.UTC(2026, 9, 19, 10, 0), gast: true, egen: true } }),
  bibliotek: () => ({ ok: true, avkortad: false, poster: [
    { id: "p-pdf", typ: "fil", rubrik: "Låtlista", fil: { sokvag: "p-pdf", namn: "lat.pdf", mime: "application/pdf", byte: 1200, klar: true }, skapad: Date.UTC(2026, 9, 15, 12), andrad: Date.UTC(2026, 9, 15, 12), skapadAvNamn: "Maja" },
    { id: "p-ljud", typ: "fil", rubrik: "Demo", fil: { sokvag: "p-ljud", namn: "demo.mp3", mime: "audio/mpeg", byte: 3000, klar: true }, durationMs: 61000, skapad: Date.UTC(2026, 9, 12, 12), andrad: Date.UTC(2026, 9, 12, 12), skapadAvNamn: "Agda" },
    { id: "p-not", typ: "anteckning", rubrik: "Kom ihåg tejp", text: "Tejp och skruvar", skapad: Date.UTC(2026, 9, 8, 12), andrad: Date.UTC(2026, 9, 8, 12), skapadAvNamn: "Agda" },
  ] }),
  fil: ({ postId }) => ({ ok: true, url: "data:application/pdf;base64,JVBERi0xLjQK", namn: "lat.pdf", mime: "application/pdf", postId }),
};
/*
 * Gästens ordmärke (granskningen av PR 524): ett brett, tätt beskuret märke i 4:1 som appens headerbild (1079 x 260), en bild per tema. Inget utanför märket är luft, så det som
 * mäts i avsnitt 56 är märkets egen storlek.
 */
const gastOrdmarke = (/** @type {string} */ farg) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="100" viewBox="0 0 400 100"><rect width="400" height="100" rx="12" fill="${farg}"/><rect x="24" y="30" width="352" height="40" fill="#ffffff"/></svg>`)}`;
const GAST_MARKE = { ljus: gastOrdmarke("#2a6f5b"), mork: gastOrdmarke("#7fd1b9"), namn: "LifeHub" };
/*
 * 0.204.0 (CP 2026-11-08: "Alla delningar ... VI måste ha enhetlighet"): samma märke och samma `omAppen` på gästens sida och de två delade sidorna, så att avsnittet `publikMarken` kan jämföra
 * huvudena. Gästens sida utan länk och utan minne är sidan som ber om en ny länk; huvudet är detsamma som i gruppen. Saknas en sida i dist ritas en markör.
 */
const PUBLIK_OM_APPEN = { href: "https://life-hub.app", namn: "LifeHub" };
const OpsDeladSidaK = Ops.OpsDeladSida ?? (() => <span data-saknas="OpsDeladSida">OpsDeladSida saknas</span>);
const OpsDeladHandelseK = Ops.OpsDeladHandelse ?? (() => <span data-saknas="OpsDeladHandelse">OpsDeladHandelse saknas</span>);
function PublikMarkeScen({ sida }) {
  if (sida === "delad") return <OpsDeladSidaK marke={GAST_MARKE} omAppen={PUBLIK_OM_APPEN} sprak="sv"><p>Låtlista</p></OpsDeladSidaK>;
  if (sida === "dh") return <OpsDeladHandelseK delning={{ titel: "Repetition", datum: "2026-12-02", tid: "18:00", slutTid: "20:00", filer: [] }} marke={GAST_MARKE} omAppen={PUBLIK_OM_APPEN} sprak="sv" />;
  return <OpsGastSida lank={null} onLos={() => {}} onHamta={() => {}} onNyLank={() => {}} marke={GAST_MARKE} omAppen={PUBLIK_OM_APPEN} sprak="sv" lagring={null} />;
}
function GastGruppSidaScen() {
  const w = /** @type {any} */ (window);
  const lagring = (() => {
    const d = { [`ops-gast:${GAST_ID}`]: GAST_SESSION, ...Object.fromEntries(Object.entries(GAST_BESOK).map(([o, t]) => [`ops-gast:besok:${GAST_ID}:${o}`, String(t)])) };
    return { getItem: (k) => d[k] ?? null, setItem: (k, v) => { d[k] = v; }, removeItem: (k) => { delete d[k]; } };
  })();
  const anrop = async (arg) => {
    w.__gastgruppanrop.push([arg.atgard, Object.fromEntries(Object.entries(arg).filter(([k]) => k !== "sessionsnyckel" && k !== "atgard"))]);
    return GASTGRUPP_SVAR[arg.atgard](arg);
  };
  return (
    <OpsGastSida
      lank={{ id: GAST_ID, nyckel: GAST_NYCKEL }}
      lagring={lagring}
      intervallMs={0}
      marke={GAST_MARKE}
      omAppen={{ href: "https://life-hub.app", namn: "LifeHub" }}
      onLos={async () => ({ ok: true, sessionsnyckel: GAST_SESSION })}
      onHamta={async () => ({ ok: true, namn: "", funktion: "grupp", grupp: GASTGRUPP })}
      onNyLank={async () => ({ ok: true })}
      onNamn={async () => {}}
      onRaderaMig={async (v) => { w.__gastgruppanrop.push(["raderaMig", v]); return { ok: true }; }}
      renderGrupp={({ sessionsnyckel }) => <OpsGastGrupp grupp={GASTGRUPP} api={Ops.gastGruppApi(anrop, sessionsnyckel)} intervallMs={0} idag={new Date(2026, 9, 20)} />}
    />
  );
}
/*
 * 0.132.0 (skiva 3): ärenden till en gäst. `gastgrupp-arenden` är gästens sida med fliken Ärenden (två öppna ärenden och ett klart, med kommentarer från en medlem, en annan gäst och gästen själv),
 * ritad av `OpsGastSida` med `OpsGastGrupp` och ett api med minne: en kommentar läggs till och Markera klar flyttar ärendet. `gastgrupp-mottagare` är medlemmens sida: väljaren för ansvarig
 * med gäster och märket på tre ärenden (gäst med levande inbjudan, gäst vars inbjudan är återkallad, och okänt).
 */
const GASTARENDEN_GRUPP = { namn: "Källan", funktioner: ["chatt", "kalender", "bibliotek", "arenden"] };
const ANNA_ID = "g_" + "1".repeat(40);
const BO_ID = "g_" + "2".repeat(40);
function GastArendenSidaScen() {
  const w = /** @type {any} */ (window);
  /** @type {any[]} */
  const poster = [
    { id: "a-1", rubrik: "Bygg scenen inför lördagens spelning på Östergatan, med ett riktigt långt namn som måste få brytas", text: "Skruvar saknas.\nKöp tejp och två kablar.", status: "ny", forfallodag: "2026-11-20", kommentarer: [
      { id: "c1", text: "Jag tar den, hör av dig om något saknas.", tid: Date.UTC(2026, 9, 19, 9, 0), av: { namn: "Agda Ägare" }, gast: false, egen: false },
      { id: "c2", text: "Fixat i morgon.", tid: Date.UTC(2026, 9, 19, 9, 30), av: { namn: "Anna" }, gast: true, egen: true },
      { id: "c3", text: "Tack Anna, jag har tejpen.", tid: Date.UTC(2026, 9, 19, 9, 40), av: { namn: "Bo Gäst" }, gast: true, egen: false },
    ] },
    { id: "a-2", rubrik: "Städa efter lördagen", text: "Kvasta och sopor.", status: "ny", kommentarer: [] },
    { id: "a-3", rubrik: "Gammalt jobb", text: "Redan gjort.", status: "hanterad", kommentarer: [], fler: true },
  ];
  const lagring = (() => {
    const d = { [`ops-gast:${GAST_ID}`]: GAST_SESSION };
    return { getItem: (k) => d[k] ?? null, setItem: (k, v) => { d[k] = v; }, removeItem: (k) => { delete d[k]; } };
  })();
  const svar = {
    ...GASTGRUPP_SVAR,
    arenden: () => ({ ok: true, avkortad: false, poster: JSON.parse(JSON.stringify(poster)) }),
    kommenteraArende: (arg) => {
      const k = { id: "ny-" + String(arg.text).length, text: arg.text, tid: Date.UTC(2026, 9, 20, 8, 0), av: { namn: "Anna" }, gast: true, egen: true };
      poster.find((p) => p.id === arg.arendeId).kommentarer.push(k);
      return { ok: true, kommentar: k };
    },
    markeraArendeKlart: (arg) => {
      poster.find((p) => p.id === arg.arendeId).status = "hanterad";
      return { ok: true };
    },
  };
  const anrop = async (arg) => {
    w.__gastgruppanrop.push([arg.atgard, Object.fromEntries(Object.entries(arg).filter(([k]) => k !== "sessionsnyckel" && k !== "atgard"))]);
    return svar[arg.atgard](arg);
  };
  return (
    <OpsGastSida
      lank={{ id: GAST_ID, nyckel: GAST_NYCKEL }}
      lagring={lagring}
      intervallMs={0}
      huvud={<span className="text-publik-ingress font-semibold text-publik-ljus-text">LifeHub</span>}
      onLos={async () => ({ ok: true, sessionsnyckel: GAST_SESSION })}
      onHamta={async () => ({ ok: true, namn: "", funktion: "grupp", grupp: GASTARENDEN_GRUPP })}
      onNyLank={async () => ({ ok: true })}
      onNamn={async () => {}}
      onRaderaMig={async () => ({ ok: true })}
      renderGrupp={({ sessionsnyckel }) => <OpsGastGrupp grupp={GASTARENDEN_GRUPP} api={Ops.gastGruppApi(anrop, sessionsnyckel)} intervallMs={0} idag={new Date(2026, 9, 20)} />}
    />
  );
}
function GastMottagareScen() {
  const [v, setV] = useState(/** @type {any} */ (null));
  const medlemmar = [
    { userId: "u1", namn: "Agda Ägare", typ: "person", status: "aktiv" },
    { userId: "u2", namn: "Maja Medlem", typ: "person", status: "aktiv" },
  ];
  const levande = [{ gastId: ANNA_ID, namn: "Anna" }];
  const rader = [
    { id: "r1", rubrik: "Bygg scenen", mottagare: { slag: "gast", gastId: ANNA_ID, namn: "Anna" }, levande },
    { id: "r2", rubrik: "Städa efter lördagen med ett riktigt långt namn som måste få brytas", mottagare: { slag: "gast", gastId: BO_ID, namn: "Bo Bengtsson-Karlsson-Andersson-Lindqvist" }, levande },
    { id: "r3", rubrik: "Boka lokalen", mottagare: { slag: "gast", gastId: ANNA_ID, namn: "Anna" }, levande: undefined },
  ];
  return (
    <Skal>
      <div className="flex flex-col gap-6 px-4 py-4">
        <section data-mottagare-valjare="" className="flex min-w-0 flex-col gap-2">
          <h2 className="m-0 text-sektion uppercase text-ink-muted">Ansvarig</h2>
          <OpsMottagareSkal medlemmar={medlemmar} uid="u1" value={v} onChange={setV} ariaLabel="Ansvarig" gaster={[{ gastId: ANNA_ID, namn: "Anna" }, { gastId: BO_ID, namn: "Bo Bengtsson-Karlsson-Andersson-Lindqvist" }]} />
          <p data-mottagare-vald="" className="m-0 text-meta text-ink-muted">{v ? JSON.stringify(v) : "Inget valt"}</p>
        </section>
        <section data-mottagare-rader="" className="flex min-w-0 flex-col gap-2">
          <h2 className="m-0 text-sektion uppercase text-ink-muted">Ärenden</h2>
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {rader.map((r) => (
              <li key={r.id} data-mottagare-rad={r.id} className="flex min-w-0 flex-col gap-1 rounded-base border border-line p-3">
                <span className="text-brod text-ink wrap-anywhere">{r.rubrik}</span>
                <OpsGastMottagare mottagare={r.mottagare} levande={r.levande} />
              </li>
            ))}
          </ul>
        </section>
      </div>
    </Skal>
  );
}
/** Sakens kort: en omröstning i miniatyr, med riktiga knappar. */
function GastSak({ sak, uppdatera }) {
  return (
    <section data-gast-sak="" className="flex flex-col gap-4">
      <h2 className="m-0 font-display-publik text-publik-block text-publik-ljus-text">{sak.titel}</h2>
      <p className="m-0 text-publik-brod text-publik-ljus-dampad">Vilket datum passar?</p>
      {sak.forslag.map((f) => (
        <div key={f.id} className="flex min-w-0 flex-col gap-2 rounded-base border border-publik-ljus-text/15 p-3">
          <p className="m-0 text-publik-brod text-publik-ljus-text">{f.datum}</p>
          <p className="m-0 text-meta text-publik-ljus-dampad">{f.ja} Ja, {f.kanske} Kanske, {f.nej} Nej</p>
          <div className="flex flex-wrap gap-2">
            {["Ja", "Kanske", "Nej"].map((v) => (
              <OpsButton key={v} variant={v === "Ja" ? "primary" : "secondary"} onClick={() => { /** @type {any} */ (window).__gastanrop.push(["rosta", f.id, v]); return uppdatera(); }}>
                {v}
              </OpsButton>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}
function GastSidaScen({ lage }) {
  const w = /** @type {any} */ (window);
  w.__gastsvar ??= {
    los: { ok: true, sessionsnyckel: GAST_SESSION },
    hamta:
      lage === "aterkallad"
        ? { ok: false, orsak: "aterkallad" }
        : { ok: true, namn: "", funktion: "rosta", sak: { titel: "Rep på Östergatan", forslag: [{ id: "f1", datum: "lör 26 dec 2026", ja: 2, kanske: 1, nej: 0 }, { id: "f2", datum: "sön 27 dec 2026", ja: 0, kanske: 2, nej: 1 }] } },
  };
  const lagring = (() => {
    const d = lage === "klar" || lage === "aterkallad" ? { [`ops-gast:${GAST_ID}`]: GAST_SESSION } : {};
    return { getItem: (k) => d[k] ?? null, setItem: (k, v) => { d[k] = v; }, removeItem: (k) => { delete d[k]; } };
  })();
  return (
    <OpsGastSida
      lank={lage === "nylank" ? null : lage === "telefon" ? { id: GAST_ID, nyckel: GAST_NYCKEL, slag: "telefon" } : { id: GAST_ID, nyckel: GAST_NYCKEL }}
      lagring={lagring}
      intervallMs={0}
      huvud={<span className="text-publik-ingress font-semibold text-publik-ljus-text">LifeHub</span>}
      onLos={async (v) => { w.__gastanrop.push(["los", v]); return w.__gastsvar.los; }}
      onHamta={async (v) => { w.__gastanrop.push(["hamta", v]); return w.__gastsvar.hamta; }}
      onNyLank={async (v) => { w.__gastanrop.push(["nyLank", v]); return { ok: true }; }}
      onNamn={async (v) => { w.__gastanrop.push(["namn", v]); }}
      renderSak={(p) => <GastSak {...p} />}
    />
  );
}

/**
 * 0.42.0 (#217): modulernas typbidrag i en riktig webbläsare. Gruppen har två egna inkorgstyper och Ekonomi PÅ, som bidrar med två
 * typer ("Ekonomisk uppdatering" och ett långt namn som måste få brytas). Överst valen som ett skapa-formulär ritar dem
 * (`typerForGrupp` + `typerTillValg` i `OpsRadioGroup`), under dem ägarens lista (`OpsModulTyper`). `onAndra` går genom `medAvvikelse`,
 * så ett tryck på Dölj visar sig i BÅDA vyerna på en gång. Allt hämtas ur dist, inte ur källan.
 */
const EKONOMI_TYPER = {
  inkorg: [
    { id: "uppdatering", namn: { sv: "Ekonomisk uppdatering", en: "Financial update" }, farg: 2, ikon: "wallet" },
    { id: "kvitto", namn: { sv: "Kvitto, utlägg och andra underlag som ska bokföras" }, ikon: "inbox" },
  ],
};
const MODULTYP_BAS = [
  { id: "arende", namn: { sv: "Ärende" }, farg: 1, ikon: "inbox", fas: null, ordning: 0, arkiverad: false, texter: {}, groupId: "cps-ab" },
  { id: "bugg", namn: { sv: "Bugg" }, farg: 3, ikon: "inbox", fas: null, ordning: 1, arkiverad: false, texter: {}, groupId: "cps-ab" },
];
function ModultyperScen() {
  const ekonomi = Ops.defineModule({ id: "ekonomi", namn: { sv: "Ekonomi", en: "Economy" }, nav: [], routes: [], samlingar: [], kallor: {}, skapar: [], hubb: null, typer: EKONOMI_TYPER });
  const [avvikelser, setAvvikelser] = useState(/** @type {any[]} */ ([]));
  const [valt, setValt] = useState("arende");
  const ctx = { bas: MODULTYP_BAS, moduler: [ekonomi], modulerPa: ["ekonomi"], avvikelser };
  const val = Ops.typerTillValg(Ops.typerForGrupp("inkorg", ctx));
  return (
    <div className="px-4 py-4 flex flex-col gap-4">
      <div data-modultyp-val="">
        <OpsRadioGroup options={val} value={valt} onChange={setValt} ariaLabel="Typ" />
      </div>
      <div data-modultyp-lista="">
        <OpsModulTyper yta="inkorg" bidrag={Ops.bidragForGrupp("inkorg", ctx)} kanAndra onAndra={(a) => setAvvikelser(Ops.medAvvikelse(avvikelser, a))} />
      </div>
    </div>
  );
}

// Fasta, så att kalendern inte räknar om sina månader vid varje rendering.
const FULLYTA_IDAG = new Date(2026, 8, 30);
const FULLYTA_POSTER = Array.from({ length: 10 }, (_, i) => ({ id: `k${i}`, date: `2026-09-${String(3 + i * 2).padStart(2, "0")}`, title: `Post ${i + 1}` }));

/**
 * 0.32.1 (CP 2026-09-30, "Kalender och idag går inte ända ner utan huggs av i botten"): en yta som ska nå bottenraden,
 * som bolag-ops Idag (`OpsScrollArea` med en lista) och Kalender (`OpsCalendar`). Ovanför ytan står en rad på 170 px när
 * `window.__banner` är satt, och `window.__tabortBanner()` tar bort den EFTER mount: en banner som försvinner ovanför ytan.
 * @param {{ vy: "idag" | "kalender" }} props
 */
/*
 * Ej utgivet (cllp/lifehub.app#417): spelraden mot mikrofonknappen. Med `window.__spelknapp` ritas skalets RIKTIGA spelare (en spelknapp i
 * ytan, som i en app) och bottenraden får TALK, så att mittknappen är mikrofonen som CP såg täckas. Förut ritade avsnitt 24
 * en egen fast ruta som spelrad, och en ruta som vakten själv ritar kan inte visa att komponenten ligger fel.
 */
let stumUrl = null;
const stumWav = () => (stumUrl ??= skapaStumWav());
function skapaStumWav() {
  const antal = 800;
  const buf = new ArrayBuffer(44 + antal * 2);
  const v = new DataView(buf);
  const text = (/** @type {number} */ o, /** @type {string} */ t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  text(0, "RIFF"); v.setUint32(4, 36 + antal * 2, true); text(8, "WAVE"); text(12, "fmt ");
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 16000, true);
  v.setUint16(32, 2, true); v.setUint16(34, 16, true); text(36, "data"); v.setUint32(40, antal * 2, true);
  return URL.createObjectURL(new Blob([buf], { type: "audio/wav" }));
}
const SPELTALK = {
  onTalk: () => {},
  onInstallningar: () => {},
  inspelare: { starta: async () => {}, stoppa: async () => ({ blob: new Blob(["ljud"], { type: "audio/webm" }), mimeType: "audio/webm", sekunder: 3 }), kasta: () => {}, niva: () => 0.4 },
};

function FullYta({ vy }) {
  const [banner, setBanner] = useState(!!window.__banner);
  window.__tabortBanner = () => setBanner(false);
  const { OpsView, OpsScrollArea, OpsCalendar } = Ops;
  const SpelKnapp = Ops.OpsSpelaKnapp ?? (() => <span data-saknas="OpsSpelaKnapp">OpsSpelaKnapp saknas</span>);
  const handelser = Array.from({ length: 14 }, (_, i) => ({ id: `f${i}`, title: `Händelse nummer ${i + 1}`, daysLeft: i - 3, role: "Du", kind: "Uppgift", when: `Om ${i} dagar`, slag: 2, slagLabel: "Uppgift" }));
  return (
    <Full talk={window.__spelknapp ? SPELTALK : undefined}>
      <OpsView>
        {banner ? <div data-banner="" style={{ height: 170 }} className="bg-raised">Banner</div> : null}
        {window.__spelknapp ? <SpelKnapp spar={{ id: "mik", namn: "Idé om bolaget", src: stumWav(), durationMs: 800 }} /> : null}
        <p data-filter="">Filter</p>
        {vy === "idag" ? (
          <OpsScrollArea>
            <OpsEventList events={handelser} />
          </OpsScrollArea>
        ) : (
          <OpsCalendar ariaLabel="Kalender" entries={FULLYTA_POSTER} today={FULLYTA_IDAG} />
        )}
      </OpsView>
    </Full>
  );
}

/*
 * 0.36.0 (#179 F1): kalendern som SS, i skalet med bottenraden. Idag är onsdag 30 september 2026. Posterna täcker det
 * avsnitt 30 mäter: en flerdagspost inom en vecka (5-7 okt), en över ett veckoskifte (9-13 okt), en heldag (1 okt), tre
 * poster samma dag (12 okt, en i en annan kalender), och en typ och en status per post för filtret.
 * `window.__lagring` är enhetens minne för veckonumren, `window.__skapat` vad "+" och skapa-rutan fick.
 */
const KAL_IDAG = new Date(2026, 8, 30, 12);
const KAL_KALENDRAR = [
  { id: "styrelse", namn: "Styrelsen", farg: 4, grupp: true, forvald: true },
  { id: "resor", namn: "Resor", farg: 2, grupp: true },
  { id: "privat", namn: "Privat", farg: 5 },
];
const kk = (id) => { const k = KAL_KALENDRAR.find((x) => x.id === id); return { id: k.id, namn: k.namn, farg: k.farg }; };
const KAL_POSTER = [
  { id: "stamma", date: "2026-10-01", allDay: true, title: "Deklarationsdag", typ: "deadline", status: "oppet" },
  { id: "konferens", date: "2026-10-05", endDate: "2026-10-07", title: "Konferens i Visby", kalender: kk("resor"), typ: "resa", status: "oppet" },
  { id: "semester", date: "2026-10-09", endDate: "2026-10-13", allDay: true, title: "Semester", kalender: kk("privat"), typ: "ledig", status: "klart" },
  { id: "mote", date: "2026-10-12", title: "Styrelsemöte", typ: "mote", status: "oppet", slag: 1, slagLabel: "Möte", kindIcon: <Calendar size={16} /> },
  { id: "lon", date: "2026-10-12", title: "Löneutbetalning", typ: "deadline", status: "vantar", slag: 2, slagLabel: "Deadline", kindIcon: <FileText size={16} /> },
  { id: "tag", date: "2026-10-12", title: "Tåg till Malmö", kalender: kk("resor"), typ: "resa", status: "klart" },
  { id: "moms", date: "2026-09-14", title: "Momsdeklaration", typ: "deadline", status: "klart" },
  { id: "tandlakare", date: "2026-10-20", title: "Tandläkaren", not: "09:00-10:00", kalender: kk("privat"), typ: "ledig", status: "oppet" },
];
/*
 * 0.106.0 (CP 2026-10-14, skärmbild av månadsvyn i mörkt tema): etiketterna i en dagsruta får aldrig rinna ut ur den. Fyra veckor i
 * oktober och november 2026, var och en en egen sort av rad (idag är onsdag 14 oktober):
 *   19-25 okt  utan band: dag 20 har två vanliga etiketter, och ingen plats ska reserveras.
 *   26 okt-1 nov  CP:s rad: dag 28 har två vanliga etiketter, dag 29 en röd heldagspost ("Test"). Bandet ligger bara på dag 29.
 *   2-8 nov    ett flerdagsband (3-5 nov) och vanliga etiketter både på dagar under bandet (4 nov) och utanför det (7 nov).
 *   9-15 nov   två filer: ett flerdagsband (9-12 nov) och en heldag (10 nov) som överlappar, och två etiketter på dag 14 utan band.
 */
const ETIK_IDAG = new Date(2026, 9, 14, 12);
const ETIK_POSTER = [
  { id: "e20a", date: "2026-10-20", title: "Godkänn utlägg" },
  { id: "e20b", date: "2026-10-20", title: "Förra månadens bokslut" },
  { id: "e28a", date: "2026-10-28", title: "Attest stämma" },
  { id: "e28b", date: "2026-10-28", title: "Kolla om momsen" },
  { id: "e29", date: "2026-10-29", allDay: true, title: "Test", kalender: { id: "rod", namn: "Röd", farg: 3 } },
  { id: "e3", date: "2026-11-03", endDate: "2026-11-05", title: "Konferens i Visby" },
  { id: "e4a", date: "2026-11-04", title: "Lunch med revisorn" },
  { id: "e4b", date: "2026-11-04", title: "Ring banken" },
  { id: "e7a", date: "2026-11-07", title: "Städa kontoret" },
  { id: "e7b", date: "2026-11-07", title: "Beställ kaffe" },
  { id: "e9", date: "2026-11-09", endDate: "2026-11-12", title: "Resa till Stockholm" },
  { id: "e10", date: "2026-11-10", allDay: true, title: "Deklarationsdag", kalender: { id: "rod", namn: "Röd", farg: 3 } },
  { id: "e14a", date: "2026-11-14", title: "Sätt budget" },
  { id: "e14b", date: "2026-11-14", title: "Boka lokal" },
  { id: "e14c", date: "2026-11-14", title: "Skicka inbjudan" },
];
function KalenderEtiketterScen() {
  const { OpsView, OpsCalendar } = Ops;
  return (
    <Full>
      <OpsView>
        <OpsCalendar ariaLabel="Kalender" entries={ETIK_POSTER} today={ETIK_IDAG} monthsBack={0} monthsForward={1} lagring={{ getItem: () => null, setItem: () => {} }} />
      </OpsView>
    </Full>
  );
}
/*
 * cllp/lifehub.app#1907: passerade dagar ska gå att läsa. Idag är onsdag 14 oktober: veckan 5 till 11 och dagarna 12 och 13 har varit, med korta och långa titlar, ett streckat förslag, en post
 * i en kalenders färg, ett band och fler poster än som ryms. Den 21 och 22 är likadana dagar som inte har varit.
 */
const FORBI_POSTER = [
  { id: "f6a", date: "2026-10-06", title: "Styrelsemöte i stora salen" },
  { id: "f6b", date: "2026-10-06", title: "Lunch" },
  { id: "f6c", date: "2026-10-06", title: "Ring banken" },
  { id: "f7", date: "2026-10-07", title: "Löneutbetalning", kalender: { id: "rod", namn: "Röd", farg: 3 } },
  { id: "f8", date: "2026-10-08", title: "Flytta kontoret", preliminar: true },
  { id: "f9", date: "2026-10-09", endDate: "2026-10-10", allDay: true, title: "Resa till Visby" },
  { id: "f12", date: "2026-10-12", title: "Genomgång av budgeten för nästa år med revisorn och hela styrelsen i den stora salen på andra våningen", not: "09:00-11:30", kalender: { id: "styrelsen", namn: "Styrelsens gemensamma kalender för möten och beslut", farg: 2 } },
  { id: "f21a", date: "2026-10-21", title: "Styrelsemöte i stora salen" },
  { id: "f21b", date: "2026-10-21", title: "Lunch" },
  { id: "f21c", date: "2026-10-21", title: "Ring banken" },
  { id: "f22", date: "2026-10-22", title: "Löneutbetalning", kalender: { id: "rod", namn: "Röd", farg: 3 } },
];
function KalenderForbiScen() {
  const { OpsView, OpsCalendar } = Ops;
  return (
    <Full>
      <OpsView>
        <OpsCalendar ariaLabel="Kalender" entries={FORBI_POSTER} today={ETIK_IDAG} monthsBack={0} monthsForward={0} lagring={{ getItem: () => null, setItem: () => {} }} />
      </OpsView>
    </Full>
  );
}
window.__lagring = {};
window.__skapat = [];
window.__hantera = 0;
function KalenderScen() {
  const { OpsView, OpsCalendar } = Ops;
  // 0.37.0 (#179 F2): "Hantera kalendrar" i kalenderväljaren öppnar hanteringen, som en app gör (en egen vy).
  const [hantera, setHantera] = useState(false);
  if (hantera) return <KalendrarScen />;
  return (
    <Full>
      <OpsView>
        <OpsCalendar
          onHanteraKalendrar={() => { window.__hantera += 1; setHantera(true); }}
          // 0.37.0: platsen för F6 (lager och tillgänglighet), med en ton och två hörnmärken den 14 oktober.
          // 0.61.0 (#259): hörnbrickorna är typade, appen skickar bara antalen.
          dagdekor={(d) => (d === "2026-10-14" ? { ton: 5, borta: { antal: 2 }, lager: { antal: 1 } } : undefined)}
          ariaLabel="Kalender"
          entries={KAL_POSTER}
          today={KAL_IDAG}
          kalendrar={KAL_KALENDRAR}
          typer={[{ id: "mote", namn: "Möte" }, { id: "deadline", namn: "Deadline" }, { id: "resa", namn: "Resa" }, { id: "ledig", namn: "Ledig" }]}
          statusWords={{ oppet: "Öppet", vantar: "Väntar", klart: "Klart" }}
          onSkapa={(d) => window.__skapat.push(d)}
          lagring={{ getItem: (n) => window.__lagring[n] ?? null, setItem: (n, v) => { window.__lagring[n] = v; } }}
        />
      </OpsView>
    </Full>
  );
}

/*
 * 0.61.0 (#259 skiva 1): lager och tillgänglighet. Idag är tisdag 6 oktober 2026, som i förebilderna. Tillgängligheten räknas med
 * ramverkets egen `tillganglighetForDag` ur fjorton medlemmar och deras poster, så att sidan visar modellen hela vägen till brickan.
 *
 * ⛔ SAMMA DATA SOM FÖREBILDEN (regel 12: samma flöde). Två scener, en per förebild, eftersom CP:s två bilder visar olika lägen:
 *   - `kalender-tillganglighet`: förebild 7 (`docs/bilder/259/ss-kalender-mobil-7.png`). Lager med ram på onsdagarna 9, 16, 23
 *     och 30 september och 7, 14 och 21 oktober. En borta den 24 september, 1-4 och 22 oktober. Båda den 30 september. Två borta
 *     och två lager den 8 oktober. Prickarna dag för dag som i bilden. Mätdagarna som förebilden inte visar ligger i november:
 *     den 18 tolv borta och tolv lager (`9+`), den 19 två borta, den 22 (söndag) en borta, den 25 två lager.
 *   - `kalender-tillganglighet-3`: förebild 3 (`ss-lager-och-tillganglighet-mobil-3.png`). Lager med ram på onsdagarna 2 september
 *     till 14 oktober; en borta den 5, 6, 24 och 30 september och 1-4 och 8 oktober.
 * Den 9 oktober har bara DOLDA poster och ska alltså inte få någon bricka. Gruppen räknas som vald, så `N/N` står på dagar utan
 * borta från 640 px (SS webb, `ss-tillganglighet-webb-6.png`).
 */
const TG_IDAG = new Date(2026, 9, 6, 12);
const TG_MEDLEMMAR = ["Örjan Klintberg", "Anna Berg", "Bo Ek", "Cecilia Holm", "David Lind", "Eva Nord", "Filip Strand", "Greta Åberg", "Hugo Wik", "Ida Sjö", "Jonas Ström", "Karin Dahl", "Lena Falk", "Måns Gran"].map((namn, i) => ({ uid: `m${i}`, namn }));
/** En borta per dag, växelvis delad och upptagen. @param {string[]} dagar */
const tgEnBorta = (dagar) => dagar.map((d, i) => ({ uid: `m${i % 3}`, heldag: true, start: d, lage: i % 2 ? "delad" : "upptagen", rubrik: "Jobbresa | Tyskland" }));
// ⛔ Bara dolda poster den 9 oktober: ingen bricka.
const TG_DOLDA = [
  { uid: "m5", heldag: true, start: "2026-10-09", lage: "dold", rubrik: "Hemligt" },
  { uid: "m6", start: "2026-10-09T08:00", slut: "2026-10-09T17:00", lage: "dold" },
];
const TG_VARIANT = {
  7: {
    poster: [
      ...tgEnBorta(["2026-09-24", "2026-09-30", "2026-10-01", "2026-10-02", "2026-10-03", "2026-10-04", "2026-10-22", "2026-11-22"]),
      // Två den 8 oktober: en heldag och en tidsatt ("upptagen", som räknas i brickan som i SS, blockedCount är binärt).
      { uid: "m3", heldag: true, start: "2026-10-08", lage: "upptagen" },
      { uid: "m4", start: "2026-10-08T09:00", slut: "2026-10-08T12:00", lage: "upptagen" },
      ...TG_DOLDA,
      ...TG_MEDLEMMAR.slice(0, 12).map((m) => ({ uid: m.uid, heldag: true, start: "2026-11-18", lage: "upptagen" })),
      { uid: "m1", heldag: true, start: "2026-11-19", lage: "upptagen" },
      { uid: "m2", start: "2026-11-19T10:00", slut: "2026-11-19T11:00", lage: "delad", rubrik: "Tandläkare" },
    ],
    ramdagar: ["2026-09-09", "2026-09-16", "2026-09-23", "2026-09-30", "2026-10-07", "2026-10-14", "2026-10-21"],
    lager: { "2026-10-08": 2, "2026-11-18": 12, "2026-11-25": 2 },
    // Prickarna dag för dag ur förebild 7 (1-6 september syns inte där och har förebild 3:s). ⛔ UTAN LAGRETS PRICK: på lagerdagarna
    // ritar SS en egen prick i lagrets färg (`DayCell.js:330-357`, visningssättet "dot"), och den byggs inte i den här skivan
    // (granskningen av PR 260: en tredje visning av samma lager). Scenen fejkar den inte med extra poster, för då hade montaget sett
    // likare ut än förmågan är. Prickarna här är alltså bara förebildens HÄNDELSER.
    prickar: { "2026-09-01": 3, "2026-09-02": 4, "2026-09-03": 5, "2026-09-04": 3, "2026-09-06": 1, "2026-09-07": 1, "2026-09-08": 1, "2026-09-10": 3, "2026-09-11": 1, "2026-09-12": 4, "2026-09-14": 2, "2026-09-15": 3, "2026-09-16": 1, "2026-09-17": 4, "2026-09-18": 3, "2026-09-19": 1, "2026-09-20": 1, "2026-09-21": 2, "2026-09-22": 1, "2026-09-24": 6, "2026-09-25": 2, "2026-09-27": 1, "2026-09-29": 1, "2026-09-30": 1, "2026-10-01": 4, "2026-10-02": 1, "2026-10-03": 1, "2026-10-08": 1, "2026-10-24": 1 },
  },
  3: {
    poster: [...tgEnBorta(["2026-09-05", "2026-09-06", "2026-09-24", "2026-09-30", "2026-10-01", "2026-10-02", "2026-10-03", "2026-10-04"]), { uid: "m4", start: "2026-10-08T09:00", slut: "2026-10-08T12:00", lage: "upptagen" }, ...TG_DOLDA],
    ramdagar: ["2026-09-02", "2026-09-09", "2026-09-16", "2026-09-23", "2026-09-30", "2026-10-07", "2026-10-14"],
    lager: {},
    // Utan lagrets prick, som i förebild 7:s scen ovan: en prick mindre på varje lagerdag.
    prickar: { "2026-09-01": 3, "2026-09-02": 3, "2026-09-03": 5, "2026-09-04": 3, "2026-09-06": 1, "2026-09-07": 1, "2026-09-08": 1, "2026-09-10": 3, "2026-09-11": 1, "2026-09-12": 4, "2026-09-14": 2, "2026-09-15": 3, "2026-09-16": 1, "2026-09-17": 4, "2026-09-18": 3, "2026-09-19": 1, "2026-09-20": 1, "2026-09-21": 2, "2026-09-22": 1, "2026-09-24": 6, "2026-09-25": 2, "2026-09-27": 1, "2026-09-29": 1, "2026-09-30": 1, "2026-10-01": 4, "2026-10-02": 1, "2026-10-03": 1, "2026-10-08": 1 },
  },
};
const TG_KAL = [{ id: "g", namn: "Gruppen", farg: 6 }, { id: "r", namn: "Resor", farg: 4 }, { id: "p", namn: "Privat", farg: 2 }];
/** @param {Record<string, number>} prickar */
const tgEntries = (prickar) => Object.entries(prickar).flatMap(([d, n]) => Array.from({ length: n }, (_, i) => ({ id: `${d}-${i}`, date: d, title: `Post ${i + 1}`, kalender: TG_KAL[(i + Number(d.slice(-2))) % 3] })));
/** @param {{ variant: 3 | 7 }} props */
function KalenderTillganglighetScen({ variant }) {
  const { OpsView, OpsCalendar, tillganglighetForDag, bortaAntal } = Ops;
  const v = TG_VARIANT[variant];
  const [tg, setTg] = useState(true);
  const [lager, setLager] = useState(true);
  return (
    <Full>
      {/* ⛔ Kalenderlagren är borta ur OpsCalendar (0.134.0), men dagdekorens `lager` och `ram` är kvar och mäts. Knappen är SCENENS EGEN, utanför kalendern: den slår av lagerdekoren så att (f) kan jämföra rutornas höjd med och utan dekor. */}
      <button type="button" aria-label="Scenens lagerdekor" aria-pressed={lager} onClick={() => setLager((x) => !x)}>
        lagerdekor
      </button>
      <OpsView>
        <OpsCalendar
          ariaLabel="Kalender"
          entries={tgEntries(v.prickar)}
          today={TG_IDAG}
          monthsBack={1}
          monthsForward={1}
          // Sidan laddas med `setContent` och har ingen `localStorage`: enhetens minne är `window.__lagring`, som i `KalenderScen`.
          lagring={{ getItem: (n) => window.__lagring[n] ?? null, setItem: (n, v) => { window.__lagring[n] = v; } }}
          tillganglighet={{ pa: tg, onByt: setTg }}
          dagdekor={(d) => {
            const borta = tg && tillganglighetForDag ? bortaAntal(tillganglighetForDag({ medlemmar: TG_MEDLEMMAR, poster: v.poster, dag: d })) : 0;
            const ram = v.ramdagar.includes(d);
            const l = lager ? v.lager[d] || (ram ? 1 : 0) : 0;
            // N/N: gruppen är vald (sidan visar en grupp), som SS webbs `activeGroup`. Rutan ritar den bara när ingen är borta.
            const narvaro = tg ? { narvaro: { tillgangliga: TG_MEDLEMMAR.length - borta, totalt: TG_MEDLEMMAR.length } } : {};
            return { ...narvaro, ...(borta ? { borta: { antal: borta } } : {}), ...(l ? { lager: { antal: l }, ...(ram ? { ram: 1 } : {}) } : {}) };
          }}
        />
      </OpsView>
    </Full>
  );
}

/*
 * 0.54.0 (#244 beslut B och C): appraden. Samma kalender som `KalenderScen`, men med poster från fem moduler utöver
 * gruppens egna, alltså sex appar: fyra i raden och två under "Fler". Valet sparas i `window.__lagring` under gruppen "g1".
 */
const APP_POSTER = [
  ...KAL_POSTER,
  { id: "kvitto", date: "2026-10-12", title: "Kvitto Clas Ohlson", typ: "ekonomi:kvitto", status: "oppet" },
  { id: "lektion", date: "2026-10-12", title: "Matte, Elsa", typ: "skola:lektion", status: "oppet" },
  { id: "prov", date: "2026-10-14", title: "Engelska prov, Olle", typ: "skola:prov", status: "oppet" },
  { id: "sprint", date: "2026-10-12", title: "Sprintplanering", typ: "planering:mote", status: "oppet" },
  { id: "pass", date: "2026-10-15", title: "Löpning", typ: "traning:pass", status: "klart" },
  { id: "laxa", date: "2026-10-16", title: "Läxhjälp", typ: "familj:uppgift", status: "oppet" },
];
const APP_TYPER = [
  { id: "mote", namn: "Möte" }, { id: "deadline", namn: "Deadline" }, { id: "resa", namn: "Resa" }, { id: "ledig", namn: "Ledig" },
  { id: "ekonomi:kvitto", namn: "Kvitto", modulNamn: "Ekonomi" },
  { id: "skola:lektion", namn: "Lektion", modulNamn: "Skola" }, { id: "skola:prov", namn: "Prov", modulNamn: "Skola" },
  { id: "planering:mote", namn: "Möte", modulNamn: "Planering" },
  { id: "traning:pass", namn: "Pass", modulNamn: "Träning" },
  { id: "familj:uppgift", namn: "Uppgift", modulNamn: "Familj" },
];
function KalenderApparScen() {
  const { OpsView, OpsCalendar } = Ops;
  return (
    <Full>
      <OpsView>
        <OpsCalendar
          ariaLabel="Kalender"
          entries={APP_POSTER}
          today={KAL_IDAG}
          kalendrar={KAL_KALENDRAR}
          typer={APP_TYPER}
          statusWords={{ oppet: "Öppet", vantar: "Väntar", klart: "Klart" }}
          onSkapa={(d) => window.__skapat.push(d)}
          filterMinne="g1"
          lagring={{ getItem: (n) => window.__lagring[n] ?? null, setItem: (n, v) => { window.__lagring[n] = v; } }}
        />
      </OpsView>
    </Full>
  );
}

/*
 * 0.57.0 (cllp/lifehub.app#2): TALK. En inspelare utan mikrofon (nivån är en sinus så att prickarna rör sig), och det
 * appen får lämnas i `window.__talk`. Saknas `talk` i den byggda versionen ritas skalet utan, och avsnitt 39 blir rött.
 */
function TalkScen() {
  window.__talk = window.__talk || [];
  const inspelare = {
    starta: async () => {},
    stoppa: async () => ({ blob: new Blob(["ljud"], { type: "audio/webm" }), mimeType: "audio/webm", sekunder: 3.2 }),
    kasta: () => {},
    niva: () => 0.5 + 0.5 * Math.sin(Date.now() / 120),
  };
  return (
    <Full talk={{ onTalk: (_b, meta) => window.__talk.push(meta), onInstallningar: () => {}, inspelare, marke: <span className="inline-flex size-8 items-center justify-center rounded-full bg-accent text-etikett font-bold text-accent-contrast">M</span> }}>
      <Ops.OpsView>
        <p>Idag</p>
      </Ops.OpsView>
    </Full>
  );
}

/*
 * 0.105.0: valen efter talet, avsnitt 46. CP 2026-10-14, med en skärmbild av TALK-panelen: "Sen så finns de tre knapparna där direkt.
 * Meddelande, ärende, kalender. Och sen så adderar vi en agentknapp." En igenkänning som hör en mening, och mottagare för alla fyra
 * valen. Det som valts står i `window.__talkval`. Saknas valen i den byggda versionen lämnar Klar det sagda till `onTalk`, och avsnittet
 * blir rött på det (`window.__talkval` får "onTalk").
 */
const TALKVAL_MENING = "Skapa ett ärende om att fakturan från mars inte har kommit, och påminn mig på fredag";
function TalkValScen() {
  window.__talkval = window.__talkval || [];
  const inspelare = {
    starta: async () => {},
    stoppa: async () => ({ blob: new Blob(["ljud"], { type: "audio/webm" }), mimeType: "audio/webm", sekunder: 4 }),
    kasta: () => {},
    niva: () => 0.45,
  };
  const igenkanning = {
    starta: (/** @type {any} */ { onText }) => onText(TALKVAL_MENING),
    stoppa: async () => TALKVAL_MENING,
    kasta: () => {},
  };
  return (
    <Full
      skapa={{ handelse: { form: (/** @type {any} */ p) => <form id={p.formId} />, katalog: null }, arende: (/** @type {any} */ p) => <form id={p.formId} /> }}
      talk={{
        onTalk: () => void window.__talkval.push("onTalk"),
        onAgent: (/** @type {string} */ text) => void window.__talkval.push(`agent:${text}`),
        onMeddelande: () => void window.__talkval.push("meddelande"),
        inspelare,
        igenkanning,
        marke: <span className="inline-flex size-8 items-center justify-center rounded-full bg-accent text-etikett font-bold text-accent-contrast">M</span>,
      }}
    >
      <Ops.OpsView>
        <p>Idag</p>
      </Ops.OpsView>
    </Full>
  );
}

/*
 * 0.105.0: förslagen under agentens svar i chatten, avsnitt 46. Personens "ja gör det", och agentens svar med två förslag: ett ärende med
 * en förhandsvisning och en händelse. Ett tryck svarar "ok" efter en kort stund. Trycken står i `window.__forslag`.
 */
function ChattForslagScen() {
  const [kalla, setKalla] = useState(/** @type {any} */ (null));
  const [sid, setSid] = useState("");
  window.__forslag = window.__forslag || [];
  if (!Ops.OpsMeddelanden || !Ops.createSamtalskalla) return <Full><p data-saknas="OpsMeddelanden">OpsMeddelanden saknas</p></Full>;
  if (!kalla) {
    (async () => {
      const kallan = Ops.createMemorySource({});
      const k = Ops.createSamtalskalla({ kalla: kallan });
      const a = await k.oppnaPrivat({ groupId: "g3", uid: "cp", annan: "ops", slag: "agent" });
      const t = new Date(2026, 9, 14, 9, 0).getTime();
      await kallan.create(`samtal/${a.id}/meddelanden`, { id: "m0", text: "Fakturan från Telia för mars har inte kommit. Jag behöver påminna dem.", av: "cp", tid: t });
      await kallan.create(`samtal/${a.id}/meddelanden`, { id: "m0-agent", text: "Ska jag skapa ett ärende om fakturan och lägga in en påminnelse?", av: "ops", tid: t + 60000 });
      await kallan.create(`samtal/${a.id}/meddelanden`, { id: "m1", text: "ja gör det", av: "cp", tid: t + 120000 });
      await kallan.create(`samtal/${a.id}/meddelanden`, {
        id: "m1-agent",
        text: "Här är förslagen. Tryck på det du vill att jag gör.",
        av: "ops",
        tid: t + 180000,
        forslag: [
          { id: "f1", etikett: "Skapa ärendet: Fakturan från Telia för mars saknas", ikon: "arende", text: "Fakturan för mars har inte kommit. Kontakta Telia och be om en kopia." },
          { id: "f2", etikett: "Lägg in: Påminn Telia, fredag 17 okt 09:00", ikon: "handelse" },
        ],
      });
      setSid(a.id);
      setKalla(k);
    })();
  }
  return (
    <Full aktivGrupp="g3">
      {kalla ? (
        <Ops.OpsMeddelanden
          kalla={kalla}
          uid="cp"
          groupId="g3"
          gruppNamn="Ops"
          medlemmar={[
            { userId: "cp", namn: "Claes Philip", typ: "person", status: "aktiv" },
            { userId: "ops", namn: "Ops-agenten", typ: "agent", status: "aktiv" },
          ]}
          valt={sid}
          onForslag={async (/** @type {any} */ f) => {
            window.__forslag.push(f);
            await new Promise((r) => setTimeout(r, 150));
            return { utfall: "ok", text: "Skapat: Fakturan från Telia för mars saknas" };
          }}
        />
      ) : null}
    </Full>
  );
}

/*
 * 0.104.0: tal i ett vanligt textfält, avsnitt 45. CP 2026-10-14, med en skärmbild av Skapa app i lifehub.app: "Jag vill gärna ha
 * TALK funktionen även här på skapa app." Ett `OpsTextarea` med `tal` i en `OpsField`, med så mycket text att raderna når fältets
 * högra kant, så att ett överlapp med mikrofonen syns. En inspelare utan mikrofon och en igenkänning som skriver en mening ord för ord.
 * Det inskrivna värdet står i `window.__textfalt`. ⛔ 0.230.0 (#602): fältet har ingen mikrofon längre. Scenen är skalet med TALK och
 * fältet, och avsnitt 45 mäter att TALK skriver in i fältet där markören står. ⛔ 0.232.0: med fokus i fältet står en mikrofon i det igen,
 * och den öppnar skalets TALK med fältet som mål. Avsnitt 45 mäter den också.
 */
const TEXTFALT_MENING = "och en lista över läxor per barn";
function TextfaltTalScen() {
  // ⛔ 0.230.0 (#602): fältet har ingen egen röstknapp. TALK i skalet skriver in i det fält där markören står, så scenen är skalet med
  // TALK och fältet. Det som lämnats någon annanstans står i `window.__textfaltTalk` (ska vara tomt: ingenting går ut av sig självt).
  const { OpsView } = Ops;
  const [v, setV] = useState("En app där familjen ser veckans aktiviteter, vem som hämtar och lämnar, och vad som behöver handlas till helgen.");
  // (0.233.0) Ett fält på en rad som ingen rört: mikrofonen ska stå där utan fokus, och det sagda hamna sist.
  const [rubrik, setRubrik] = useState("Veckoschemat");
  window.__textfalt = v;
  window.__rubrik = rubrik;
  window.__textfaltTalk = window.__textfaltTalk || [];
  const inspelare = {
    starta: async () => {},
    stoppa: async () => ({ blob: new Blob(["ljud"], { type: "audio/webm" }), mimeType: "audio/webm", sekunder: 3 }),
    kasta: () => {},
    niva: () => 0.45,
  };
  const igenkanning = {
    starta: (/** @type {any} */ { onText }) => {
      const ord = TEXTFALT_MENING.split(" ");
      ord.forEach((_, i) => setTimeout(() => onText(ord.slice(0, i + 1).join(" ")), 40 * (i + 1)));
    },
    stoppa: async () => TEXTFALT_MENING,
    kasta: () => {},
  };
  return (
    <Full
      talk={{
        onTalk: () => void window.__textfaltTalk.push("onTalk"),
        onAgent: (/** @type {string} */ t) => void window.__textfaltTalk.push(`agent:${t}`),
        onMeddelande: () => void window.__textfaltTalk.push("meddelande"),
        inspelare,
        igenkanning,
      }}
    >
      <OpsView>
        <div className="flex max-w-2xl flex-col gap-4" data-textfalt-tal>
          <p className="m-0 text-rubrik text-ink">Skapa app</p>
          <OpsField label="Rubrik">
            <Ops.OpsInput value={rubrik} onChange={setRubrik} placeholder="Till exempel Veckoschemat för familjen" />
          </OpsField>
          <OpsField label="Beskriv appen du vill ha" hint="Skriv vad appen ska göra.">
            <Ops.OpsTextarea value={v} onChange={setV} rows={5} maxLength={2000} />
          </OpsField>
        </div>
      </OpsView>
    </Full>
  );
}

/*
 * 0.231.0 (cllp/ops-framework#602): TALK ovanpå panelerna, avsnitt 67. CP 2026-11-15: "TAlk finns ju inte när man skall skriva text i ärenden mm."
 * Två scener med skalet och TALK, en falsk inspelare och en igenkänning som skriver en mening ord för ord (som `TextfaltTalScen`):
 *   - `talk-skapapanel`: Ny händelse i skalets `OpsSkapaPanel`, öppnad med `useOppnaSkapa()`, med Rubrik, Beskrivning och Ansvarig. Det inskrivna i
 *     Beskrivning står i `window.__panelfalt`.
 *   - `talk-radpanel`: Idag med ett ärende från en källa i `radkallor`, som öppnas i `OpsRadPanel` (en modal Radix-dialog).
 * Det som lämnats till appen står i `window.__panelTalk`, och skalets navigering i `window.__gick` (ska vara tomt: flikarna är dämpade och inert).
 */
const PANEL_MENING = "kolla kabeln innan torsdag";
function panelTalk() {
  window.__panelTalk = window.__panelTalk || [];
  return {
    onTalk: () => void window.__panelTalk.push("onTalk"),
    onAgent: (/** @type {string} */ t) => void window.__panelTalk.push(`agent:${t}`),
    onMeddelande: () => void window.__panelTalk.push("meddelande"),
    inspelare: { starta: async () => {}, stoppa: async () => ({ blob: new Blob(["ljud"], { type: "audio/webm" }), mimeType: "audio/webm", sekunder: 3 }), kasta: () => {}, niva: () => 0.45 },
    igenkanning: {
      starta: (/** @type {any} */ { onText }) => {
        const ord = PANEL_MENING.split(" ");
        ord.forEach((_, i) => setTimeout(() => onText(ord.slice(0, i + 1).join(" ")), 40 * (i + 1)));
      },
      stoppa: async () => PANEL_MENING,
      kasta: () => {},
    },
  };
}
function PanelForm(/** @type {any} */ p) {
  const [rubrik, setRubrik] = useState("Ljudkoll inför spelningen");
  const [text, setText] = useState("Mixern i rum B brummar");
  const [vem, setVem] = useState("Anna");
  window.__panelfalt = text;
  return (
    <form id={p.formId} data-panelformular="" className="flex flex-col gap-3" onSubmit={(e) => e.preventDefault()}>
      <OpsField label="Rubrik">
        <OpsInput value={rubrik} onChange={setRubrik} />
      </OpsField>
      <OpsField label="Beskrivning">
        <Ops.OpsTextarea value={text} onChange={setText} rows={4} />
      </OpsField>
      <OpsField label="Ansvarig">
        <OpsInput value={vem} onChange={setVem} />
      </OpsField>
    </form>
  );
}
function OppnaPanelForm() {
  const oppna = Ops.useOppnaSkapa();
  useEffect(() => {
    oppna("handelse");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <p className="text-brod">Idag</p>;
}
function TalkSkapapanelScen() {
  return (
    <Full talk={panelTalk()} onNavigate={gaTill} skapa={{ lage: "g3", sparaEtikett: "Skapa", handelse: { form: PanelForm } }}>
      <OppnaPanelForm />
    </Full>
  );
}
const PANEL_KALLOR = {
  arende: {
    etikett: "Ärenden",
    atgarder: () => [{ id: "oppna", etikett: "Öppna ärendet", href: "#arendet" }],
    dela: () => ({ skal: "Ärenden delas inte härifrån ännu." }),
  },
};
const PANEL_RADER = [{ id: "arende:ljudkoll", title: "Ljudkoll inför spelningen", when: "I dag", kind: "Ärende", details: "Mixern i rum B brummar när basen går in." }];
function TalkRadpanelScen() {
  const { OpsView } = Ops;
  return (
    <Full talk={panelTalk()} onNavigate={gaTill}>
      <OpsView>
        <OpsEventList events={PANEL_RADER} radkallor={PANEL_KALLOR} ariaLabel="Idag" />
      </OpsView>
    </Full>
  );
}

/*
 * 0.37.0 (#179 F2): Hantera kalendrar. Gruppens kalendrar (Styrelsen förvald, Resor, en arkiverad) och mina (Privat,
 * Träning), med sparningar som skriver tillbaka i scenens tillstånd och i `window.__sparat`, som en app med en källa.
 * Saknas `OpsKalendrar` i den byggda versionen (0.36.0) ritas en markör, och avsnitt 31 blir rött på det.
 */
const KH_G = "g1";
window.__sparat = [];
function KalendrarScen() {
  const { OpsView } = Ops;
  const [gruppens, setGruppens] = useState(() => [
    { id: "styrelse", namn: { sv: "Styrelsen" }, farg: 4, ikon: "kalender", ordning: 0, arkiverad: false, texter: {}, groupId: KH_G, forvald: true, iFlodet: false },
    { id: "resor", namn: { sv: "Resor" }, farg: 2, ikon: "portfolj", ordning: 10, arkiverad: false, texter: {}, groupId: KH_G, forvald: false, iFlodet: false },
    { id: "gammal", namn: { sv: "Gamla möten" }, farg: 1, ikon: "bok", ordning: 20, arkiverad: true, texter: {}, groupId: KH_G, forvald: false, iFlodet: false },
  ]);
  const [mina, setMina] = useState(() => [
    { id: "privat", namn: "Privat", farg: 5, ikon: "hjarta", ordning: 0, forvald: true, iFlodet: false, arkiverad: false },
    { id: "traning", namn: "Träning", farg: 3, ikon: "blixt", ordning: 10, forvald: false, iFlodet: false, arkiverad: false },
  ]);
  const skriv = (/** @type {any} */ set) => (/** @type {any[]} */ rader) => {
    window.__sparat.push(rader);
    set((/** @type {any[]} */ nu) => [...nu.filter((k) => !rader.some((r) => r.id === k.id)), ...rader]);
  };
  if (!Ops.OpsKalendrar) return <Full><p data-saknas="OpsKalendrar">OpsKalendrar saknas</p></Full>;
  return (
    <Full>
      <OpsView>
        <Ops.OpsKalendrar groupId={KH_G} gruppNamn="Claes Philip Staiger AB" gruppens={gruppens} mina={mina} kanAndraGruppens onSparaGruppens={skriv(setGruppens)} onSparaMina={skriv(setMina)} />
      </OpsView>
    </Full>
  );
}

/*
 * 0.154.0 (cllp/lifehub.app#485): Dela en egen kalender, bara läsning. Ägarens Hantera kalendrar med `delning`: Barnveckor delas redan med Bo, Privat med
 * ingen. Delningarna skrivs tillbaka i scenens tillstånd och i `window.__delat` (`{ slag, kalenderId, mottagare }`), som en app med en källa gör.
 * `window.__delaHall = true` håller nästa anrop tills `window.__delaSlapp()`, så att väntan går att mäta. Saknas `KalenderDelning` i den byggda versionen
 * (0.153.0) ritas hanteringen utan delning och en markör, och avsnitt 58 blir rött på det.
 */
const DL_AGARE = "uid-anna";
window.__delat = [];
window.__delaHall = false;
window.__delaSlapp = () => {};
const dlVanta = () =>
  window.__delaHall
    ? new Promise((r) => {
        window.__delaSlapp = () => {
          window.__delaHall = false;
          r(undefined);
        };
      })
    : Promise.resolve();
function KalenderdelningScen() {
  const { OpsView } = Ops;
  const mina = [
    { id: "barnveckor", namn: "Barnveckor", farg: 3, ikon: "hus", ordning: 0, forvald: true, iFlodet: false, arkiverad: false },
    { id: "privat", namn: "Privat", farg: 5, ikon: "hjarta", ordning: 10, forvald: false, iFlodet: false, arkiverad: false },
  ];
  const bygg = Ops.byggKalenderdelning;
  const [delningar, setDelningar] = useState(() => (bygg ? [bygg({ agare: DL_AGARE, kalenderId: "barnveckor", person: "uid-bo" })] : []));
  if (!Ops.OpsKalendrar) return <Full><p data-saknas="OpsKalendrar">OpsKalendrar saknas</p></Full>;
  return (
    <Full>
      <OpsView>
        {Ops.KalenderDelning ? null : <p data-saknas="KalenderDelning">KalenderDelning saknas</p>}
        <Ops.OpsKalendrar
          groupId="familjen"
          gruppNamn="Familjen"
          gruppens={[]}
          mina={mina}
          kanAndraGruppens={false}
          onSparaGruppens={() => {}}
          onSparaMina={() => {}}
          delning={{
            delningar,
            grupp: { id: "familjen", namn: "Familjen" },
            personer: [
              { uid: "uid-bo", namn: "Bo Lind" },
              { uid: "uid-cecilia", namn: "Cecilia Holm" },
            ],
            onDela: async (kalenderId, m) => {
              window.__delat.push({ slag: "dela", kalenderId, mottagare: m });
              await dlVanta();
              const d = bygg({ agare: DL_AGARE, kalenderId, ...("person" in m ? { person: m.person } : { groupId: m.grupp }) });
              setDelningar((l) => [...l.filter((x) => x.id !== d.id), d]);
            },
            onSlutaDela: async (d) => {
              window.__delat.push({ slag: "sluta", id: d.id });
              await dlVanta();
              setDelningar((l) => l.filter((x) => x.id !== d.id));
            },
          }}
        />
      </OpsView>
    </Full>
  );
}

/*
 * 0.154.0: mottagarens kalender. Bo har fått Annas Barnveckor; den står under "Delade med mig" i listan Kalendrar med märket "Delad av Anna Berg. Bara
 * läsning", och veckans post ritas i rutnätet med kalenderns färg. Raderna och posten byggs med ramverkets egna funktioner, som en app gör.
 */
const DL_IDAG = new Date(2026, 9, 5, 12);
function KalenderdelningMottagareScen() {
  const { OpsView, OpsCalendar } = Ops;
  if (!Ops.deladeKalendrar || !Ops.deladKalenderTillVal || !Ops.deladPostTillRad) return <Full><p data-saknas="deladeKalendrar">deladeKalendrar saknas</p></Full>;
  const delningar = [Ops.byggKalenderdelning({ agare: DL_AGARE, kalenderId: "barnveckor", person: "uid-bo" })];
  const [delad] = Ops.deladeKalendrar(delningar, { uid: "uid-bo", groupId: "familjen" });
  const kal = { id: "barnveckor", namn: "Barnveckor", farg: 3, ikon: "hus", ordning: 0, forvald: false, iFlodet: false, arkiverad: false };
  const rad = Ops.deladKalenderTillVal(kal, delad, { agarnamn: "Anna Berg" });
  const poster = [
    Ops.deladPostTillRad({ id: "v42", kalenderId: "barnveckor", titel: "Barnen hos Anna", beskrivning: "", plats: "Visby", start: "2026-10-12", slut: "2026-10-18", heldag: true, blockerar: false }, rad, DL_AGARE),
    { id: "egen", title: "Tandläkaren", date: "2026-10-14", kalender: { id: "mina:privat", namn: "Privat", farg: 5 } },
  ];
  return (
    <Full>
      <OpsView>
        <OpsCalendar
          ariaLabel="Kalender"
          entries={poster}
          today={DL_IDAG}
          monthsBack={0}
          monthsForward={0}
          kalendrar={[{ id: "mina:privat", namn: "Privat", farg: 5 }, rad]}
          kalendersektioner={[{ namn: "Gruppens kalendrar" }, { namn: "Mina kalendrar", tomText: "Du har inga egna kalendrar ännu." }, { namn: "Delade med mig" }]}
          kalenderMinne="uid-bo:familjen"
          lagring={{ getItem: () => null, setItem: () => {} }}
          onOppnaHandelse={(id) => {
            window.__oppnad = id;
          }}
        />
      </OpsView>
    </Full>
  );
}

/*
 * 0.37.0 (#179 F3, #206): "Ny händelse" med kalender. Formuläret är appens (rubrik, datum, från och till, som bolag-ops),
 * och skalet står för Kalender, Kräv svar och Blockerar. Panelen öppnas med `useOppnaSkapa()("handelse", { datum })`, som
 * appens kalender gör när en dag är vald, och `window.__formProps` är vad formuläret fick senast.
 */
window.__formProps = null;
function HandelseForm(/** @type {any} */ p) {
  window.__formProps = { datum: p.datum ?? null, kalender: p.kalender ?? null, kravSvar: p.kravSvar ?? null, blockerar: p.blockerar ?? null, typ: p.typ ?? null };
  const [rubrik, setRubrik] = useState("");
  const [datum, setDatum] = useState(p.datum ?? undefined);
  return (
    <form id={p.formId} data-app-formular="" className="flex flex-col gap-3" onSubmit={(e) => e.preventDefault()}>
      <OpsField label="Rubrik">
        <OpsInput value={rubrik} onChange={setRubrik} placeholder="Till exempel Styrelsemöte" />
      </OpsField>
      <OpsField label="Datum">
        <OpsDatePicker value={datum} onChange={setDatum} />
      </OpsField>
      <div className="grid grid-cols-2 gap-3">
        <OpsField label="Från">
          <OpsTimePicker value="18:00" onChange={() => {}} />
        </OpsField>
        <OpsField label="Till">
          <OpsTimePicker value="20:00" onChange={() => {}} />
        </OpsField>
      </div>
    </form>
  );
}
function OppnaNyHandelse() {
  const oppna = Ops.useOppnaSkapa();
  useEffect(() => {
    try {
      oppna("handelse", { datum: "2026-10-12" });
    } catch (e) {
      // Mot en äldre dist finns inget `datum` att kasta på (0.36.0 ignorerar det): öppna ändå, så att resten mäts för sig.
      window.__oppnaFel = String(e && e.message);
      oppna("handelse");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <p className="text-brod">Kalendern</p>;
}
function NyHandelseScen() {
  const kalendrar = {
    gruppens: [
      { id: "styrelse", namn: { sv: "Styrelsen" }, farg: 4, ikon: "kalender", ordning: 0, arkiverad: false, texter: {}, groupId: "g3", forvald: true, iFlodet: false },
      { id: "resor", namn: { sv: "Resor" }, farg: 2, ikon: "portfolj", ordning: 10, arkiverad: false, texter: {}, groupId: "g3", forvald: false, iFlodet: false },
    ],
    mina: [{ id: "privat", namn: "Privat", farg: 5, ikon: "hjarta", ordning: 0, forvald: true, iFlodet: false, arkiverad: false }],
  };
  return (
    <Full
      skapa={{
        lage: "g3",
        sparaEtikett: "Spara",
        handelse: { form: HandelseForm, katalog: "handelsetyper", kalendrar },
        kataloger: [{ id: "handelsetyper", kategorier: [{ id: "mote", namn: { sv: "Möte" }, ordning: 0 }, { id: "deadline", namn: { sv: "Deadline" }, ordning: 1 }] }],
      }}
    >
      <OppnaNyHandelse />
    </Full>
  );
}

/*
 * 0.127.0 (cllp/lifehub.app#383): platsen `handelse.skapa` i formuläret för en ny händelse. Appens formulär döljer datumfältet när `tillagg.datumEjSatt`
 * är sant, och tillägget är en omröstningsbrytare som en app skulle rita den. `window.__tillaggProps` är vad formuläret fick.
 */
window.__tillaggProps = null;
function TillaggsFormular(/** @type {any} */ p) {
  window.__tillaggProps = { finns: "tillagg" in p, datumEjSatt: p.tillagg ? p.tillagg.datumEjSatt : null };
  const [rubrik, setRubrik] = useState("");
  const [datum, setDatum] = useState(p.datum ?? undefined);
  return (
    <form id={p.formId} data-app-formular="" className="flex flex-col gap-3" onSubmit={(e) => e.preventDefault()}>
      <OpsField label="Rubrik">
        <OpsInput value={rubrik} onChange={setRubrik} placeholder="Till exempel Rep" />
      </OpsField>
      {p.tillagg?.datumEjSatt ? (
        <p data-datum-dolt="">Datumet väljs av gruppen.</p>
      ) : (
        <OpsField label="Datum">
          <OpsDatePicker value={datum} onChange={setDatum} />
        </OpsField>
      )}
    </form>
  );
}
function RostRuta(/** @type {any} */ { varde, onVarde }) {
  const { OpsSwitch } = Ops;
  return (
    <div data-prov-rost="">
      <OpsSwitch label="Låt gruppen rösta om datum" hint="Gruppen föreslår dagar och väljer tillsammans." checked={varde?.pa === true} onChange={(/** @type {boolean} */ v) => onVarde({ pa: v })} />
    </div>
  );
}
function NyHandelseTillaggScen() {
  const kalendrar = {
    gruppens: [{ id: "styrelse", namn: { sv: "Styrelsen" }, farg: 4, ikon: "kalender", ordning: 0, arkiverad: false, texter: {}, groupId: "g3", forvald: true, iFlodet: false }],
    mina: [],
  };
  const moduler = Ops.validateModuler([
    {
      id: "omrostning",
      namn: { sv: "Datumomröstning", en: "Date poll" },
      nav: [], routes: [], samlingar: [], kallor: {}, skapar: [], hubb: null,
      tillagg: [{ plats: "handelse.skapa", id: "rosta", etikett: { sv: "Rösta om datum", en: "Vote on date" }, komponent: RostRuta, skapa: { datumEjSatt: (/** @type {any} */ v) => v?.pa === true } }],
    },
  ]);
  return (
    <Full
      skapa={{
        lage: "g3",
        sparaEtikett: "Spara",
        moduler,
        aktivGrupp: { id: "g3", moduler: ["omrostning"] },
        handelse: { form: TillaggsFormular, katalog: "handelsetyper", kalendrar },
        kataloger: [{ id: "handelsetyper", kategorier: [{ id: "mote", namn: { sv: "Möte" }, ordning: 0 }] }],
      }}
    >
      <OppnaNyHandelse />
    </Full>
  );
}

/*
 * 0.127.0 (cllp/lifehub.app#383): preliminära poster i månadsvyn. Idag är måndag 5 oktober 2026. Två förslag (12 och 14 okt) för en och samma händelse i
 * slagets färg, en vanlig post av samma slag på samma dagar att jämföra mot, ett förslag i en kalenders färg (20 okt) och ett förslag som delar dag med två
 * vanliga poster (26 okt) så att rutans etiketter måste rymmas.
 */
const PREL_IDAG = new Date(2026, 9, 5, 12);
const PREL_POSTER = [
  { id: "rep~1", date: "2026-10-12", title: "Rösta för rep", handelseId: "h-rep", preliminar: true, slag: 1, slagLabel: "Möte" },
  { id: "rep~2", date: "2026-10-14", title: "Rösta för rep", handelseId: "h-rep", preliminar: true, slag: 1, slagLabel: "Möte" },
  { id: "vanlig~1", date: "2026-10-12", title: "Styrelsemöte", handelseId: "h-sty", slag: 1, slagLabel: "Möte" },
  { id: "vanlig~2", date: "2026-10-14", title: "Lönekörning", handelseId: "h-lon", slag: 1, slagLabel: "Möte" },
  { id: "kal~1", date: "2026-10-20", title: "Resa med kusiner", handelseId: "h-resa", preliminar: true, kalender: { id: "resor", namn: "Resor", farg: 2 } },
  { id: "kal~vanlig", date: "2026-10-20", title: "Tandläkaren", handelseId: "h-tand", kalender: { id: "resor", namn: "Resor", farg: 2 } },
  { id: "tre~1", date: "2026-10-26", title: "Flytta kontoret", handelseId: "h-flytt", preliminar: true, slag: 2, slagLabel: "Deadline" },
  { id: "tre~2", date: "2026-10-26", title: "Betala hyran", handelseId: "h-hyra", slag: 2, slagLabel: "Deadline" },
  { id: "tre~3", date: "2026-10-26", title: "Skicka faktura", handelseId: "h-fakt", slag: 2, slagLabel: "Deadline" },
];
function KalenderPreliminarScen() {
  const { OpsView, OpsCalendar } = Ops;
  return (
    <Full>
      <OpsView>
        <OpsCalendar ariaLabel="Kalender" entries={PREL_POSTER} today={PREL_IDAG} monthsBack={0} monthsForward={1} onOppnaHandelse={(id) => { window.__oppnad = id; }} lagring={{ getItem: () => null, setItem: () => {} }} />
      </OpsView>
    </Full>
  );
}

/*
 * 0.38.0 (#194): "Ny händelse" öppen, och en app som byter vy ur `activeHref` som en riktig router. Appens vy visar vilken sida
 * den står på (`data-vy`), så provet kan mäta att klicket på en flik både stänger panelen och visar den nya vyn.
 */
function NavNyHandelseScen() {
  const [href, setHref] = useState("/");
  return (
    <Full
      aktivHref={href}
      onNavigate={(h, e) => {
        e.preventDefault();
        window.__gick.push(h);
        setHref(h);
      }}
      skapa={{ lage: "g3", sparaEtikett: "Spara", handelse: { form: HandelseForm } }}
    >
      <p data-vy={href} className="text-brod">Vy: {href}</p>
      {href === "/" ? <OppnaNyHandelse /> : null}
    </Full>
  );
}

/*
 * 0.37.0 (#179 F3): svaren på en händelse och inkorgens rad. Anna tittar; Bo har svarat Kommer inte, Cecilia inget.
 * `window.__svar` är vad knapparna skickade. Saknas `OpsSvar` (0.36.0) ritas en markör.
 */
window.__svar = [];
function SvarScen() {
  const { OpsView } = Ops;
  const [svar, setSvar] = useState([{ id: "bo", svar: "kommerInte" }]);
  if (!Ops.OpsSvar) return <Full><p data-saknas="OpsSvar">OpsSvar saknas</p></Full>;
  const svara = (/** @type {string} */ v) => {
    window.__svar.push(v);
    setSvar((nu) => [...nu.filter((x) => x.id !== "anna"), { id: "anna", svar: v }]);
  };
  return (
    <Full>
      <OpsView>
        <div className="flex flex-col gap-6">
          <Ops.OpsSvarsrad titel="Styrelsemöte" nar="Måndag 12 oktober, 18:00" onSvara={(v) => window.__svar.push(`rad:${v}`)} />
          <Ops.OpsSvar svar={svar} uid="anna" onSvara={svara} medlemmar={[{ uid: "anna", namn: "Anna Ek" }, { uid: "bo", namn: "Bo Lind" }, { uid: "cecilia", namn: "Cecilia Berg" }]} />
        </div>
      </OpsView>
    </Full>
  );
}

/*
 * 0.40.0 (#214): händelsepanelen. En app med Idag och Kalender i skalet, där en post med `handelseId` öppnar panelen. Idag har två flikar (Idag och
 * Kommande, tillståndet som ska finnas kvar efter Tillbaka) och tolv rader så att sidan rullar; kalendern är scenens `KAL_POSTER` med tre poster som är
 * händelser. Appens källa är `HANDELSE_VY`, och `rita` slår upp id:t ur den, som en app gör med sin egen källa. Saknas `OpsHandelsePanel` i den byggda
 * versionen (0.39.2) ritas en markör, och avsnitt 35 blir rött på det i stället för att sidan kastar. `window.__vy` är vilken vy appen står på.
 */
const HANDELSE_VY = {
  mote: { id: "mote", titel: "Styrelsemöte", datum: "2026-10-12", tid: "18:00", slutTid: "20:00", typ: { namn: "Möte", ikon: <Calendar size={16} />, slag: 1 }, status: "oppet", grupp: "Claes Philip Staiger AB", kalender: { namn: "Styrelsen", farg: 4 }, plats: "Kontoret, Visby", beskrivning: "Vi går igenom budgeten för fjärde kvartalet och beslutar om utdelningen. Handlingarna skickas ut en vecka före mötet, och den som inte kan komma ger sina synpunkter i förväg.", kravSvar: true },
  lon: { id: "lon", titel: "Löneutbetalning", datum: "2026-10-12", heldag: true, typ: { namn: "Deadline", ikon: <FileText size={16} />, slag: 2 }, status: "vantar", grupp: "Claes Philip Staiger AB" },
  tag: { id: "tag", titel: "Tåg till Malmö", datum: "2026-10-12", tid: "07:15", kalender: { namn: "Resor", farg: 2 }, status: "klart" },
  lang: { id: "lang", titel: "Konferens i Visby med en mycket lång rubrik som måste få bryta över flera rader på en smal skärm utan att klippas", datum: "2026-10-05", slutDatum: "2026-10-07", heldag: true, typ: { namn: "Resa", ikon: <FileText size={16} />, slag: 3 }, status: "oppet", plats: "Almedalsbiblioteket, Strandgatan 1, 621 56 Visby", beskrivning: "Ett långt ord som Sammanträdesprotokollsjusteringsförfarandet ska inte spränga kolumnen." },
};
const HANDELSE_RADER = [
  { id: "e-mote", title: "Styrelsemöte", daysLeft: 0, role: "Du", kind: "Möte", when: "Idag 18:00", slag: 1, slagLabel: "Möte", handelseId: "mote" },
  { id: "e-lon", title: "Löneutbetalning", daysLeft: 0, kind: "Deadline", when: "Idag", slag: 2, slagLabel: "Deadline", handelseId: "lon", atgard: <OpsButton variant="ghost" onClick={() => { window.__atgard = (window.__atgard ?? 0) + 1; }}>Markera</OpsButton>, details: <p>Tre löner.</p> },
  ...Array.from({ length: 12 }, (_, i) => ({ id: `u${i}`, title: `Uppgift nummer ${i + 1}`, daysLeft: i + 1, kind: "Uppgift", when: `Om ${i + 1} dagar`, slag: 3, slagLabel: "Uppgift", atgard: <OpsButton variant="ghost">Klar</OpsButton> })),
  // En händelse långt ner i listan: provet rullar dit, öppnar den och mäter att rullningen kommer tillbaka.
  { id: "e-tag", title: "Tåg till Malmö", daysLeft: 14, kind: "Resa", when: "Om 14 dagar", slag: 3, slagLabel: "Resa", handelseId: "tag" },
];
window.__atgard = 0;
function HandelseSvarSlot({ id }) {
  const [svar, setSvar] = useState([{ id: "bo", svar: "kommerInte" }]);
  const { OpsSvar } = Ops;
  if (!OpsSvar) return <p data-saknas="OpsSvar">OpsSvar saknas</p>;
  return <OpsSvar svar={svar} uid="anna" onSvara={(v) => setSvar((nu) => [...nu.filter((x) => x.id !== "anna"), { id: "anna", svar: v }])} medlemmar={[{ uid: "anna", namn: "Anna Ek" }, { uid: "bo", namn: "Bo Lind" }, { uid: "cecilia", namn: "Cecilia Berg" }]} />;
}
function HandelseScen() {
  const { OpsView, OpsCalendar, OpsHandelsePanel } = Ops;
  const [href, setHref] = useState("/");
  const [flik, setFlik] = useState("idag");
  window.__vy = href;
  // ⛔ 0.327.0 (lifehub.app#1346): statusen står som radens etikett och fäller inte längre ut något, så en rad har en utfällning bara när den har en
  // kort text att visa. Mötet och lönen får en, så att dagpanelen har rader som är både en länk och en utfällning att mäta (avsnittet om panelen).
  const DETALJER = { mote: <p>Handlingarna skickas ut en vecka före.</p>, lon: <p>Tre löner, betalas från företagskontot.</p> };
  const posterMedId = KAL_POSTER.map((p) => (HANDELSE_VY[p.id] ? { ...p, handelseId: p.id, ...(DETALJER[p.id] ? { details: DETALJER[p.id] } : {}) } : p));
  const panel = OpsHandelsePanel
    ? {
        rita: ({ id, onTillbaka }) => <OpsHandelsePanel handelse={HANDELSE_VY[id] ?? null} onTillbaka={onTillbaka} statusWords={{ oppet: "Öppet", vantar: "Väntar", klart: "Klart" }} svar={<HandelseSvarSlot id={id} />} />,
      }
    : undefined;
  return (
    <Full
      aktivHref={href}
      onNavigate={(h, e) => {
        e.preventDefault();
        setHref(h);
      }}
      handelsepanel={panel}
    >
      {OpsHandelsePanel ? null : <p data-saknas="OpsHandelsePanel">OpsHandelsePanel saknas</p>}
      {href === "/kalender" ? (
        <OpsView>
          <OpsCalendar ariaLabel="Kalender" entries={posterMedId} today={KAL_IDAG} kalendrar={KAL_KALENDRAR} statusWords={{ oppet: "Öppet", vantar: "Väntar", klart: "Klart" }} />
        </OpsView>
      ) : (
        <OpsView>
          <div role="tablist" className="mb-3 flex gap-2">
            {["idag", "kommande"].map((f) => (
              <button key={f} role="tab" type="button" aria-selected={flik === f} data-flik={f} onClick={() => setFlik(f)} className="min-h-11 rounded-base border border-line px-3 text-etikett aria-selected:bg-accent-faint">
                {f === "idag" ? "Idag" : "Kommande"}
              </button>
            ))}
          </div>
          <OpsEventList ariaLabel="Idag" events={flik === "idag" ? HANDELSE_RADER.slice(0, 8) : HANDELSE_RADER} actionHint="Bara uppgifter går att markera." />
        </OpsView>
      )}
    </Full>
  );
}

/*
 * 0.60.0 (#251, beslut 0003): tillägg på händelseytan. En provmodul "Datumomröstning" utan egen yta, med en sektion i panelen
 * (`handelse.sektion`) och en rad i plussets händelsedel (`handelse.atgard`), påslagen i gruppen g1. En andra modul har en sektion
 * men är AVSLAGEN, och dess komponent markerar om den ändå anropas. Ekonomi har en egen yta och står med i inställningslistan.
 * "tillagg" ritar panelen fristående i skalet, "tillagg-installning" gruppens inställningar med alla appar. Saknas `tillaggFor`
 * i den byggda versionen (0.59.0) ritas en markör, och avsnitt 40 blir rött på det i stället för att sidan kastar.
 */
function TillaggRostning({ handelse, grupp }) {
  const forslag = [
    { dag: "tis 13 okt, 18:00", roster: 4 },
    { dag: "ons 14 okt, 18:00", roster: 2 },
    { dag: "tor 15 okt, 17:30", roster: 5 },
  ];
  return (
    <div data-provtillagg="rostning" data-handelse={handelse.id} data-grupp={grupp.id} className="flex flex-col gap-1.5">
      {forslag.map((f) => (
        <div key={f.dag} className="flex min-h-11 items-center justify-between gap-3 rounded-base border border-line bg-raised px-3 text-etikett text-ink">
          <span>{f.dag}</span>
          <span className="text-meta text-ink-muted">{f.roster} röster</span>
        </div>
      ))}
    </div>
  );
}
function TillaggNyRostning() {
  return <OpsPanelRow icon={<CalendarDays size={18} />} label="Ny datumomröstning" accent onClick={() => { window.__nyRostning = (window.__nyRostning ?? 0) + 1; }} />;
}
function TillaggAvslagen() {
  window.__avslagenAnropad = true;
  return <p data-provtillagg="avslagen">Avslagen modul</p>;
}
const TILLAGG_MODULER = () =>
  Ops.validateModuler([
    {
      id: "omrostning",
      namn: { sv: "Datumomröstning", en: "Date poll" },
      nav: [], routes: [], samlingar: [], kallor: {}, skapar: [], hubb: null,
      tillagg: [
        { plats: "handelse.sektion", id: "rostning", etikett: { sv: "Omröstning", en: "Poll" }, komponent: TillaggRostning },
        { plats: "handelse.atgard", id: "ny", etikett: { sv: "Ny datumomröstning", en: "New date poll" }, komponent: TillaggNyRostning },
      ],
    },
    {
      id: "anteckningar",
      namn: { sv: "Anteckningar", en: "Notes" },
      nav: [], routes: [], samlingar: [], kallor: {}, skapar: [], hubb: null,
      tillagg: [{ plats: "handelse.sektion", id: "anteckning", etikett: { sv: "Anteckningar", en: "Notes" }, komponent: TillaggAvslagen }],
    },
    {
      id: "ekonomi",
      namn: { sv: "Ekonomi", en: "Finance" },
      nav: [{ href: "/ekonomi", label: "Ekonomi" }], routes: [], samlingar: [], kallor: {}, skapar: [],
      hubb: { ikon: <Wallet size={20} />, rutt: "/ekonomi", startsida: "oversikt", delar: [{ id: "oversikt", namn: { sv: "Översikt", en: "Overview" }, ikon: <LayoutGrid size={16} />, rutt: "/ekonomi/oversikt" }] },
    },
  ]);
function TillaggScen() {
  const { OpsHandelsePanel } = Ops;
  if (!Ops.tillaggFor) return <Full><p data-saknas="tillaggFor">tillaggFor saknas</p></Full>;
  const moduler = TILLAGG_MODULER();
  const grupp = { id: "g1", namn: { sv: "Claes Philip Staiger Konsulting och Förvaltning AB" }, moduler: ["ekonomi", "omrostning"] };
  return (
    <Full skapa={{ handelse: <p>Formulär</p>, lage: grupp.id, moduler, aktivGrupp: grupp }}>
      <OpsHandelsePanel handelse={{ ...HANDELSE_VY.mote, kravSvar: false }} onTillbaka={() => {}} statusWords={{ oppet: "Öppet" }} moduler={moduler} grupp={grupp} />
    </Full>
  );
}
function TillaggInstallningScen() {
  const { OpsView, OpsGruppFormular } = Ops;
  if (!Ops.tillaggFor) return <Full><p data-saknas="tillaggFor">tillaggFor saknas</p></Full>;
  const moduler = TILLAGG_MODULER();
  return (
    <Full>
      <OpsView>
        <OpsGruppFormular grupp={{ id: "g1", namn: { sv: "Claes Philip Staiger Konsulting och Förvaltning AB" }, moduler: ["ekonomi", "omrostning"] }} onSpara={async () => {}} moduler={{ valbara: Ops.valbaraModuler(moduler), farAndra: true }} />
      </OpsView>
    </Full>
  );
}

/*
 * 0.40.0 (#214): att ÄNDRA en händelse. Samma app som `handelse` men med pennan i panelen (`onRedigera`) och skalets redigeringsläge
 * (`skapa.handelse.redigera`). Appens källa är `REDIGERA_RADER`, en liten butik som formuläret skriver i och panelen läser ur, som en
 * app gör med sin databas. `?utanpenna=1` ritar panelen utan `onRedigera` (appen ger ingen penna till den som inte får ändra). Saknas
 * `onRedigera` i den byggda versionen (0.39.2) ritas ingen penna, och avsnitt 36 blir rött på det i stället för att sidan kastar.
 */
const REDIGERA_RADER = { mote: { id: "mote", rubrik: "Styrelsemöte", datum: "2026-10-12", tid: "18:00", slutTid: "20:00", text: "Vi går igenom budgeten.", typ: "mote", kalenderId: "styrelse", kravSvar: true } };
const REDIGERA_LYSSNARE = new Set();
function useRedigeraRader() {
  const [, tick] = useState(0);
  useEffect(() => {
    const l = () => tick((x) => x + 1);
    REDIGERA_LYSSNARE.add(l);
    return () => REDIGERA_LYSSNARE.delete(l);
  }, []);
  return REDIGERA_RADER;
}
window.__sparade = [];
function useRedigeraHandelse(id) {
  const rader = useRedigeraRader();
  const r = rader[id];
  return r ? { laddar: false, finns: true, typ: r.typ, kalenderId: r.kalenderId, kravSvar: r.kravSvar === true } : { laddar: false, finns: false };
}
function RedigeraForm(/** @type {any} */ p) {
  const rader = useRedigeraRader();
  const r = rader[p.redigera] ?? {};
  window.__redigeraProps = { redigera: p.redigera ?? null, typ: p.typ ?? null, kalender: p.kalender ?? null, kravSvar: p.kravSvar ?? null };
  const [rubrik, setRubrik] = useState(r.rubrik ?? "");
  const [datum, setDatum] = useState(r.datum ?? undefined);
  const [tid, setTid] = useState(r.tid ?? "");
  const [slutTid, setSlutTid] = useState(r.slutTid ?? "");
  return (
    <form
      id={p.formId}
      data-app-formular=""
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        REDIGERA_RADER[p.redigera] = { ...rader[p.redigera], rubrik, datum, tid, slutTid, typ: p.typ, kalenderId: p.kalender?.id, kravSvar: p.kravSvar };
        window.__sparade.push({ id: p.redigera, rubrik, kalenderId: p.kalender?.id, kravSvar: p.kravSvar });
        REDIGERA_LYSSNARE.forEach((l) => l());
        p.onKlar();
      }}
    >
      <OpsField label="Rubrik">
        <OpsInput value={rubrik} onChange={setRubrik} />
      </OpsField>
      <OpsField label="Datum">
        <OpsDatePicker value={datum} onChange={setDatum} />
      </OpsField>
      <div className="grid grid-cols-2 gap-3">
        <OpsField label="Från">
          <OpsTimePicker value={tid} onChange={setTid} />
        </OpsField>
        <OpsField label="Till">
          <OpsTimePicker value={slutTid} onChange={setSlutTid} />
        </OpsField>
      </div>
    </form>
  );
}
function RedigeraPanel({ id, onTillbaka }) {
  const { OpsHandelsePanel } = Ops;
  const oppna = Ops.useOppnaSkapa();
  const rader = useRedigeraRader();
  const r = rader[id];
  const utanPenna = new URLSearchParams(window.location.search).get("utanpenna") === "1";
  if (!OpsHandelsePanel) return <p data-saknas="OpsHandelsePanel">OpsHandelsePanel saknas</p>;
  return (
    <OpsHandelsePanel
      handelse={r ? { id, titel: r.rubrik, datum: r.datum, tid: r.tid || undefined, slutTid: r.slutTid || undefined, typ: { namn: "Möte", ikon: <Calendar size={16} />, slag: 1 }, status: "oppet", grupp: "Claes Philip Staiger AB", kalender: { namn: "Styrelsen", farg: 4 }, beskrivning: r.text } : null}
      onTillbaka={onTillbaka}
      statusWords={{ oppet: "Öppet" }}
      onRedigera={utanPenna ? undefined : () => oppna("handelse", { id })}
    />
  );
}
function HandelseRedigeraScen() {
  const kalendrar = {
    gruppens: [
      { id: "styrelse", namn: { sv: "Styrelsen" }, farg: 4, ikon: "kalender", ordning: 0, arkiverad: false, texter: {}, groupId: "g3", forvald: true, iFlodet: false },
      { id: "resor", namn: { sv: "Resor" }, farg: 2, ikon: "portfolj", ordning: 10, arkiverad: false, texter: {}, groupId: "g3", forvald: false, iFlodet: false },
    ],
    mina: [],
  };
  return (
    <Full
      skapa={{
        lage: "g3",
        sparaEtikett: "Spara",
        handelse: { form: RedigeraForm, katalog: "handelsetyper", kalendrar, redigera: useRedigeraHandelse },
        kataloger: [{ id: "handelsetyper", kategorier: [{ id: "mote", namn: { sv: "Möte" }, ordning: 0 }, { id: "deadline", namn: { sv: "Deadline" }, ordning: 1 }] }],
      }}
      handelsepanel={{ rita: ({ id, onTillbaka }) => <RedigeraPanel id={id} onTillbaka={onTillbaka} /> }}
    >
      <p data-vy="">Idag</p>
    </Full>
  );
}

/**
 * Inställningarna som lista och panel (0.69.0, #274), med LifeHubs sektioner. `vald` hålls här som appens adress skulle göra.
 * Saknas `OpsInstallningar` (en äldre dist) ritas en markör, och avsnitt 43 blir rött på rätt sak.
 */
function InstallningarScen() {
  const [vald, setVald] = useState(/** @type {string | null} */ (null));
  if (!Ops.OpsInstallningar) return <p data-saknas="OpsInstallningar">OpsInstallningar saknas</p>;
  const I = (/** @type {any} */ Komp) => <Komp size={20} />;
  const sektioner = [
    { id: "gruppen", ikon: I(Settings), rubrik: "Gruppen", beskrivning: "Namn, färg och ikon", innehall: <p className="m-0 text-brod">Gruppens namn</p> },
    { id: "medlemmar", ikon: I(Inbox), rubrik: "Medlemmar", beskrivning: "Vilka som är med och vad de får göra", antal: 4, innehall: <p className="m-0 text-brod">Fyra medlemmar</p> },
    { id: "kalendrar", ikon: I(Calendar), rubrik: "Kalendrar", beskrivning: "Kalendrar som visas i gruppens kalender", antal: 0, innehall: <p className="m-0 text-brod">Inga kalendrar</p> },
    {
      id: "handelsetyper",
      ikon: I(CalendarDays),
      rubrik: "Händelsetyper",
      beskrivning: "Orden och färgerna för gruppens händelser, med ikon för varje sort",
      antal: kategorier.length,
      innehall: <OpsKatalogInstallning kategorier={kategorier} ikoner={["wallet", "inbox"]} kanAndra onSpara={() => {}} onArkivera={() => {}} rubrik="Händelsetyper" groupId="cps-ab" />,
    },
    { id: "loggen", ikon: I(FileText), rubrik: "Ändringslogg", beskrivning: "Vem som ändrade vad, och när", innehall: <p className="m-0 text-brod">Loggen</p> },
  ];
  return (
    <div className="mx-auto w-full max-w-5xl px-4 pt-6 pb-6">
      <Ops.OpsInstallningar sektioner={sektioner} vald={vald} onValj={setVald} beskrivning="Gäller gruppen Claes Philip Staiger AB" />
    </div>
  );
}

function Skal({ children, extra = {} }) {
  const [aktiv] = useState("/");
  return (
    <OpsAppShell
      nav={nav}
      activeHref={aktiv}
      actions={<OpsIconLink href="/inkorg" icon={<Inbox size={IKON} />} label="Inkorg" badge={3} />}
      anvandare={<OpsIconLink avatar href="/profil" label="Min profil" icon={<OpsIdentity name="Claes Philip" seed="u1" size="md" />} />}
      skapa={{ handelse: <p>Formulär</p>, arende: <p>Ärende</p> }}
      meny={meny}
      {...extra}
    >
      {children}
    </OpsAppShell>
  );
}

/** Appens verkliga uppsättning (0.30.1): tema, inkorg med räknare, sök, fråga, avatar och en gruppväxlare med ett långt gruppnamn. */
const hubModuler = [
  { href: "/oversikt", label: "Översikt", icon: <LayoutGrid size={IKON} />, info: "3 saker att göra" },
  {
    href: "/ekonomi",
    label: "Ekonomi",
    icon: <Wallet size={IKON} />,
    badge: 2,
    info: { sv: "Skatten förfaller 12 oktober" },
    children: [
      { href: "/inkomster", label: "Inkomster", icon: <Wallet size={IKON} />, badge: 1, info: "Ny faktura i går" },
      { href: "/kostnader", label: "Kostnader", icon: <Inbox size={IKON} />, info: null },
      ...["Pension", "Skatt", "Moms", "Bokslut"].map((n) => ({ href: `/${n.toLowerCase()}`, label: n, icon: <Settings size={IKON} /> })),
    ],
  },
  { href: "/schema", label: "Schema", icon: <Calendar size={IKON} />, badge: 0, info: null },
  { href: "/cutover", label: "Cutover", icon: <Settings size={IKON} /> },
];
/*
 * 0.37.0 (#184): Ekonomi som EN modul med bolag-ops fjorton delar, registrerad med `defineModule`. Kastar den (en dist utan
 * `hubb`) blir svaret `null` och scenen ritar en markör.
 */
const EKONOMIDELAR = [
  ["oversikt", "Översikt"], ["inkomster", "Inkomster"], ["kostnader", "Kostnader"], ["abonnemang", "Abonnemang"], ["tillgangar", "Tillgångar"],
  ["pension", "Pension"], ["forsakringar", "Försäkringar"], ["liv", "Liv"], ["schema", "Schema"], ["cutover", "Cutover"],
  ["bolaget", "Bolaget"], ["kontakter", "Kontakter"], ["lankar", "Länkar"], ["jamforelse", "Jämförelse"],
];
const HUBBGRUPPER = { g3: ["ekonomi"], g2: [], g1: ["ekonomi", "bokning"] };
let hubbCache;
function hubbLage() {
  if (hubbCache !== undefined) return hubbCache;
  try {
    hubbCache = Ops.OpsGruppHubb && Ops.OpsModulSida
      ? Ops.validateModuler([
          {
            id: "ekonomi", namn: { sv: "Ekonomi" }, nav: [], routes: [], samlingar: [], kallor: {}, skapar: [],
            hubb: { ikon: <Wallet size={IKON} />, rutt: "/ekonomi", startsida: "oversikt", delar: EKONOMIDELAR.map(([id, sv]) => ({ id, namn: { sv }, ikon: <Settings size={16} />, rutt: `/ekonomi/${id}` })) },
          },
        ])
      : null;
  } catch {
    hubbCache = null;
  }
  return hubbCache;
}

/** Vart appen har navigerat: kortet är en riktig länk, och sidan får inte laddas om i provet. */
window.__gick = [];
const gaTill = (href, e) => {
  e.preventDefault();
  window.__gick.push(href);
};
const grupperLista = [
  { id: "g1", namn: { sv: "Claes Philip Staiger Konsulting och Förvaltning AB" }, medlemsantal: 2, roll: "agare" },
  { id: "g2", namn: { sv: "Testgruppen" }, medlemsantal: 3 },
  // CP:s egen grupp, den som märkets andra rad visar i hans bild (0.31.0). Kort nog att rymmas utan förkortning.
  { id: "g3", namn: { sv: "Claes Philip Staiger AB" }, medlemsantal: 1, roll: "agare" },
];

/** 0.32.0 (#180 G2): grupper med roll, färg, ikon, medlemsantal och avatarer, för gruppkortets mätning (avsnitt 23). Bara scenen "gruppkort" använder den. */
const g2Lista = [
  { id: "g1", namn: { sv: "Alfa AB" }, roll: "agare", farg: "3", medlemsantal: 6, avatarer: ["A", "B", "C", "D", "E", "F"].map((n) => ({ id: `u${n}`, namn: `${n} Person` })) },
  { id: "g2", namn: { sv: "Beta AB" }, roll: "medlem", medlemsantal: 2, avatarer: [{ id: "uA", namn: "A Person" }, { id: "uB", namn: "B Person" }] },
  { id: "g3", namn: { sv: "Gamma AB" }, roll: "admin", farg: "5", ikon: "hus", medlemsantal: 3 },
];

/*
 * 0.35.0 (#190): "ingen" är scenen där personen inte är med i någon grupp, det enda tillståndet utan aktiv grupp. Läget
 * "Alla mina grupper" finns inte längre, och en scen med grupper har alltid en aktiv.
 */
/** cllp/ops-framework#685, #727: fem påhittade grupper för gruppanelen (avsnitt 68, scenen heter kvar "gruppkolumn"). */
const kolumnGrupper = [
  { id: "g1", namn: { sv: "Alfa AB" }, roll: "agare", farg: "kulor:24" },
  { id: "g2", namn: { sv: "Bandet" }, roll: "medlem", farg: "kulor:200" },
  { id: "g3", namn: { sv: "Familjen" }, roll: "admin", farg: "kulor:120" },
  { id: "g4", namn: { sv: "Föreningen" }, roll: "medlem", farg: "kulor:280" },
  { id: "g5", namn: { sv: "Studiecirkeln" }, roll: "medlem", farg: "kulor:330" },
];
/** 0.39.1 (#497): `window.__manga` lägger till så många grupper att panelen måste rulla. Utan det finns ingen botten att nå. */
const manyaGrupper = (lista) => [...lista, ...Array.from({ length: window.__manga ?? 0 }, (_, i) => ({ id: `x${i}`, namn: { sv: `Extragrupp nummer ${i + 1}` }, medlemsantal: 2 }))];
const utanGrupp = () => window.__aktiv === "ingen";
const aktivIScenen = () => (utanGrupp() ? "" : window.__aktiv ?? "g1");

function Full({ children, aktivGrupp = undefined, utanMeny = false, skapa = { handelse: <p>Formulär</p> }, extraActions = null, moduler: skaletsModuler = hubModuler, onNavigate = undefined, aktivHref = "/", handelsepanel = undefined, talk = undefined, hubbar = undefined }) {
  const [infalld, setInfalld] = useState(false);
  const [aktiv, setAktiv] = useState(aktivGrupp ?? aktivIScenen());
  return (
    <OpsAppShell
      fasta={{ idag: { href: "/" }, kalender: { href: "/kalender" }, hub: { href: "/hub" } }}
      moduler={skaletsModuler}
      activeHref={aktivHref}
      onNavigate={onNavigate}
      actions={
        <>
          <OpsThemeToggle />
          <OpsIconLink href="/inkorg" icon={<Inbox size={IKON} />} label="Inkorg" badge={3} />
          {extraActions}
          <OpsIconLink href="/sok" icon={<Search size={IKON} />} label="Sök" />
          <OpsIconLink href="/fraga" icon={<Sparkles size={IKON} />} label="Fråga" />
        </>
      }
      anvandare={<OpsIconLink avatar href="/profil" label="Min profil" icon={<OpsIdentity name="Claes Philip" seed="u1" size="md" />} />}
      skapa={skapa}
      handelsepanel={handelsepanel}
      talk={talk}
      meny={utanMeny ? undefined : meny}
      grupper={{ lista: utanGrupp() ? [] : window.__skal === "gruppkort" ? g2Lista : window.__skal === "gruppkolumn" ? kolumnGrupper : manyaGrupper(grupperLista), aktiv, onValj: setAktiv, infalld, onInfalld: setInfalld, onSkapa: () => {}, onInfo: () => {}, onRedigera: () => {} }}
      hubbar={hubbar}
    >
      {children}
    </OpsAppShell>
  );
}

/*
 * 0.34.0 (#182): meddelanden. En samtalskälla mot minnesadaptern med gruppchatten, ett privat samtal med två olästa och
 * ett samtal Anna inte deltar i. Saknas samtalen i den byggda versionen (0.33.0) ritas en markör, och avsnitt 29 blir rött
 * på det i stället för att sidan kastar.
 */
const MEDLEMMAR_M = [
  { userId: "anna", namn: "Anna Ek", typ: "person", status: "aktiv" },
  { userId: "bo", namn: "Bo Lind", typ: "person", status: "aktiv" },
  { userId: "cecilia", namn: "Cecilia Berg", typ: "person", status: "aktiv" },
  { userId: "ops", namn: "Ops-agenten", typ: "agent", status: "aktiv" },
];
let samtalskallan = null;
async function byggSamtalskalla() {
  if (!Ops.createSamtalskalla) return null;
  let t = new Date(2026, 8, 30, 9, 0).getTime();
  // 0.68.0: trådarna slås på med `tradar`, som en app gör. Utan namnet har källan inga trådar (BÖR 1).
  const s = Ops.createSamtalskalla({ kalla: Ops.createMemorySource({}), klocka: () => (t += 60000), tradar: "tradar" });
  const g = await s.oppnaGrupp({ groupId: "g1", uid: "anna" });
  await s.skicka(g.id, { text: "Hej alla, styrelsemötet flyttas till fredag klockan tio.", av: "cecilia" });
  // 0.68.0 (lifehub.app#60): en tråd ur ett meddelande i gruppchatten, med svar från två, och ett meddelande utan tråd.
  // Saknas trådarna i den byggda versionen hoppas de över, och avsnitt 29 (e) blir rött på att märket saknas.
  if (typeof s.skickaITrad === "function") {
    const rot = await s.skicka(g.id, { text: "@Agent kan du sammanfatta budgeten för Q3 inför styrelsemötet?", av: "bo" });
    await s.skickaITrad(g.id, rot.id, { text: "Jag tittade i går, marginalen är tunn i september.", av: "cecilia" });
    await s.skickaITrad(g.id, rot.id, { text: "Tack, då tar vi den först på fredag.", av: "anna" });
    await s.skickaITrad(g.id, rot.id, { text: "Q3: intäkter 412 000, kostnader 389 000. Marginalen är 5,6 procent, lägst i september.", av: "ops" });
  }
  await s.skicka(g.id, { text: "Jag tar med kaffe.", av: "cecilia" });
  const p = await s.oppnaPrivat({ groupId: "g1", uid: "bo", annan: "anna" });
  await s.skicka(p.id, { text: "Hej Anna! Kan du titta på fakturan från Bokio innan fredag?", av: "bo" });
  await s.skicka(p.id, { text: "Absolut, jag gör det i eftermiddag.", av: "anna" });
  await s.skicka(p.id, { text: "Tack! Den ligger i inkorgen.", av: "bo" });
  await s.skicka(p.id, { text: "Och en sak till: momsen för augusti.", av: "bo" });
  // 0.39.1 (#497): `window.__manga` fyller samtalet så att loggen måste rulla, annars finns ingen botten att nå.
  for (let i = 0; i < (window.__manga ?? 0); i += 1) await s.skicka(p.id, { text: `Meddelande nummer ${i + 1} i ett långt samtal som måste rullas.`, av: i % 2 ? "bo" : "anna" });
  const annat = await s.oppnaPrivat({ groupId: "g1", uid: "bo", annan: "cecilia" });
  await s.skicka(annat.id, { text: "Det här får Anna aldrig se.", av: "bo" });
  return s;
}
function MeddelandeScen() {
  const [kalla, setKalla] = useState(samtalskallan);
  const [olasta, setOlasta] = useState(0);
  const [valt, setValt] = useState(null);
  // 0.63.0 (#263): läget "nytt" ligger i appens state, som LifeHub har det i adressen. Plussets rad leder hit.
  const [nytt, setNytt] = useState(false);
  // 0.68.0: vald tråd i appens state, som LifeHub har den i adressen (`?trad=`).
  const [trad, setTrad] = useState(null);
  if (!Ops.OpsMeddelanden) return <Full><p data-saknas="OpsMeddelanden">OpsMeddelanden saknas</p></Full>;
  if (!kalla) {
    byggSamtalskalla().then((k) => {
      samtalskallan = k;
      setKalla(k);
    });
  }
  return (
    <Full
      extraActions={<Ops.OpsMeddelandeLank href="/meddelanden" olasta={olasta} />}
      skapa={{
        handelse: <p>Formulär</p>,
        lage: "g1",
        nyttMeddelande: () => {
          setValt(null);
          setNytt(true);
        },
      }}
    >
      {kalla ? (
        <Ops.OpsMeddelanden
          kalla={kalla}
          uid="anna"
          groupId="g1"
          gruppNamn="Claes Philip Staiger Konsulting och Förvaltning AB"
          medlemmar={MEDLEMMAR_M}
          onOlasta={setOlasta}
          valt={valt}
          nytt={nytt}
          onValj={(id, val) => {
            setNytt(Boolean(val?.nytt));
            setValt(id);
            setTrad(null);
          }}
          valtTrad={trad}
          onValjTrad={setTrad}
        />
      ) : (
        <p>Laddar</p>
      )}
    </Full>
  );
}

/*
 * Chattens nattskiva (#273 och chattanalysen), avsnitt 29g. En egen scen och inte `meddelanden`, så att avsnitt 29 till 29f mäter
 * samma sak som förut. `window.__aktiv` väljer samtalet: "agent", "grupp" eller "privat". Varje del sås bara när den byggda
 * versionen har den, så att samma avsnitt kan köras mot en äldre dist och bli rött på rätt sak i stället för att sidan kastar.
 */
const MEDLEMMAR_C = [
  { userId: "anna", namn: "Anna Ek", typ: "person", status: "aktiv" },
  { userId: "bo", namn: "Bo Lind", typ: "person", status: "aktiv" },
  { userId: "cecilia", namn: "Cecilia Berg", typ: "person", status: "aktiv" },
  { userId: "ops", namn: "Ops-agenten", typ: "agent", status: "aktiv" },
];
async function byggChattkalla() {
  if (!Ops.createSamtalskalla) return null;
  let t = new Date(2026, 9, 6, 9, 0).getTime();
  const kalla = Ops.createMemorySource({});
  // Varje nyckel som den byggda versionen känner till. En äldre version kastar inte på en okänd nyckel, den ignorerar den.
  const s = Ops.createSamtalskalla({ kalla, klocka: () => (t += 60000), tradar: "tradar", status: "status", reaktioner: "reaktioner", omnamnanden: true, citat: true, fasta: "fasta" });
  const ids = {};
  const a = await s.oppnaPrivat({ groupId: "g1", uid: "anna", annan: "ops", slag: "agent" });
  ids.agent = a.id;
  await s.skicka(a.id, { text: "Vilka fakturor är obetalda?", av: "anna" });
  // Agentens svar skrivs av servern; här förbi källan, som appens Admin SDK.
  await kalla.create(`samtal/${a.id}/meddelanden`, {
    text: "**Två fakturor** är obetalda:\n- *Bokio*, 1 250 kr, förföll 2026-10-01\n- Telia, 499 kr, förfaller i morgon\n\nSe https://exempel.se/fakturor för detaljer.",
    av: "ops",
    tid: (t += 60000),
  });
  await s.skicka(a.id, { text: "Tack. Kan du påminna mig på fredag?", av: "anna" });
  if (typeof s.prenumereraStatus === "function") await kalla.create(`samtal/${a.id}/status`, { id: "agent", lage: "tanker", sedan: Date.now() });
  const g = await s.oppnaGrupp({ groupId: "g1", uid: "anna" });
  ids.grupp = g.id;
  await s.skicka(g.id, { text: "Hej alla, styrelsemötet flyttas till **fredag** klockan tio.", av: "cecilia" });
  const g2 = await s.skicka(g.id, { text: "Bra, då hinner jag läsa protokollet.", av: "bo" });
  // (3) Reaktioner: två på Bos meddelande (en av dem Annas egen) och en på Cecilias.
  if (typeof s.reagera === "function") {
    const gm = (await s.meddelanden(g.id))[0];
    await s.reagera(g.id, { mid: g2.id, kod: "tumme", av: "cecilia" });
    await s.reagera(g.id, { mid: g2.id, kod: "tumme", av: "anna" });
    await s.reagera(g.id, { mid: g2.id, kod: "hjarta", av: "cecilia" });
    await s.reagera(g.id, { mid: gm.id, kod: "bock", av: "bo" });
  }
  // (6) Fästa: Cecilias meddelande om styrelsemötet.
  if (typeof s.fast === "function") await s.fast(g.id, { mid: (await s.meddelanden(g.id))[0].id, av: "bo" });
  // (7) En länk till en av appens poster, som appens uppslag nedan känner igen.
  await s.skicka(g.id, { text: "Momsen ligger här: https://app.exempel.se/arenden/464", av: "cecilia" });
  const p = await s.oppnaPrivat({ groupId: "g1", uid: "bo", annan: "anna" });
  ids.privat = p.id;
  await s.skicka(p.id, { text: "Hej Anna! Kan du titta på **fakturan** från Bokio innan fredag?", av: "bo" });
  await s.skicka(p.id, { text: "Absolut, jag gör det i eftermiddag.", av: "anna" });
  // (2) Ett långt samtal: 120 olästa från Cecilia, så att "Visa äldre" och "50+" har något att visa.
  const lang = await s.oppnaPrivat({ groupId: "g1", uid: "cecilia", annan: "anna" });
  ids.aldre = lang.id;
  for (let i = 1; i <= 120; i += 1) await s.skicka(lang.id, { text: `Avstämning ${i}: ${i % 3 ? "kvitton och fakturor" : "momsen för augusti, med en längre rad som bryts"}`, av: "cecilia" });
  ids.ingen = null;
  return { s, ids };
}
// (7) Appens uppslag: bara /arenden/<nr> är en post. Ramverket känner inga posttyper.
const POSTKORT_C = {
  slaUpp: async (url) => {
    const m = url.match(/^https:\/\/app\.exempel\.se\/arenden\/(\d+)$/);
    return m ? { titel: `Moms augusti (#${m[1]})`, undertitel: "Ärende, öppet", ikon: <FileText size={18} /> } : null;
  },
};
// (8) Röstinmatningen: en inspelare utan mikrofon och appens transkribering, som i ett prov. Ramverket känner ingen tjänst.
const INSPELARE_C = {
  starta: async () => {},
  stoppa: async () => ({ blob: new Blob(["ljud"], { type: "audio/webm" }), mimeType: "audio/webm", sekunder: 3 }),
  kasta: () => {},
  niva: () => 0.4,
};
const TRANSKRIBERA_C = async () => {
  await new Promise((r) => setTimeout(r, 150));
  return "Påminn mig om momsen på fredag";
};
let chattkallan = null;
function ChattNattScen() {
  const [k, setK] = useState(chattkallan);
  if (!Ops.OpsMeddelanden) return <Full><p data-saknas="OpsMeddelanden">OpsMeddelanden saknas</p></Full>;
  if (!k) {
    byggChattkalla().then((x) => {
      chattkallan = x;
      setK(x);
    });
  }
  const valt = k ? (window.__aktiv === "ingen" ? null : k.ids[window.__aktiv ?? "agent"] ?? k.ids.agent) : null;
  return (
    <Full>
      {k ? <Ops.OpsMeddelanden kalla={k.s} uid="anna" groupId="g1" gruppNamn="Claes Philip Staiger AB" medlemmar={MEDLEMMAR_C} valt={valt} onValj={() => {}} postkort={POSTKORT_C} onTranscribe={TRANSKRIBERA_C} inspelare={INSPELARE_C} /> : <p>Laddar</p>}
    </Full>
  );
}

/*
 * 0.77.0, #292: ett privat samtal med en bilaga, och pluset påslaget av källans `bilagor`. Egen scen, så att 29g (8) fortfarande
 * mäter att pluset är borta när källan inte har bilagor.
 */
function provbild() {
  const c = document.createElement("canvas");
  c.width = 320;
  c.height = 180;
  const g = c.getContext("2d");
  g.fillStyle = "#1d4e89";
  g.fillRect(0, 0, 320, 180);
  g.fillStyle = "#ffffff";
  g.font = "28px sans-serif";
  g.fillText("Kvitto", 24, 100);
  const dataUrl = c.toDataURL("image/jpeg", 0.8);
  return { dataUrl, namn: "kvitto.jpg", typ: "image/jpeg", tecken: dataUrl.length, bredd: 320, hojd: 180 };
}
let bilagekallan = null;
let chattinfokallan = null;
function ChattBilagaScen() {
  const [k, setK] = useState(bilagekallan);
  if (!Ops.OpsMeddelanden) return <Full><p data-saknas="OpsMeddelanden">OpsMeddelanden saknas</p></Full>;
  if (!k) {
    (async () => {
      let t = new Date(2026, 9, 6, 9, 0).getTime();
      const kalla = Ops.createMemorySource({});
      const s = Ops.createSamtalskalla({ kalla, klocka: () => (t += 60000), bilagor: true, bilagaSamling: "bilagor" });
      const p = await s.oppnaPrivat({ groupId: "g1", uid: "bo", annan: "anna" });
      await s.skicka(p.id, { text: "Kvittot från bokhandeln.", av: "bo", bilaga: provbild() });
      const x = { s, id: p.id };
      bilagekallan = x;
      setK(x);
    })();
  }
  return (
    <Full>
      {k ? <Ops.OpsMeddelanden kalla={k.s} uid="anna" groupId="g1" gruppNamn="Claes Philip Staiger AB" medlemmar={MEDLEMMAR_C} valt={k.id} onValj={() => {}} /> : <p>Laddar</p>}
    </Full>
  );
}

/*
 * 0.80.0, #301: huvudet med Mejl, Tysta, Sök och Chattinfo, och panelen med bild och dokument.
 * Egen scen, så att 29g (9) fortfarande mäter bilagan utan panelen.
 */
function ChattinfoScen() {
  const [k, setK] = useState(chattinfokallan);
  if (!Ops.OpsSamtal) return <Full><p data-saknas="OpsSamtal">OpsSamtal saknas</p></Full>;
  if (!k) {
    (async () => {
      let t = new Date(2026, 9, 6, 9, 0).getTime();
      const kalla = Ops.createMemorySource({});
      const s = Ops.createSamtalskalla({ kalla, klocka: () => (t += 60000), bilagor: true, bilagaSamling: "bilagor", tyst: "tyst" });
      const p = await s.oppnaPrivat({ groupId: "g1", uid: "bo", annan: "anna" });
      // Granskningen av PR 307: en bilaga i 0.77.0-form, hela filen på meddelandet och inget eget dokument. Den ska synas i
      // bubblan och i Bilder.
      await kalla.create(`samtal/${p.id}/meddelanden`, { text: "Från i somras.", av: "anna", tid: (t += 60000), bilaga: { ...provbild(), namn: "kvitto-juni.jpg" } });
      const bild = provbild();
      const pdf = "data:application/pdf;base64,JVBERi0xLjQK";
      await s.skicka(p.id, { text: "Kartan: https://example.com/karta", av: "bo", bilaga: bild });
      await s.skicka(p.id, { text: "", av: "bo", bilaga: { dataUrl: pdf, namn: "avtal.pdf", typ: "application/pdf", tecken: pdf.length } });
      const x = { s, samtal: p };
      chattinfokallan = x;
      setK(x);
    })();
  }
  const namnFor = (uid) => MEDLEMMAR_C.find((m) => m.userId === uid)?.namn ?? uid;
  return (
    <Full>
      {k ? <Ops.OpsSamtal kalla={k.s} uid="anna" samtal={k.samtal} rubrik="Bo Lind" namnFor={namnFor} medlemmar={MEDLEMMAR_C} mejl="bo@example.com" /> : <p>Laddar</p>}
    </Full>
  );
}

/*
 * Sök och ⋮ Mer i varje samtal på telefon (cllp/lifehub.app#1742, avsnitt 70). `window.__aktiv` väljer "grupp", "privat" eller "trad". Namnen är långa, så att
 * raden prövas när de inte får plats, och samtalet har både mejladress och tystning, så att menyn bär allt som rubrikraden har på dator.
 */
const MEDLEMMAR_MER = [MEDLEMMAR_C[0], { userId: "bo", namn: "Bo Alexander Lindström-Wahlenberg Konstantinopoulou", typ: "person", status: "aktiv" }];
let samtalsmer = null;
function ChattMerScen() {
  const [k, setK] = useState(samtalsmer);
  if (!k) {
    (async () => {
      let t = new Date(2026, 9, 6, 9, 0).getTime();
      const s = Ops.createSamtalskalla({ kalla: Ops.createMemorySource({}), klocka: () => (t += 60000), tradar: "tradar", tyst: "tyst" });
      const g = await s.oppnaGrupp({ groupId: "g1", uid: "anna" });
      const rot = await s.skicka(g.id, { text: "Vem bokar lokalen till föreningens årsmöte i november?", av: "bo" });
      await s.skickaITrad(g.id, rot.id, { text: "Jag kollar i dag.", av: "anna" });
      await s.skicka(g.id, { text: "Då tar jag kallelsen.", av: "anna" });
      const p = await s.oppnaPrivat({ groupId: "g1", uid: "anna", annan: "bo" });
      await s.skicka(p.id, { text: "Ska vi ta lunch på torsdag?", av: "bo" });
      await s.skicka(p.id, { text: "Gärna, klockan tolv.", av: "anna" });
      samtalsmer = { s, grupp: g.id, privat: p.id, trad: rot.id };
      setK(samtalsmer);
    })();
  }
  const aktiv = window.__aktiv ?? "grupp";
  return (
    <Full>
      {k ? (
        <Ops.OpsMeddelanden
          kalla={k.s}
          uid="anna"
          groupId="g1"
          gruppNamn="Claes Philip Staiger Konsulting och Förvaltning AB"
          medlemmar={MEDLEMMAR_MER}
          valt={aktiv === "privat" ? k.privat : k.grupp}
          valtTrad={aktiv === "trad" ? k.trad : null}
          onValjTrad={() => {}}
          onValj={() => {}}
          mejl="samtal@example.com"
        />
      ) : (
        <p>Laddar</p>
      )}
    </Full>
  );
}

/*
 * Chatten i sidled (cllp/lifehub.app#734, avsnitt 63). CP 2026-11-09 från sin iPhone: "Den bussar och scrollar i sidled. Man vill
 * inte scrolla chatten i sidled." En egen scen med det innehåll som kan göra en rad bredare än skärmen: en lång adress utan
 * mellanrum, ett långt ord, en markdowntabell, ett kodblock och inline-kod med en lång rad, en bred bild, en fil med långt namn,
 * ett citat av ett långt meddelande, reaktioner, en omröstning med långa alternativ, ett omnämnande, en tråd, avdelaren "Nytt sedan
 * sist" och långa avsändarnamn (ett av dem utan mellanrum). Både egna och andras meddelanden, eftersom de står i var sin kant.
 * `window.__aktiv` väljer vyn: "grupp", "privat" eller "trad" (tråden i gruppchatten). Varje fientlig rad bär sitt slag i texten
 * (`[sidled:<slag>]`) eller i bilagans namn, så att vakten kan räkna att den ritades (golvet).
 */
const MEDLEMMAR_S = [
  { userId: "anna", namn: "Anna Ek", typ: "person", status: "aktiv" },
  { userId: "max", namn: "Maximiliana Theodora Wilhelmina Konstantinopoulou-Bergström-Wahlenberg", typ: "person", status: "aktiv" },
  { userId: "bart", namn: "Bartholomeusvonundzuhohenstaufenbergsklinikensdirektörsassistent", typ: "person", status: "aktiv" },
  { userId: "ops", namn: "Ops-agenten", typ: "agent", status: "aktiv" },
];
const SIDLED_URL = `https://app.exempel.se/bibliotek/dokument/2026/oktober/styrelseprotokoll-fredag-klockan-tio-reviderad-version-tre-slutgiltig.pdf?token=${"a1b2c3d4e5f6".repeat(4)}`;
const SIDLED_GASTNAMN = "Gästföreläsarenfrånhohenstaufenbergsklinikensforskningsavdelning";
const SIDLED_ORD = "Styrelsemötesprotokollsjusteringsförfarandeanvisningarnasunderbilagorsförteckningsversion";
const SIDLED_TEXTER = {
  url: (eget) => `[sidled:url${eget ? "-eget" : ""}] Protokollet: ${SIDLED_URL}`,
  ord: (eget) => `[sidled:ord${eget ? "-eget" : ""}] ${SIDLED_ORD}`,
  tabell: () => `[sidled:tabell]\n| Post | Belopp |\n|---|---|\n| Intäkter_tredje_kvartalet_enligt_huvudboken_utan_mellanslag | 412000 |\n| Kostnader | 389000 |`,
  kod: () => "[sidled:kod]\n```\nconst svar=await fetch('https://api.exempel.se/v1/samtal/g1/meddelanden?sortBy=tid&direction=desc&limit=500&token=0123456789abcdef0123456789abcdef');\n```",
  inlinekod: () => "[sidled:inlinekod] Kör `npx--yes--firebase-tools@14--deploy--only--firestore:rules--project--operations-hub-ee63f` först.",
  omnamnande: () => "[sidled:omnamnande] @Maximiliana Theodora Wilhelmina Konstantinopoulou-Bergström-Wahlenberg kan du titta på det här?",
};
function sidledBild() {
  const c = document.createElement("canvas");
  c.width = 2400;
  c.height = 300;
  const g = c.getContext("2d");
  g.fillStyle = "#1d4e89";
  g.fillRect(0, 0, 2400, 300);
  g.fillStyle = "#ffffff";
  g.font = "48px sans-serif";
  g.fillText("Panorama 2400 x 300", 40, 170);
  const dataUrl = c.toDataURL("image/jpeg", 0.6);
  return { dataUrl, namn: "sidled-bild-panorama.jpg", typ: "image/jpeg", tecken: dataUrl.length, bredd: 2400, hojd: 300 };
}
function sidledPdf() {
  const dataUrl = "data:application/pdf;base64,JVBERi0xLjQK";
  return { dataUrl, namn: "sidled-fil-styrelseprotokoll_fredag_klockan_tio_reviderad_version_tre_slutgiltig_signerad.pdf", typ: "application/pdf", tecken: dataUrl.length };
}
async function byggSidledkalla() {
  if (!Ops.createSamtalskalla) return null;
  let t = new Date(2026, 9, 6, 9, 0).getTime();
  const kalla = Ops.createMemorySource({});
  const s = Ops.createSamtalskalla({ kalla, klocka: () => (t += 60000), tradar: "tradar", reaktioner: "reaktioner", omnamnanden: true, citat: true, bilagor: true, bilagaSamling: "bilagor", omrostningsval: "omrostningsval", omrostningsroster: "omrostningsroster" });
  // Alla fientliga slag i ett samtal, från andra och från en själv.
  const fyll = async (sid, { medTrad }) => {
    const url = await s.skicka(sid, { text: SIDLED_TEXTER.url(false), av: "max" });
    await s.skicka(sid, { text: SIDLED_TEXTER.ord(false), av: "bart" });
    // Läsmärket står här, så att "Nytt sedan sist" står före nästa meddelande från någon annan.
    await s.markeraLast(sid, "anna", t);
    const tabell = await s.skicka(sid, { text: SIDLED_TEXTER.tabell(), av: "max" });
    const kod = await s.skicka(sid, { text: SIDLED_TEXTER.kod(), av: "bart" });
    await s.skicka(sid, { text: SIDLED_TEXTER.inlinekod(), av: "max" });
    await s.skicka(sid, { text: SIDLED_TEXTER.omnamnande(), av: "bart", namner: ["max"] });
    await s.skicka(sid, { text: SIDLED_TEXTER.url(true), av: "anna" });
    await s.skicka(sid, { text: SIDLED_TEXTER.ord(true), av: "anna" });
    await s.skicka(sid, { text: "[sidled:bild]", av: "max", bilaga: sidledBild() });
    await s.skicka(sid, { text: "[sidled:fil]", av: "bart", bilaga: sidledPdf() });
    await s.skicka(sid, { text: "[sidled:bild-eget]", av: "anna", bilaga: sidledBild() });
    await s.skicka(sid, { text: `[sidled:citat] Svar på den långa adressen ${SIDLED_ORD}`, av: "bart", svarPa: url.id });
    await s.reagera(sid, { mid: tabell.id, kod: "tumme", av: "anna" });
    await s.reagera(sid, { mid: tabell.id, kod: "hjarta", av: "bart" });
    await s.reagera(sid, { mid: kod.id, kod: "bock", av: "max" });
    await s.skickaOmrostning(sid, {
      fraga: `[sidled:omrostning] ${SIDLED_ORD}?`,
      alternativ: [`${SIDLED_ORD}Fredagförmiddag`, "Lördag", "https://exempel.se/ett-mycket-langt-alternativ-utan-mellanrum-som-inte-far-bryta-ut-ur-kortet"],
      av: "max",
    });
    if (medTrad) {
      // (0.212.1, granskningen av PR 567) En gäst med ett långt namn utan mellanrum: namnraden bryts, märket "Gäst" ska stå på en rad. Gästens
      // meddelande skrivs av servern med namnet på meddelandet (`avNamn`), här förbi källan.
      await kalla.create(`samtal/${sid}/meddelanden`, { text: SIDLED_TEXTER.ord(false).replace("[sidled:ord]", "[sidled:gast]"), av: `g_${"a1".repeat(20)}`, avNamn: SIDLED_GASTNAMN, tid: (t += 60000) });
      // Tråden: roten och svaren är också fientliga.
      const rot = await s.skicka(sid, { text: `[sidled:tradrot] ${SIDLED_URL}`, av: "bart" });
      await s.skickaITrad(sid, rot.id, { text: SIDLED_TEXTER.url(false), av: "max" });
      await s.skickaITrad(sid, rot.id, { text: SIDLED_TEXTER.kod(), av: "bart" });
      await s.skickaITrad(sid, rot.id, { text: SIDLED_TEXTER.ord(true), av: "anna" });
      await s.skickaITrad(sid, rot.id, { text: SIDLED_TEXTER.tabell(), av: "max" });
      return rot.id;
    }
    return null;
  };
  const g = await s.oppnaGrupp({ groupId: "g1", uid: "anna" });
  const rot = await fyll(g.id, { medTrad: true });
  const p = await s.oppnaPrivat({ groupId: "g1", uid: "max", annan: "anna" });
  await fyll(p.id, { medTrad: false });
  return { s, ids: { grupp: g.id, privat: p.id, trad: g.id }, rot };
}
/*
 * Gästens chatt (0.212.1, granskningen av PR 567): samma `Meddelanderader` i en egen logg (`OpsGastChatt`), med samma fientliga innehåll som
 * gästen kan få se: avsändaren är ett namn, en bilaga sägs med sitt namn, och citatet följer med meddelandet.
 */
function ChattSidledGastScen() {
  if (!Ops.OpsGastChatt) return <p data-saknas="OpsGastChatt">OpsGastChatt saknas</p>;
  let t = new Date(2026, 9, 6, 9, 0).getTime();
  const rad = (text, namn, extra = {}) => ({ id: `s${(t += 60000)}`, av: { namn }, text, tid: t, ...extra });
  const max = MEDLEMMAR_S[1].namn;
  const bart = MEDLEMMAR_S[2].namn;
  const url = rad(SIDLED_TEXTER.url(false), max);
  const meddelanden = [
    url,
    rad(SIDLED_TEXTER.ord(false), bart),
    rad(SIDLED_TEXTER.tabell(), max),
    rad(SIDLED_TEXTER.kod(), bart),
    rad(SIDLED_TEXTER.inlinekod(), max),
    rad(SIDLED_TEXTER.url(true), SIDLED_GASTNAMN, { egen: true, gast: true }),
    rad(SIDLED_TEXTER.ord(true), SIDLED_GASTNAMN, { egen: true, gast: true }),
    rad(SIDLED_TEXTER.ord(false).replace("[sidled:ord]", "[sidled:gast]"), SIDLED_GASTNAMN, { gast: true }),
    rad("[sidled:fil]", bart, { bilaga: { namn: sidledPdf().namn, typ: "application/pdf" } }),
    rad(`[sidled:citat] Svar på den långa adressen ${SIDLED_ORD}`, bart, { svarPa: { id: url.id, namn: max, text: url.text } }),
  ];
  return (
    <div className="flex h-dvh min-w-0 flex-col px-3">
      <Ops.OpsGastChatt fyll meddelanden={meddelanden} onSkriv={async () => {}} gruppnamn="Claes Philip Staiger AB" />
    </div>
  );
}
let sidledkallan = null;
function ChattSidledScen() {
  const [k, setK] = useState(sidledkallan);
  if (!Ops.OpsMeddelanden) return <Full><p data-saknas="OpsMeddelanden">OpsMeddelanden saknas</p></Full>;
  if (!k) {
    byggSidledkalla().then((x) => {
      sidledkallan = x;
      setK(x);
    });
  }
  const aktiv = window.__aktiv ?? "grupp";
  const valt = k ? k.ids[aktiv] ?? k.ids.grupp : null;
  return (
    <Full>
      {k ? <Ops.OpsMeddelanden kalla={k.s} uid="anna" groupId="g1" gruppNamn="Claes Philip Staiger Konsulting och Förvaltning AB" medlemmar={MEDLEMMAR_S} valt={valt} onValj={() => {}} valtTrad={aktiv === "trad" ? k.rot : null} onValjTrad={() => {}} /> : <p>Laddar</p>}
    </Full>
  );
}

/*
 * 0.68.0: en grupp UTAN sådd gruppchatt. CP 2026-10-06, i sin grupp med en medlem och agenten: "Hur skriver jag ett
 * meddelande till hela gruppen?" Bara agentsamtalet finns, som i hans grupp. Avsnitt 29f. Gruppen är g3 ur `grupperLista`,
 * vald i sidopanelen, så att panelen och chatten heter samma sak (omgranskningen av PR 268, A6).
 */
function MeddelandeNyGruppScen() {
  const [kalla, setKalla] = useState(null);
  const [valt, setValt] = useState(null);
  const [nytt, setNytt] = useState(false);
  if (!Ops.OpsMeddelanden || !Ops.createSamtalskalla) return <Full><p data-saknas="OpsMeddelanden">OpsMeddelanden saknas</p></Full>;
  if (!kalla) {
    (async () => {
      let t = new Date(2026, 9, 6, 9, 0).getTime();
      const k = Ops.createSamtalskalla({ kalla: Ops.createMemorySource({}), klocka: () => (t += 60000) });
      const a = await k.oppnaPrivat({ groupId: "g3", uid: "cp", annan: "ops", slag: "agent" });
      await k.skicka(a.id, { text: "Vilka fakturor är obetalda?", av: "cp" });
      setKalla(k);
    })();
  }
  return (
    <Full aktivGrupp="g3">
      {kalla ? (
        <Ops.OpsMeddelanden
          kalla={kalla}
          uid="cp"
          groupId="g3"
          gruppNamn={grupperLista.find((g) => g.id === "g3").namn.sv}
          medlemmar={[
            { userId: "cp", namn: "Claes Philip", typ: "person", status: "aktiv" },
            { userId: "ops", namn: "Ops-agenten", typ: "agent", status: "aktiv" },
          ]}
          valt={valt}
          nytt={nytt}
          onValj={(id, val) => {
            setNytt(Boolean(val?.nytt));
            setValt(id);
          }}
        />
      ) : (
        <p>Laddar</p>
      )}
    </Full>
  );
}

/** 0.31.0: ett formulär i en OpsModal med typlista, datum och tid, som "Ny händelse". */
function ModalForm() {
  const [typ, setTyp] = useState(undefined);
  const [datum, setDatum] = useState(undefined);
  const [tid, setTid] = useState(undefined);
  return (
    <OpsModal open onOpenChange={() => {}} title="Ny händelse" footer={<OpsButton>Spara</OpsButton>}>
      <div className="flex flex-col gap-3 pb-4">
        <OpsField label="Typ">
          <OpsSelect ariaLabel="Typ" value={typ} onChange={setTyp} options={["Möte", "Deadline", "Påminnelse", "Resa"].map((n) => ({ value: n.toLowerCase(), label: n }))} />
        </OpsField>
        <OpsField label="Datum">
          <OpsDatePicker value={datum} onChange={setDatum} />
        </OpsField>
        <OpsField label="Tid">
          <OpsTimePicker value={tid} onChange={setTid} />
        </OpsField>
        <output data-varde="">{JSON.stringify({ typ, datum, tid })}</output>
      </div>
    </OpsModal>
  );
}

/** 0.31.0: som "Nytt ärende" i CP:s skärmbild: rubrik, ett val med fyra kort och en beskrivning. */
function SkapaForm({ groupId, formId }) {
  const [sort, setSort] = useState("arende");
  return (
    <form id={formId} className="flex flex-col gap-3" onSubmit={(e) => e.preventDefault()}>
      <p data-grupp="">{`groupId=${groupId}`}</p>
      <OpsField label="Rubrik">
        <OpsInput value="" onChange={() => {}} placeholder="Vad gäller det?" />
      </OpsField>
      <OpsRadioGroup
        ariaLabel="Vad gäller det"
        value={sort}
        onChange={setSort}
        options={[
          { value: "arende", label: "Ärende", hint: "Något som ska göras." },
          { value: "kvitto", label: "Kvitto", hint: "Ett underlag till bokföringen." },
          { value: "fraga", label: "Fråga", hint: "Något du vill ha svar på." },
          { value: "ovrigt", label: "Övrigt", hint: "Allt annat." },
        ]}
      />
      <OpsField label="Beskrivning">
        <textarea data-beskrivning="" rows={4} className="w-full rounded-md border border-line bg-canvas p-2" aria-label="Beskrivning" />
      </OpsField>
    </form>
  );
}
const skapaProp = () => ({
  handelse: { form: SkapaForm, katalog: null },
  lage: aktivIScenen() || null,
  sparaEtikett: "Skicka in",
  skapaISektioner: [{ id: "kalendrar", rubrik: "Mina kalendrar", poster: [{ id: "k1", namn: "Semester" }, { id: "k2", namn: "Jobb" }] }],
});

/** 0.31.0: en sida med ett urval av primitiverna, för mätningen (check-skalyta avsnitt 17) och galleriet i montaget. */
function Galleri() {
  const [seg, setSeg] = useState("a");
  const [sort, setSort] = useState("b");
  const [dat, setDat] = useState("2026-10-12");
  const [tid, setTid] = useState("09:30");
  const [typ, setTyp] = useState("moete");
  const [vem, setVem] = useState("claude");
  const [cb, setCb] = useState(true);
  const [sw, setSw] = useState(true);
  const rubrik = (t) => <p className="m-0 mt-4 mb-1 text-sektion font-semibold uppercase text-accent">{t}</p>;
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-2 p-4" data-galleri="">
      {rubrik("Knappar")}
      <div className="flex flex-wrap items-center gap-2">
        <span data-p="knapp-primary"><OpsButton variant="primary">Spara</OpsButton></span>
        <span data-p="knapp-secondary"><OpsButton variant="secondary">Avbryt</OpsButton></span>
        <span data-p="knapp-ghost"><OpsButton variant="ghost">Mer</OpsButton></span>
        <span data-p="knapp-sm"><OpsButton variant="primary" size="sm">Liten</OpsButton></span>
      </div>
      {rubrik("Fält")}
      <div className="flex flex-col gap-2">
        <div data-p="falt"><OpsField label="Rubrik"><OpsInput value="" onChange={() => {}} placeholder="Vad gäller det?" /></OpsField></div>
        <div data-p="select"><OpsField label="Typ"><OpsSelect value={typ} onChange={setTyp} options={[{ value: "moete", label: "Möte" }, { value: "resa", label: "Resa" }]} /></OpsField></div>
        <div data-p="select-ikon"><OpsField label="Ansvarig"><OpsSelect value={vem} onChange={setVem} options={[{ value: "cp", label: "Claes Philip" }, { value: "claude", label: "Claude", agent: true }].map((v) => ({ ...v, ikon: <OpsIdentity name={v.label} seed={v.value} size="sm" rund={!v.agent} agent={v.agent === true} /> }))} /></OpsField></div>
        <div data-p="datum"><OpsField label="Datum"><OpsDatePicker value={dat} onChange={setDat} /></OpsField></div>
        <div data-p="tid"><OpsField label="Tid"><OpsTimePicker value={tid} onChange={setTid} /></OpsField></div>
      </div>
      {rubrik("Val")}
      <div className="flex flex-col gap-2">
        <div data-p="segment"><OpsSegmented ariaLabel="Vy" value={seg} onChange={setSeg} options={[{ value: "a", label: "Lista" }, { value: "b", label: "Kalender" }, { value: "c", label: "Karta" }]} /></div>
        {/* ⛔ 0.64.0 (lifehub.app#59): samma kontroll med räknaren 0 och 9, och en meny med antal. Avsnitt 42 mäter att bredden är
            densamma, alltså att nollan inte får kontrollen att hoppa när den fylls. */}
        <div data-p="segment-noll" className="flex"><OpsSegmented ariaLabel="Med noll" value="idag" onChange={() => {}} options={[{ value: "idag", label: "Idag", badge: 0 }, { value: "kommande", label: "Kommande", badge: 0 }]} /></div>
        <div data-p="segment-nio" className="flex"><OpsSegmented ariaLabel="Med nio" value="idag" onChange={() => {}} options={[{ value: "idag", label: "Idag", badge: 9 }, { value: "kommande", label: "Kommande", badge: 9 }]} /></div>
        <div data-p="segment-meny" className="flex"><OpsSegmented ariaLabel="Med antal i menyn" value="vecka" onChange={() => {}} options={[{ value: "idag", label: "Idag", badge: 4 }, { value: "kommande", label: "Kommande", badge: 12, menu: { items: [{ value: "vecka", label: "Inom 7 dagar", badge: 12 }, { value: "manad", label: "Inom 30 dagar", badge: 40 }, { value: "kommande", label: "Allt framåt", badge: 70 }] } }]} /></div>
        <div data-p="radio"><OpsRadioGroup ariaLabel="Sort" value={sort} onChange={setSort} options={[{ value: "a", label: "Ärende", hint: "Något som ska göras." }, { value: "b", label: "Kvitto", hint: "Ett underlag." }, { value: "c", label: "Fråga" }]} /></div>
        <div className="flex flex-wrap gap-4">
          <span data-p="checkbox"><OpsCheckbox label="Skicka kopia" checked={cb} onChange={setCb} /></span>
          <span data-p="switch"><OpsSwitch label="Aktiv" checked={sw} onChange={setSw} /></span>
        </div>
      </div>
      {rubrik("Ytor")}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div data-p="kort"><OpsCard><p className="m-0 text-base">Ett kort</p></OpsCard></div>
        <div data-p="rad" className="rounded-base border border-line bg-surface p-1"><OpsPanelRow label="En rad" onClick={() => {}} /></div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span data-p="pill"><OpsPill tone="success">Klar</OpsPill></span>
        <span data-p="tag"><OpsTag label="Etikett" /></span>
        <span data-p="chip"><OpsChip selected={false} onClick={() => {}}>Filter</OpsChip></span>
      </div>
    </div>
  );
}

/**
 * 0.31.2: ALLA valmenyer på en sida, för mätningen i check-skalyta avsnitt 18. CP:s bild var filtrets "Slag"-dropdown
 * (Alla slag, Fakta, Påminnelser, Uppgifter), så den finns med i alla tre former (en ikon per grupp, samlad panel, chip).
 * Varje yta bor i en `data-m`-ruta; de öppnas av vakten, en i taget.
 */
function Menyer() {
  const [f, setF] = useState({ slag: null });
  const [sort, setSort] = useState("nyast");
  const [chip, setChip] = useState(null);
  const [chipIkon, setChipIkon] = useState(null);
  const [seg, setSeg] = useState("kommande");
  const [typ, setTyp] = useState("moete");
  const [tid, setTid] = useState("09:30");
  const [dat, setDat] = useState("2026-10-12");
  const [gr, setGr] = useState("g1");
  const slagIkon = { fakta: <FileText size={16} />, paminnelser: <Bell size={16} />, uppgifter: <CheckSquare size={16} /> };
  const slagOpt = [
    { value: "fakta", label: "Fakta", icon: slagIkon.fakta },
    { value: "paminnelser", label: "Påminnelser", icon: slagIkon.paminnelser },
    { value: "uppgifter", label: "Uppgifter", icon: slagIkon.uppgifter },
  ];
  const grupp = { id: "slag", label: "Slag", allLabel: "Alla slag", options: slagOpt };
  const sorting = { label: "Sortera", value: sort, fallback: "nyast", onChange: setSort, options: [{ value: "nyast", label: "Nyast först" }, { value: "aldst", label: "Äldst först" }] };
  const ruta = (/** @type {string} */ id, /** @type {any} */ barn) => <div data-m={id} className="flex min-h-11 items-center gap-2">{barn}</div>;
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-3 p-4" data-menyer="">
      {ruta("filter-ikoner", <OpsFilterPanel layout="ikoner" ariaLabel="Filter" groups={[grupp]} value={f} onChange={setF} sorting={sorting} />)}
      {ruta("filter-samlad", <OpsFilterPanel ariaLabel="Filter och sortering" groups={[grupp]} value={f} onChange={setF} sorting={sorting} />)}
      {ruta("chip-ikon", <OpsFilterChip variant="icon" ariaLabel="Slag" allLabel="Alla slag" options={[{ value: null, label: "Alla slag" }, ...slagOpt]} value={chipIkon} onChange={setChipIkon} />)}
      {ruta("chip-text", <OpsFilterChip ariaLabel="Slag" allLabel="Alla slag" options={[{ value: null, label: "Alla slag" }, ...slagOpt]} value={chip} onChange={setChip} />)}
      {ruta("tema", <OpsThemeToggle />)}
      {ruta("status", <OpsSegmented ariaLabel="Vy" value={seg} onChange={setSeg} options={[{ value: "idag", label: "Idag" }, { value: "kommande", label: "Kommande", menu: { items: [{ value: "kommande", label: "Alla" }, { value: "planerad", label: "Planerade" }, { value: "klar", label: "Klara" }] } }]} />)}
      {ruta("select", <div className="w-56"><OpsSelect ariaLabel="Typ" value={typ} onChange={setTyp} options={["moete:Möte", "deadline:Deadline", "paminnelse:Påminnelse"].map((x) => ({ value: x.split(":")[0], label: x.split(":")[1] }))} /></div>)}
      {ruta("tid", <div className="w-56"><OpsTimePicker value={tid} onChange={setTid} /></div>)}
      {ruta("datum", <div className="w-56"><OpsDatePicker value={dat} onChange={setDat} /></div>)}
      {ruta("aktivitet", <OpsActivityListActions filter={<p className="m-0 text-xs">Filter</p>} onClear={() => {}} />)}
      {ruta("gruppvaljare", <div className="w-72"><OpsGruppvaljare grupper={grupperLista} aktiv={gr} onValj={setGr} rubrik="Grupper" /></div>)}
    </div>
  );
}

/** Lista, eller anteckningens formulär när `oppnaDetalj` är satt. `onOppna` öppnar raden, så Tillbaka kan mätas. */
function BibliotekYta({ oppnaDetalj = false }) {
  const Bib = Ops.OpsBibliotek;
  const bygg = Ops.byggPost;
  if (!Bib || !bygg) return <p data-saknas="OpsBibliotek">OpsBibliotek saknas</p>;
  const tid = 1700000000000;
  const skapare = { uid: "uid-1", namn: "Kim", typ: "manniska", kalla: "bibliotek" };
  const poster = [
    { ...bygg({ groupId: "cps-ab", typ: "anteckning", rubrik: "Protokoll", text: "Vi beslutade om bokslutet.", skapadAv: skapare, skapad: tid, andrad: tid }), id: "a" },
    { ...bygg({ groupId: "cps-ab", typ: "lank", rubrik: "Bolagsverket", url: "https://bolagsverket.se", skapadAv: skapare, skapad: tid, andrad: tid }), id: "b" },
  ];
  const [vald, setVald] = useState(oppnaDetalj ? poster[0] : null);
  return (
    <Bib
      poster={poster}
      jag={{ uid: "uid-1", roll: "medlem" }}
      vald={vald}
      skapar={null}
      onOppna={(p) => setVald(p)}
      onStang={() => setVald(null)}
      onSkapa={() => {}}
      onSpara={() => {}}
      hubHref="/hub"
      onNavigate={(_href, e) => e.preventDefault()}
    />
  );
}

/**
 * 0.127.0 (cllp/lifehub.app#358): en video i detaljen. Adressen är en data-URL utan innehåll: webbläsaren kan inte spela den och ritar sina kontroller ändå,
 * och det som mäts är hur videon och länken under den ligger i kolumnen, inte uppspelningen.
 */
/**
 * Biblioteket med en GeoJSON-fil öppen i detaljen (0.228.0, cllp/lifehub.app#765). `hamtaFil` ger filens byte, så detaljen går samma väg som i appen:
 * `KartaForhandsvisning`, `OpsKarta` och kartvyn.
 */
function BibliotekKartaYta() {
  const Bib = Ops.OpsBibliotek;
  const bygg = Ops.byggPost;
  if (!Bib || !bygg) return <p data-saknas="OpsBibliotek">OpsBibliotek saknas</p>;
  const tid = Date.UTC(2026, 10, 14, 10, 0);
  const skapare = { uid: "uid-1", namn: "Kim", typ: "manniska", kalla: "bibliotek" };
  const geo = JSON.stringify({ type: "FeatureCollection", features: [{ type: "Feature", properties: { name: "Dahab" }, geometry: { type: "Point", coordinates: [34.5, 28.5] } }] });
  let fil;
  try {
    fil = { ...bygg({ groupId: "cps-ab", typ: "fil", rubrik: "Resan", fil: { sokvag: "grupper/cps-ab/bibliotek/k1/resan.geojson", namn: "resan.geojson", mime: "application/geo+json", byte: geo.length }, skapadAv: skapare, skapad: tid, andrad: tid }), id: "k1" };
  } catch (e) {
    return <p data-saknas="karta">{e instanceof Error ? e.message : "karta saknas"}</p>;
  }
  const [vald, setVald] = useState(fil);
  return (
    <Bib
      poster={[fil]}
      jag={{ uid: "uid-1", roll: "medlem" }}
      vald={vald}
      skapar={null}
      onOppna={(p) => setVald(p)}
      onStang={() => setVald(null)}
      onSkapa={() => {}}
      onSpara={() => {}}
      filUrl={() => "https://lagring.example/resan.geojson"}
      hamtaFil={async () => new Blob([geo], { type: "application/geo+json" })}
      hubHref="/hub"
      onNavigate={(_href, e) => e.preventDefault()}
    />
  );
}

function BibliotekVideoYta({ oppnaDetalj = true }) {
  const Bib = Ops.OpsBibliotek;
  const bygg = Ops.byggPost;
  if (!Bib || !bygg) return <p data-saknas="OpsBibliotek">OpsBibliotek saknas</p>;
  const tid = Date.UTC(2026, 9, 19, 10, 0);
  const skapare = { uid: "uid-1", namn: "Kim", typ: "manniska", kalla: "bibliotek" };
  let film;
  try {
    film = { ...bygg({ groupId: "cps-ab", typ: "fil", rubrik: "Replokalen", fil: { sokvag: "grupper/cps-ab/bibliotek/film/rep.mp4", namn: "rep.mp4", mime: "video/mp4", byte: 90 * 1024 * 1024 }, skapadAv: skapare, skapad: tid, andrad: tid }), id: "film" };
  } catch (e) {
    return <p data-saknas="video">{e instanceof Error ? e.message : "video saknas"}</p>;
  }
  const [vald, setVald] = useState(oppnaDetalj ? film : null);
  return (
    <Bib
      poster={[film]}
      jag={{ uid: "uid-1", roll: "medlem" }}
      vald={vald}
      skapar={null}
      onOppna={(p) => setVald(p)}
      onStang={() => setVald(null)}
      onSkapa={() => {}}
      onSpara={() => {}}
      filUrl={() => "data:video/mp4;base64,AAAA"}
      hubHref="/hub"
      onNavigate={(_href, e) => e.preventDefault()}
    />
  );
}

/**
 * 0.191.0 (cllp/lifehub.app#663): tråden på en post. En anteckning med tre kommentarer (en lång utan blanksteg, en från en gäst) och fältet. Källan är en stubbe med samma form
 * som `createPostkommentarer`. Saknas `BibliotekKommentarer` i den byggda versionen ritas en markör, och avsnittet säger att tråden saknas.
 */
function BibliotekKommentarerYta() {
  const Bib = Ops.OpsBibliotek;
  const bygg = Ops.byggPost;
  if (!Bib || !bygg || !Ops.BibliotekKommentarer) return <p data-saknas="BibliotekKommentarer">BibliotekKommentarer saknas</p>;
  const tid = Date.UTC(2026, 10, 6, 10, 0);
  const kim = { uid: "uid-1", namn: "Kim", typ: "manniska", kalla: "bibliotek" };
  const post = { ...bygg({ groupId: "cps-ab", typ: "anteckning", rubrik: "Protokoll från styrelsemötet", text: "Vi beslutade att flytta repetitionen till torsdag.", skapadAv: kim, skapad: tid, andrad: tid }), id: "p1" };
  const rader = [
    { id: "post-p1", namn: "Anna Berg", text: "Bra protokoll. Kan vi lägga till vem som bokar lokalen?", tid: tid + 60_000 },
    { id: "t1", namn: "Bo Lind", text: "Jag bokar. Länken: https://lokal.exempel.se/bokning/abcdefghijklmnopqrstuvwxyzabcdefghijklmnopqrstuvwxyz", tid: tid + 120_000, gast: true },
    { id: "t2", namn: "Kim", text: "Tack!", tid: tid + 180_000, egen: true },
  ];
  const kalla = { las: async () => ({ rader }), kommentera: async () => {} };
  return <Bib poster={[post]} jag={{ uid: "uid-1", roll: "medlem" }} vald={post} skapar={null} onOppna={() => {}} onStang={() => {}} onSkapa={() => {}} onSpara={() => {}} hubHref="/hub" onNavigate={(_h, e) => e.preventDefault()} kommentarer={kalla} />;
}

/**
 * 0.158.0: ett HTML-dokument på version 3 med raden "Versioner". Callbackarna är stubbar som svarar som `createHtmlDokumentService` gör.
 * `window.__versionsHall = true` gör att Återställ ger ett löfte som väntar tills `window.__versionsSlapp()` körs, och `window.__versionsKonflikt = true`
 * att det avslås med `kod: "konflikt"`, så att väntan och konflikten går att mäta. `window.__versionsAnrop` samlar vad raden anropade.
 */
function BibliotekHtmlVersionerYta() {
  const Bib = Ops.OpsBibliotek;
  const bygg = Ops.byggPost;
  if (!Bib || !bygg) return <p data-saknas="OpsBibliotek">OpsBibliotek saknas</p>;
  const tid = Date.UTC(2026, 9, 29, 10, 0);
  const kim = { uid: "uid-1", namn: "Kim", typ: "manniska", kalla: "bibliotek" };
  const anna = { uid: "uid-2", namn: "Anna Berg", typ: "manniska", kalla: "bibliotek", via: { nyckelId: "k1", namn: "Byggagent" } };
  let post;
  try {
    post = { ...bygg({ groupId: "cps-ab", typ: "fil", rubrik: "Kvartalsrapport med ett långt namn som får plats", fil: { sokvag: "grupper/cps-ab/bibliotek/p1/kvartalsrapport-med-ett-langt-namn.html", namn: "kvartalsrapport-med-ett-langt-namn.html", mime: "text/html", byte: 2048, klar: true }, skapadAv: kim, skapad: tid, andrad: tid }), id: "p1", version: { nr: 3, av: anna, tid: tid + 7_200_000 } };
  } catch (e) {
    return <p data-saknas="html">{e instanceof Error ? e.message : "html saknas"}</p>;
  }
  // @ts-ignore
  window.__versionsAnrop = window.__versionsAnrop ?? [];
  const lista = {
    nuvarande: 3,
    versioner: [
      { nr: 3, nuvarande: true, av: anna, tid: tid + 7_200_000, saknas: false },
      { nr: 2, nuvarande: false, av: kim, tid: tid + 3_600_000, saknas: false },
      { nr: 1, nuvarande: false, av: kim, tid, saknas: false },
    ],
  };
  const sida = (/** @type {string} */ t) => `<!doctype html><h1 style="font-family:sans-serif">${t}</h1><p style="font-family:sans-serif">Ett stycke i dokumentet.</p>`;
  return (
    <Bib
      poster={[post]}
      jag={{ uid: "uid-1", roll: "medlem" }}
      vald={post}
      skapar={null}
      onOppna={() => {}}
      onStang={() => {}}
      onSkapa={() => {}}
      onSpara={() => {}}
      filUrl={() => "https://lagring.example/fil"}
      hamtaFil={async () => new Blob([sida("Version 3")], { type: "text/html" })}
      htmlVersioner={async () => {
        // @ts-ignore
        window.__versionsAnrop.push("lista");
        return lista;
      }}
      hamtaHtmlVersion={async (_p, nr) => {
        // @ts-ignore
        window.__versionsAnrop.push(`hamta:${nr}`);
        return sida(`Version ${nr}`);
      }}
      aterstallHtml={(_p, nr, fran) => {
        // @ts-ignore
        window.__versionsAnrop.push(`aterstall:${nr}:${fran}`);
        // @ts-ignore
        if (window.__versionsKonflikt) return Promise.reject(Object.assign(new Error("Dokumentet har uppdaterats."), { kod: "konflikt" }));
        // @ts-ignore
        if (!window.__versionsHall) return Promise.resolve({ ny: true, nr: 4 });
        return new Promise((los) => {
          // @ts-ignore
          window.__versionsSlapp = () => los({ ny: true, nr: 4 });
        });
      }}
      nyHtmlVersion={async () => ({ ny: true, nr: 4 })}
      hubHref="/hub"
      onNavigate={(_href, e) => e.preventDefault()}
    />
  );
}

/** 0.192.0 (#529): ett dokument som är 1800 px brett, med en tabell vars sista kolumn står längst till höger. I förvalet ska det rymmas i rutan, utan rullning i sidled. */
const BRETT_DOKUMENT = "<!doctype html><html><body style=\"margin:0;font-family:sans-serif;background:#eef3ff\"><div data-bredd style=\"width:1800px;padding:16px;box-sizing:border-box\"><h1>Kvartalsrapport i bredformat</h1><table style=\"width:100%;border-collapse:collapse\"><tr><td>Intäkter</td><td style=\"text-align:right\" data-sista>1 200 000 kr</td></tr></table></div></body></html>";

/**
 * 0.159.0: ett HTML-dokument i hela fönstret (`OpsHtmlVy`), utan skal. `lage` är "klar", "fel" eller "tom"; en lång rubrik och ett långt uppladdarnamn visar att raden klarar 390 px.
 * Dokumentet har en egen färgad bakgrund, så att rutans gräns mot raden syns i bilden.
 */
function BibliotekHtmlVyYta({ lage = "klar", bred = false }) {
  const Vy = Ops.OpsHtmlVy;
  if (!Vy) return <p data-saknas="OpsHtmlVy">OpsHtmlVy saknas</p>;
  const sida = bred ? BRETT_DOKUMENT : "<!doctype html><html><body style=\"margin:0;font-family:sans-serif;background:#eef3ff\"><h1 style=\"padding:16px\">Kvartalsrapport</h1><p style=\"padding:0 16px\">Ett stycke i dokumentet.</p></body></html>";
  const hamta = lage === "fel" ? async () => { throw new Error("Nätet föll."); } : lage === "tom" ? async () => new Blob([""]) : async () => new Blob([sida], { type: "text/html" });
  const anna = { uid: "uid-2", namn: "Anna Berg-Lindström", typ: "manniska", kalla: "bibliotek", via: { nyckelId: "k1", namn: "Byggagent" } };
  return <Vy hamta={hamta} sokvag="grupper/cps-ab/bibliotek/p1/kvartalsrapport.html" namn="kvartalsrapport-med-ett-langt-namn-som-far-plats.html" skapadAv={anna} onStang={() => { const w = /** @type {any} */ (window); w.__vyStang = (w.__vyStang || 0) + 1; }} stangEtikett="Till Biblioteket" />;
}

/**
 * 0.159.0: Biblioteket med `oppnaHtml`: listan med ett HTML-dokument (kortet är en länk till vyn), eller, med `oppnaDetalj`, detaljen med filnamnet som länk och Ladda ned som eget val.
 */
function BibliotekHtmlOppnaYta({ oppnaDetalj = false, bred = false }) {
  const Bib = Ops.OpsBibliotek;
  const bygg = Ops.byggPost;
  if (!Bib || !bygg) return <p data-saknas="OpsBibliotek">OpsBibliotek saknas</p>;
  const tid = Date.UTC(2026, 9, 29, 10, 0);
  const kim = { uid: "uid-1", namn: "Kim", typ: "manniska", kalla: "bibliotek" };
  let post;
  try {
    post = { ...bygg({ groupId: "cps-ab", typ: "fil", rubrik: "Kvartalsrapport med ett långt namn som får plats", fil: { sokvag: "grupper/cps-ab/bibliotek/p1/kvartalsrapport-med-ett-langt-namn.html", namn: "kvartalsrapport-med-ett-langt-namn.html", mime: "text/html", byte: 2048, klar: true }, skapadAv: kim, skapad: tid, andrad: tid }), id: "p1" };
  } catch (e) {
    return <p data-saknas="html">{e instanceof Error ? e.message : "html saknas"}</p>;
  }
  return (
    <Bib
      poster={[post]}
      jag={{ uid: "uid-1", roll: "medlem" }}
      vald={oppnaDetalj ? post : null}
      skapar={null}
      onOppna={() => {}}
      onStang={() => {}}
      onSkapa={() => {}}
      onSpara={() => {}}
      filUrl={() => "https://lagring.example/fil"}
      hamtaFil={async () => new Blob([bred ? BRETT_DOKUMENT : "<!doctype html><h1>Kvartalsrapport</h1>"], { type: "text/html" })}
      oppnaHtml={(p) => `/bibliotek/visa/${p.id}?plats=${p.groupId}`}
      hubHref="/hub"
      onNavigate={(_href, e) => e.preventDefault()}
    />
  );
}

/** Ljudraden: rubrik, datum och längd, spela, våg, ⋯. En rad utan namn faller tillbaka på Röstinspelning. */
function BibliotekLjudYta({ oppnaDetalj = false }) {
  const Bib = Ops.OpsBibliotek;
  const bygg = Ops.byggPost;
  const stolpar = Ops.LJUD_STOLPAR || 48;
  const koda = Ops.kodaToppar;
  if (!Bib || !bygg || !koda) return <p data-saknas="OpsBibliotek">OpsBibliotek saknas</p>;
  const tid = Date.UTC(2026, 9, 8, 10, 0);
  const skapare = { uid: "uid-1", namn: "Kim", typ: "manniska", kalla: "bibliotek" };
  const peaks = Array.from({ length: stolpar }, (_, i) => Math.round(Math.abs(Math.sin(i / 2.2)) * 1000) / 1000);
  peaks[4] = 1;
  const fil = { sokvag: "grupper/cps-ab/bibliotek/ljud/hyllan.webm", namn: "hyllan.webm", mime: "audio/webm", byte: 882688 };
  let bas;
  try {
    bas = bygg({
      groupId: "cps-ab",
      typ: "fil",
      rubrik: "Hyllan i hallen",
      fil,
      durationMs: 4000,
      // Vågen sparas som en sträng (0.98.0), inte som en lista av tal.
      peaks: koda(peaks),
      skapadAv: skapare,
      skapad: tid,
      andrad: tid,
    });
  } catch (e) {
    return <p data-saknas="ljudmeta">{e instanceof Error ? e.message : "ljudmeta saknas"}</p>;
  }
  const namngiven = { ...bas, id: "hyllan" };
  const utanNamn = { ...bas, id: "tom", rubrik: "" };
  const poster = [namngiven, utanNamn];
  const [vald, setVald] = useState(oppnaDetalj ? namngiven : null);
  return (
    <Bib
      poster={poster}
      jag={{ uid: "uid-1", roll: "medlem" }}
      vald={vald}
      skapar={null}
      onOppna={(p) => setVald(p)}
      onStang={() => setVald(null)}
      onSkapa={() => {}}
      onSpara={() => {}}
      onFyllLjud={() => {}}
      filUrl={() => "https://exempel.se/hyllan.webm"}
      hubHref="/hub"
      onNavigate={(_href, e) => e.preventDefault()}
    />
  );
}

/** Telefonens app-ark: hyllan sitter på bottenraden och pluset ska måla över kanten. */
/** @param {{ snabb?: boolean }} [p] `snabb` (0.234.0, avsnitt 52e): skalet med `snabbmenyer`, där Verktyg öppnar snabbmenyn med Alla verktyg överst. */
function ApparArkScen({ snabb = false } = {}) {
  const bygg = Ops.defineModule;
  if (!bygg) return <p data-saknas="defineModule">defineModule saknas</p>;
  const namn = ["Ekonomi", "Bibliotek", "Meddelanden", "Kontakter"];
  const moduler = namn.map((etikett) => {
    const id = etikett.toLowerCase();
    const ikon = <LayoutGrid size={24} />;
    return bygg({
      id,
      namn: { sv: etikett, en: etikett },
      nav: [],
      routes: [],
      samlingar: [],
      kallor: {},
      skapar: [],
      hubb: {
        ikon,
        rutt: `/${id}`,
        startsida: "start",
        delar: [{ id: "start", namn: { sv: "Start", en: "Start" }, ikon, rutt: `/${id}/start` }],
      },
    });
  });
  return (
    <OpsAppShell
      fasta={{ idag: { href: "/" }, kalender: { href: "/kalender" }, hub: { href: "/hub" } }}
      moduler={[]}
      activeHref="/"
      onNavigate={gaTill}
      snabbmenyer={snabb}
      skapa={{ handelse: <p>Formulär</p> }}
      apparArk={{
        moduler,
        grupp: { moduler: moduler.map((m) => m.id), huvudmeny: [] },
        farAndra: true,
        onOrdning: (lista) => {
          window.__ordning = lista;
        },
      }}
    >
      <p className="px-4">Sidans innehåll under arket.</p>
    </OpsAppShell>
  );
}


/*
 * cllp/lifehub.app#1748: tio riktiga verktygsnamn i arket, på gruppens sida, i snabbmenyn och i Meny. `verktygsnamn-<sv|en>-<ark|hubb|snabb>`.
 */
const VERKTYGSNAMN = [
  ["Meddelanden", "Messages"], ["Bibliotek", "Library"], ["Datumomröstning", "Date poll"], ["Funktionsbrevlåda", "Shared mailbox"], ["Inventarier", "Inventory"],
  ["Bokning", "Booking"], ["Ekonomi", "Finance"], ["Projekt", "Projects"], ["StreamHub", "StreamHub"], ["Teamwork", "Teamwork"],
];
function VerktygsnamnScen({ sprak, yta }) {
  const bygg = Ops.defineModule;
  if (!bygg || !Ops.OpsGruppHubb) return <p data-saknas="defineModule">defineModule saknas</p>;
  // `ark4`: namnen i ärendets bild, utan långa sammansättningar.
  const valda = yta === "ark4" ? VERKTYGSNAMN.filter(([sv]) => ["Meddelanden", "Bibliotek", "Ekonomi", "Teamwork"].includes(sv)) : VERKTYGSNAMN;
  const moduler = valda.map(([sv, en], i) => {
    const id = `v${i}`;
    const ikon = <LayoutGrid size={24} />;
    return bygg({ id, namn: { sv, en }, nav: [], routes: [], samlingar: [], kallor: {}, skapar: [], hubb: { ikon, rutt: `/${id}`, startsida: "start", delar: [{ id: "start", namn: { sv: "Start", en: "Start" }, ikon, rutt: `/${id}/start` }] } });
  });
  const grupp = { id: "g1", namn: { sv: "Gruppen", en: "The group" }, moduler: moduler.map((m) => m.id), huvudmeny: [] };
  const Sprak = Ops.OpsSprakProvider;
  return (
    <Sprak sprak={sprak}>
      <OpsAppShell
        sprak={sprak}
        fasta={{ idag: { href: "/" }, kalender: { href: "/kalender" }, hub: { href: "/hub" } }}
        moduler={[]}
        activeHref={yta === "hubb" ? "/hub" : "/"}
        onNavigate={gaTill}
        snabbmenyer={yta === "snabb"}
        skapa={{ handelse: <p>Formulär</p> }}
        apparArk={{ moduler, grupp, farAndra: true, onOrdning: () => {} }}
      >
        {yta === "hubb" ? <Ops.OpsGruppHubb grupp={grupp} moduler={moduler} sprak={sprak} installera={{ href: "/installera" }} /> : <p className="px-4">Sidans innehåll.</p>}
      </OpsAppShell>
    </Sprak>
  );
}

/*
 * 0.106.0 (#386 skiva 1): Meddelanden är kärna. Gruppen har SPARATS UTAN den (som en grupp där ägaren avinstallerade den före
 * 0.106.0), och hubben och arket ska ändå rita den, och hubben ska inte erbjuda den som en app att installera. Avsnitt 47 (1).
 */
function KarnaScen() {
  const bygg = Ops.defineModule;
  if (!bygg || !Ops.OpsGruppHubb) return <p data-saknas="defineModule">defineModule saknas</p>;
  // Två kärnmoduler: Meddelanden och Inkorgen (CP 2026-10-14: Inkorgen är också inbyggd).
  const ikoner = { ekonomi: <Wallet size={24} />, bibliotek: <FileText size={24} />, meddelanden: <Inbox size={24} />, inkorg: <Bell size={24} />, kontakter: <LayoutGrid size={24} /> };
  const moduler = Object.entries({ ekonomi: "Ekonomi", bibliotek: "Bibliotek", meddelanden: "Meddelanden", inkorg: "Inkorg", kontakter: "Kontakter" }).map(([id, etikett]) => {
    const ikon = ikoner[id];
    let m;
    try {
      // En äldre version känner inte `karna` och kastar på fältet. Då byggs modulen utan, och provet blir rött på rätt sak.
      m = bygg({ id, namn: { sv: etikett, en: etikett }, nav: [], routes: [], samlingar: [], kallor: {}, skapar: [], hubb: { ikon, rutt: `/${id}`, startsida: "start", delar: [{ id: "start", namn: { sv: "Start", en: "Start" }, ikon, rutt: `/${id}/start` }] }, ...(id === "meddelanden" || id === "inkorg" ? { karna: true } : {}) });
    } catch {
      m = bygg({ id, namn: { sv: etikett, en: etikett }, nav: [], routes: [], samlingar: [], kallor: {}, skapar: [], hubb: { ikon, rutt: `/${id}`, startsida: "start", delar: [{ id: "start", namn: { sv: "Start", en: "Start" }, ikon, rutt: `/${id}/start` }] } });
    }
    return m;
  });
  const grupp = { id: "g1", namn: { sv: "Claes Philip Staiger AB", en: "Claes Philip Staiger AB" }, moduler: ["ekonomi", "bibliotek"], huvudmeny: [] };
  return (
    <OpsAppShell
      fasta={{ idag: { href: "/" }, kalender: { href: "/kalender" }, hub: { href: "/hub" } }}
      moduler={[]}
      activeHref="/hub"
      onNavigate={gaTill}
      skapa={{ handelse: <p>Formulär</p> }}
      apparArk={{ moduler, grupp, farAndra: true, onOrdning: (lista) => { window.__ordning = lista; } }}
    >
      <Ops.OpsGruppHubb grupp={grupp} moduler={moduler} installera={{ href: "/installera" }} />
    </OpsAppShell>
  );
}


/*
 * 0.106.0 (#386 skiva 2): samtal per ämne med agenten. Inkorgen med agenten som en rad, agentens samtal och ett ämne. Avsnitt 47 (2).
 * Komponenten styr valen själv (inget `valt`), så att ett klick i sidan går samma väg som hos en person.
 */
const MEDLEMMAR_A = [
  { userId: "anna", namn: "Anna Ek", typ: "person", status: "aktiv" },
  { userId: "bo", namn: "Bo Lind", typ: "person", status: "aktiv" },
  { userId: "ops", namn: "Hugo", typ: "agent", status: "aktiv" },
];
let amneskallan = null;
async function byggAmneskalla() {
  let t = new Date(2026, 9, 6, 9, 0).getTime();
  const kalla = Ops.createMemorySource({});
  const s = Ops.createSamtalskalla({ kalla, klocka: () => (t += 60000), amnen: true, status: "status" });
  const g = await s.oppnaGrupp({ groupId: "g1", uid: "anna" });
  await s.skicka(g.id, { text: "Styrelsemötet flyttas till fredag.", av: "bo" });
  const forsta = await s.oppnaPrivat({ groupId: "g1", uid: "anna", annan: "ops", slag: "agent" });
  await s.skicka(forsta.id, { text: "Vilka fakturor är obetalda?", av: "anna" });
  await kalla.create(`samtal/${forsta.id}/meddelanden`, { text: "**Två fakturor** är obetalda: Bokio och Telia.", av: "ops", tid: (t += 60000) });
  if (typeof s.oppnaAmne === "function") {
    const resa = await s.oppnaAmne({ groupId: "g1", uid: "anna", agent: "ops", text: "Boka tåget till Stockholm på fredag morgon" });
    await kalla.update("samtal", resa.samtal.id, { rubrik: "Resan till Stockholm" });
    await kalla.create(`samtal/${resa.samtal.id}/meddelanden`, { text: "Jag hittar tre avgångar före nio. Vill du ha den första?", av: "ops", tid: (t += 60000) });
    const moms = await s.oppnaAmne({ groupId: "g1", uid: "anna", agent: "ops", text: "Hur ligger momsen till för augusti?" });
    await kalla.create(`samtal/${moms.samtal.id}/meddelanden`, { text: "Den är deklarerad och betald.", av: "ops", tid: (t += 60000) });
  }
  const p = await s.oppnaPrivat({ groupId: "g1", uid: "bo", annan: "anna" });
  await s.skicka(p.id, { text: "Lunch i morgon?", av: "bo" });
  return s;
}
function AmnesScen() {
  const [k, setK] = useState(amneskallan);
  if (!Ops.OpsMeddelanden) return <Full><p data-saknas="OpsMeddelanden">OpsMeddelanden saknas</p></Full>;
  if (!k) {
    byggAmneskalla().then((x) => {
      amneskallan = x;
      setK(x);
    });
  }
  return <Full>{k ? <Ops.OpsMeddelanden kalla={k} uid="anna" groupId="g1" gruppNamn="Claes Philip Staiger AB" medlemmar={MEDLEMMAR_A} /> : <p>Laddar</p>}</Full>;
}


/*
 * 0.106.0 (#385): chatten på engelska, gruppchatten och agentens samtal, med `sprak="en"`. Avsnitt 47 (3). `window.__aktiv` väljer
 * "grupp" eller "agent".
 */
let engelskakallan = null;
function EngelskScen() {
  const [k, setK] = useState(engelskakallan);
  if (!Ops.OpsMeddelanden) return <Full><p data-saknas="OpsMeddelanden">OpsMeddelanden saknas</p></Full>;
  if (!k) {
    (async () => {
      let t = new Date(2026, 9, 6, 9, 0).getTime();
      const kalla = Ops.createMemorySource({});
      const s = Ops.createSamtalskalla({ kalla, klocka: () => (t += 60000), tradar: "tradar", reaktioner: "reaktioner", omnamnanden: true, fasta: "fasta", tyst: "tyst", amnen: true });
      const g = await s.oppnaGrupp({ groupId: "g1", uid: "anna" });
      const m = await s.skicka(g.id, { text: "The board meeting moves to Friday at ten.", av: "bo" });
      if (typeof s.reagera === "function") await s.reagera(g.id, { mid: m.id, kod: "tumme", av: "anna" });
      await s.skicka(g.id, { text: "Good, I will read the minutes.", av: "anna" });
      const x = { s, g: g.id };
      engelskakallan = x;
      setK(x);
    })();
  }
  return <Full>{k ? <Ops.OpsMeddelanden kalla={k.s} uid="anna" groupId="g1" gruppNamn="Claes Philip Staiger AB" medlemmar={MEDLEMMAR_A} sprak="en" {...(window.__aktiv === "agent" ? { valtAgent: "ops" } : { valt: k.g })} /> : <p>Laddar</p>}</Full>;
}


/*
 * 0.106.0 (#386 skiva 4): läsa bakåt och agentens status. En källa som säger till när något skrivs (som provens `levandeKalla`),
 * så att sidan kan skriva "från servern" medan vakten mäter. `window.__las` bär källan och samtalets id. Avsnitt 47 (4).
 */
function levande(bas) {
  // ⛔ BARA LYSSNARNA PÅ SAMMA SAMLING SÄGS TILL, som i Firestore. En källa som väckte alla lyssnare vid varje skrivning hade
  // gett meddelandena en ny ögonblicksbild när statusen skrevs, och då hade 0.105.0 rullat av en slump och mätts som grön.
  const lyssnare = new Set();
  const signal = (c) => [...lyssnare].forEach((l) => (c === undefined || l.c === c ? l() : null));
  const med = (f) => async (...a) => {
    const svar = await f(...a);
    signal(typeof a[0] === "string" ? a[0] : undefined);
    return svar;
  };
  return {
    ...bas,
    create: med(bas.create),
    update: med(bas.update),
    remove: med(bas.remove),
    batch: async (ops) => {
      const svar = await bas.batch(ops);
      signal(undefined);
      return svar;
    },
    subscribe(c, q, l) {
      let oppen = true;
      const las = () => bas.list(c, q).then((r) => oppen && l.onData(r), (e) => oppen && l.onError(e));
      las.c = c;
      lyssnare.add(las);
      las();
      return () => {
        oppen = false;
        lyssnare.delete(las);
      };
    },
  };
}
let laskallan = null;
function LasScen() {
  const [k, setK] = useState(laskallan);
  if (!Ops.OpsMeddelanden) return <Full><p data-saknas="OpsMeddelanden">OpsMeddelanden saknas</p></Full>;
  if (!k) {
    (async () => {
      let t = new Date(2026, 9, 6, 9, 0).getTime();
      const kalla = levande(Ops.createMemorySource({}));
      const s = Ops.createSamtalskalla({ kalla, klocka: () => (t += 60000), status: "status" });
      const a = await s.oppnaPrivat({ groupId: "g1", uid: "anna", annan: "ops", slag: "agent" });
      for (let i = 1; i <= 16; i += 1) {
        if (i % 2) await s.skicka(a.id, { text: `Fråga ${i}: hur ligger vi till med punkt ${i} i planen för hösten?`, av: "anna" });
        else await kalla.create(`samtal/${a.id}/meddelanden`, { text: `Svar ${i}: punkt ${i - 1} är klar, och nästa steg är att boka mötet med banken.`, av: "ops", tid: (t += 60000) });
      }
      const x = { s, kalla, sid: a.id, tid: () => (t += 60000) };
      window.__las = x;
      laskallan = x;
      setK(x);
    })();
  }
  return (
    <Full>
      {k ? (
        <Ops.OpsMeddelanden
          kalla={k.s}
          uid="anna"
          groupId="g1"
          gruppNamn="Claes Philip Staiger AB"
          medlemmar={MEDLEMMAR_A}
          valt={k.sid}
          onValj={() => {}}
          onForslag={async () => ({ status: "ok", text: "Klart" })}
        />
      ) : (
        <p>Laddar</p>
      )}
    </Full>
  );
}

/*
 * 0.106.0 (#386 skiva 6): en Mer-knapp per meddelande på telefon. Gruppchatten med trådar, reaktioner och fästa, fem meddelanden,
 * ett fäst och ett med en reaktion. Avsnitt 47 (6).
 */
let merkallan = null;
function MerScen() {
  const [k, setK] = useState(merkallan);
  if (!Ops.OpsMeddelanden) return <Full><p data-saknas="OpsMeddelanden">OpsMeddelanden saknas</p></Full>;
  if (!k) {
    (async () => {
      let t = new Date(2026, 9, 6, 9, 0).getTime();
      const kalla = levande(Ops.createMemorySource({}));
      const s = Ops.createSamtalskalla({ kalla, klocka: () => (t += 60000), tradar: "tradar", reaktioner: "reaktioner", omnamnanden: true, citat: true, fasta: "fasta" });
      const g = await s.oppnaGrupp({ groupId: "g1", uid: "anna" });
      const m1 = await s.skicka(g.id, { text: "Styrelsemötet flyttas till fredag klockan tio.", av: "bo" });
      if (typeof s.reagera === "function") await s.reagera(g.id, { mid: m1.id, kod: "tumme", av: "anna" });
      await s.skicka(g.id, { text: "Bra, jag läser protokollet innan dess.", av: "anna" });
      const m3 = await s.skicka(g.id, { text: "Momsen för augusti ska in senast den tolfte.", av: "bo" });
      if (typeof s.fast === "function") await s.fast(g.id, { mid: m3.id, av: "anna" });
      await s.skicka(g.id, { text: "Jag tar den i morgon förmiddag.", av: "anna" });
      await s.skicka(g.id, { text: "Tack. Säg till om underlaget saknas.", av: "bo" });
      const x = { s, g: g.id };
      merkallan = x;
      setK(x);
    })();
  }
  return <Full>{k ? <Ops.OpsMeddelanden kalla={k.s} uid="anna" groupId="g1" gruppNamn="Claes Philip Staiger AB" medlemmar={MEDLEMMAR_A} valt={k.g} onValj={() => {}} /> : <p>Laddar</p>}</Full>;
}

/*
 * 0.106.0 (#386 skiva 7): en inkorg som lever. Levande källa och `levandeInkorg`, gruppchatten och två privata samtal. `window.__inkorg`
 * bär källan och Bos samtal, så att sidan kan skriva "från Bo" utan att fönstret får fokus. `window.__aktiv === "samtal"` öppnar
 * samtalet med Cia. Avsnitt 47 (7).
 */
let inkorgskallan = null;
function InkorgScen() {
  const [k, setK] = useState(inkorgskallan);
  if (!Ops.OpsMeddelanden) return <Full><p data-saknas="OpsMeddelanden">OpsMeddelanden saknas</p></Full>;
  if (!k) {
    (async () => {
      let t = new Date(2026, 9, 6, 9, 0).getTime();
      const kalla = levande(Ops.createMemorySource({}));
      const s = Ops.createSamtalskalla({ kalla, klocka: () => (t += 60000), levandeInkorg: true });
      const g = await s.oppnaGrupp({ groupId: "g1", uid: "anna" });
      await s.skicka(g.id, { text: "Styrelsemötet flyttas till fredag.", av: "anna" });
      const bo = await s.oppnaPrivat({ groupId: "g1", uid: "anna", annan: "bo" });
      await s.skicka(bo.id, { text: "Hej Bo, har du underlaget?", av: "anna" });
      const cia = await s.oppnaPrivat({ groupId: "g1", uid: "anna", annan: "cia" });
      await s.skicka(cia.id, { text: "Hej Cia, när ses vi?", av: "anna" });
      const x = { s, bo: bo.id, cia: cia.id };
      window.__inkorg = x;
      inkorgskallan = x;
      setK(x);
    })();
  }
  const medlemmar = [...MEDLEMMAR_A, { userId: "cia", namn: "Cia Berg", typ: "person", status: "aktiv" }];
  return <Full>{k ? <Ops.OpsMeddelanden kalla={k.s} uid="anna" groupId="g1" gruppNamn="Claes Philip Staiger AB" medlemmar={medlemmar} onValj={() => {}} {...(window.__aktiv === "samtal" ? { valt: k.cia } : {})} /> : <p>Laddar</p>}</Full>;
}

/*
 * 0.106.0 (#386 skiva 8): tal i alla textfält, som förval. ⛔ 0.230.0: ljudvågen är borta, TALK är den enda röstknappen (#602). Scenen finns kvar för att mäta att inget fält har en. Ett formulär som en egen app: text, långtext, och de typer som aldrig får
 * tal. Sidan har en fejkad `webkitSpeechRecognition` (avsnittets init-skript), så att förvalet syns som i Chrome och Safari. Avsnitt 47 (8).
 */
function TalAllaScen() {
  const { OpsView, OpsField, OpsInput, OpsTextarea } = Ops;
  const [v, setV] = useState({ namn: "Styrelsemöte med banken om lånet till den nya lokalen i Visby", besk: "Vi går igenom offerten, amorteringen och vad som händer om räntan stiger igen under hösten.", los: "hemligt", epost: "anna@exempel.se", sok: "moms", tal: "12" });
  const satt = (k) => (x) => setV((u) => ({ ...u, [k]: x }));
  return (
    <Full>
      <OpsView>
        <div className="flex max-w-2xl flex-col gap-4">
          <p className="m-0 text-rubrik text-ink">Nytt möte</p>
          <div data-tal-falt="text"><OpsField label="Rubrik"><OpsInput value={v.namn} onChange={satt("namn")} /></OpsField></div>
          <div data-tal-falt="langtext"><OpsField label="Beskrivning"><OpsTextarea value={v.besk} onChange={satt("besk")} rows={3} /></OpsField></div>
          <div data-tal-falt="password"><OpsField label="Lösenord"><OpsInput type="password" value={v.los} onChange={satt("los")} /></OpsField></div>
          <div data-tal-falt="email"><OpsField label="E-post"><OpsInput type="email" value={v.epost} onChange={satt("epost")} /></OpsField></div>
          <div data-tal-falt="search"><OpsField label="Sök"><OpsInput type="search" value={v.sok} onChange={satt("sok")} /></OpsField></div>
          <div data-tal-falt="number"><OpsField label="Antal"><OpsInput type="number" value={v.tal} onChange={satt("tal")} /></OpsField></div>
        </div>
      </OpsView>
    </Full>
  );
}

/*
 * 0.106.0 (#386 skiva 9): bild i kommentarer. En tråd med Bos skärmbild (ritad på en canvas, så att den har riktiga mått) och
 * skrivrutan med bilagor. `window.__skrivna` bär det som skickats. Avsnitt 47 (9).
 */
function kommentarbild() {
  const c = document.createElement("canvas");
  c.width = 900;
  c.height = 560;
  const g = c.getContext("2d");
  g.fillStyle = "#f4efe6";
  g.fillRect(0, 0, 900, 560);
  g.fillStyle = "#8a6d3b";
  g.fillRect(40, 40, 820, 70);
  g.fillStyle = "#ffffff";
  g.font = "bold 34px sans-serif";
  g.fillText("Offert: lokalen i Visby", 64, 88);
  g.fillStyle = "#333333";
  g.font = "26px sans-serif";
  ["Hyra per månad: 18 400 kr", "Tillträde: 1 december", "Uppsägning: 9 månader"].forEach((t, i) => g.fillText(t, 64, 180 + i * 60));
  const dataUrl = c.toDataURL("image/jpeg", 0.85);
  return { dataUrl, namn: "offert.jpg", typ: "image/jpeg", tecken: dataUrl.length, bredd: 900, hojd: 560 };
}
function KommentarBildScen() {
  const [lista, setLista] = useState(() => [{ id: "k1", text: "Här är offerten för lokalen.", skapad: "2026-10-06T09:00:00.000Z", skapadAv: { uid: "bo", namn: "Bo Lind" }, bilaga: kommentarbild() }]);
  window.__skrivna = window.__skrivna ?? [];
  return (
    <Full>
      <Ops.OpsView>
        <div className="flex max-w-2xl flex-col gap-4">
          <p className="m-0 text-rubrik text-ink">Styrelsemöte</p>
          <Ops.OpsKommentarer
            bilagor
            kommentarer={lista}
            uid="anna"
            onSkriv={(text, { bilaga }) => {
              window.__skrivna.push({ text, bilaga: Boolean(bilaga) });
              setLista((l) => [...l, { id: `k${l.length + 1}`, text, skapad: "2026-10-06T10:00:00.000Z", skapadAv: { uid: "anna", namn: "Anna Ek" }, ...(bilaga ? { bilaga } : {}) }]);
            }}
          />
        </div>
      </Ops.OpsView>
    </Full>
  );
}

/*
 * cllp/lifehub.app#1743, avsnitt 71: Hem som första fliken. `window.__aktiv` är en JSON-sträng: `flytande` (LifeHubs rad, annars den klassiska med
 * Meny), `sprak` och `grupp` (g1 är den egna gruppen med starten "/", g2 en annan med starten /grupp/g2, som i LifeHub). Startsidan är byggd av det
 * som redan finns: `OpsGruppSida` utan `onTillbaka`, appens läge i `fore` och verktygsrutorna ur `OpsGruppHubb ram={false}`. Mot ett bygge före
 * #1743 läses `fasta.hem` inte, och samma scen visar hur det var.
 */
function HemScen() {
  const { flytande = true, sprak = "sv", grupp = "g2", appar = 0 } = JSON.parse(window.__aktiv ?? "{}");
  const startsida = (id) => (id === "g1" ? "/" : `/grupp/${id}`);
  const [aktiv, setAktiv] = useState(grupp);
  const [href, setHref] = useState(startsida(grupp));
  const en = sprak === "en";
  const lista = [
    { id: "g1", namn: "Claes Philip", roll: "agare", farg: "1" },
    { id: "g2", namn: "Föreningen Kulturrum i Visby", roll: "admin", farg: "5" },
    { id: "g3", namn: "Dev", roll: "medlem", farg: "3" },
  ];
  const verktyg = [["bibliotek", "Bibliotek", "Library", FileText], ["ekonomi", "Ekonomi", "Finance", Wallet], ["meddelanden", "Meddelanden", "Messages", Inbox], ["bokning", "Bokning", "Booking", Calendar]].map(([id, sv, eng, Ikon]) =>
    Ops.defineModule({ id, namn: { sv, en: eng }, nav: [], routes: [], samlingar: [], kallor: {}, skapar: [], hubb: { ikon: <Ikon size={IKON} />, rutt: `/${id}`, startsida: "lista", delar: [{ id: "lista", namn: { sv, en: eng }, ikon: <Ikon size={IKON} />, rutt: `/${id}/lista` }] } }),
  );
  const denna = { ...lista.find((g) => g.id === aktiv), moduler: verktyg.map((m) => m.id) };
  const navigera = (h, e) => {
    e?.preventDefault?.();
    setHref(h);
  };
  const onValj = (id) => {
    setAktiv(id);
    setHref(startsida(id));
  };
  const rad = (rubrik, under) => (
    <div className="flex min-h-11 flex-col justify-center rounded-kort border border-line bg-surface px-4 py-3">
      <span className="text-brod font-medium text-ink">{rubrik}</span>
      <span className="text-meta text-ink-secondary">{under}</span>
    </div>
  );
  const poster = Ops.hubbPoster(Ops.hubbForGrupp({ grupp: denna, moduler: verktyg }).kort, { sprak });
  const Etikett = Ops.OpsSectionLabel;
  return (
    <Ops.OpsSprakProvider sprak={sprak}>
      <OpsAppShell
        brand="LIFE HUB"
        sprak={sprak}
        fasta={{ hem: { href: startsida(aktiv) }, idag: { href: "/idag" }, kalender: { href: "/kalender" }, hub: { href: "/verktyg" } }}
        moduler={poster}
        activeHref={href}
        onNavigate={navigera}
        grupper={{ lista, aktiv, onValj, infalld: false, onInfalld: () => {}, onSkapa: () => {} }}
        actions={
          <>
            {flytande ? null : <OpsThemeToggle />}
            <OpsIconLink href="/inkorg" icon={<Inbox size={IKON} />} label={en ? "Inbox" : "Inkorg"} badge={3} onNavigate={navigera} />
            <OpsIconLink href="/sok" icon={<Search size={IKON} />} label={en ? "Search" : "Sök"} onNavigate={navigera} />
            {verktyg.slice(0, appar).map((m) => <OpsIconLink key={m.id} kvarIHuvudet href={`/${m.id}`} icon={m.hubb.ikon} label={en ? m.namn.en : m.namn.sv} onNavigate={navigera} />)}
            {flytande ? null : <OpsIconLink href="/fraga" icon={<Sparkles size={IKON} />} label={en ? "Ask" : "Fråga"} onNavigate={navigera} />}
          </>
        }
        talk={{ onTalk: () => {} }}
        skapa={{ handelse: <p>Formulär</p> }}
        meny={{ sektioner: [], onLoggaUt: () => {} }}
        {...(flytande
          ? { flytandeNavigering: true, profilInnehall: <OpsIdentity name="Claes Philip" seed="u1" size="md" />, profilNamn: "Claes Philip", onProfil: () => {} }
          : { anvandare: <OpsIconLink avatar href="/profil" label={en ? "My profile" : "Min profil"} icon={<OpsIdentity name="Claes Philip" seed="u1" size="md" />} /> })}
      >
        {href === startsida(aktiv) ? (
          <Ops.OpsGruppSida
            key={aktiv}
            grupp={{ ...denna, beskrivning: en ? "4 people, 2 agents" : "4 människor, 2 agenter" }}
            sprak={sprak}
            medlemslista={null}
            fore={
              <div className="flex flex-col gap-6">
                <section className="flex flex-col gap-2"><Etikett>{en ? "Needs you" : "Kräver dig"}</Etikett>{rad(en ? "Approve: Help in search" : "Godkänn: Hjälp i sökningen", en ? "Tested, waiting for you" : "Provat, väntar på dig")}</section>
                <section className="flex flex-col gap-2"><Etikett>{en ? "Next" : "Näst"}</Etikett>{rad(en ? "Board meeting" : "Styrelsemöte", en ? "Saturday 26 December, 18:00" : "Lördag 26 december, 18.00")}</section>
                <Ops.OpsGruppHubb ram={false} grupp={denna} moduler={verktyg} sprak={sprak} onNavigate={navigera} />
              </div>
            }
          >
            <div aria-hidden="true" className="h-96" />
          </Ops.OpsGruppSida>
        ) : (
          <Ops.OpsView><p data-annan-sida="" className="text-brod">{href}</p></Ops.OpsView>
        )}
      </OpsAppShell>
    </Ops.OpsSprakProvider>
  );
}

function Scen() {
  const s = window.__skal;
  if (s === "menyer") return <Menyer />;
  if (s === "galleri") return <Galleri />;
  if (s === "skapa") {
    return (
      <Full skapa={skapaProp()}>
        <p className="px-4" data-appvy="">appens vy</p>
      </Full>
    );
  }
  // 0.32.0 (#180): "Ny grupp". Saknas `OpsGruppFormular` i den byggda versionen (0.31.x) finns ingen `skapa.grupp` och raden "Ny grupp" ritas
  // inte: vakten (avsnitt 22) blir röd på rätt sak i stället för att sidan kastar.
  if (s === "nygrupp") {
    const GruppForm = Ops.OpsGruppFormular;
    const grupp = GruppForm
      ? ({ formId, onKlar }) => (
          <GruppForm
            formId={formId}
            onKlar={onKlar}
            // 0.129.0 (avsnitt 53): med `window.__skapaHall` väntar anropet tills mätningen släpper det (`window.__skapaSlapp()`), så att väntan går att mäta.
            // Utan det svarar anropet direkt, som förut, och avsnitt 22 ser ingen skillnad.
            onSkapa={async () => {
              if (window.__skapaHall) await new Promise((slapp) => { window.__skapaSlapp = slapp; });
              return { groupId: "ny-grupp", tillagda: [], inbjudna: [], fel: [] };
            }}
            onSkapad={() => { window.__skapad = (window.__skapad ?? 0) + 1; }}
          />
        )
      : undefined;
    return (
      <Full skapa={{ sparaEtikett: "Spara", ...(grupp ? { grupp } : { handelse: <p>Formulär</p> }) }}>
        <p className="px-4" data-appvy="">appens vy</p>
      </Full>
    );
  }
  if (s === "gruppkort") {
    return (
      <Full>
        <p className="px-4" data-appvy="">appens vy</p>
      </Full>
    );
  }
  // 0.32.0 (#180 G2): detaljsidan. Saknas `OpsGruppSida` (0.31.x) ritas en markör och vakten blir röd på rätt sak.
  if (s === "gruppsida") {
    const Sida = Ops.OpsGruppSida ?? (() => <span data-saknas="OpsGruppSida">OpsGruppSida saknas</span>);
    const m = ["Dan Ägare", "Bo Admin", "Ann Medlem"].map((namn, i) => ({ id: `u${i}`, namn, bild: "", roll: ["agare", "admin", "medlem"][i] }));
    return (
      <Full>
        <Sida
          grupp={{ id: "g1", namn: { sv: "Alfa AB" }, beskrivning: "Vi arbetar med trädgårdar och uteplatser på Gotland.", ort: "Visby", roll: "agare", farg: "3" }}
          medlemmar={m}
          snabbval={[
            { icon: <Calendar size={20} />, label: "Kalender", onClick: () => {} },
            { icon: <FileText size={20} />, label: "Bibliotek", onClick: () => {} },
            { icon: <Inbox size={20} />, label: "Chatt", onClick: () => {} },
          ]}
          onTillbaka={() => {}}
          onRedigera={() => {}}
        />
      </Full>
    );
  }
  if (s === "modal") return <ModalForm />;
  // 0.62.0 (granskningen av #261): huvudet UTAN `meny`, med fem åtgärder (tema, inkorg, påminnelser, sök, fråga) plus avataren.
  // Före 0.62.0 flyttades inga åtgärder utan `meny`, och huvudet svämmade över vid 320 px. Avsnitt 6b mäter 320 och 360.
  if (s === "utanmeny") {
    return (
      <Full utanMeny extraActions={<OpsIconLink href="/paminnelser" icon={<Calendar size={IKON} />} label="Påminnelser" />}>
        <p className="px-4 text-brod">innehåll</p>
      </Full>
    );
  }
  // cllp/ops-framework#685, #727: gruppanelen, fem grupper och en sida med innehåll bakom, så att glaset syns ovanpå något (avsnitt 68).
  if (s === "gruppkolumn") {
    return (
      <Full>
        <div className="flex flex-col gap-3 px-4 py-4" data-appvy="">
          {["Styrelsemöte fredag 10.00", "Faktura till Adavo AB", "Repetition i Visby", "Kallelse till årsmöte", "Ny medlem: Cecilia", "Bokning av lokal i juli", "Inköp av kaffe"].map((t) => (
            <div key={t} className="rounded-base border border-line bg-surface px-4 py-3 text-etikett text-ink">{t}</div>
          ))}
        </div>
      </Full>
    );
  }
  if (s === "full") {
    return (
      <Full>
        <p className="px-4 text-brod">innehåll</p>
      </Full>
    );
  }
  if (s === "inloggning") {
    // 0.31.0: inloggningens märke. Ingen av förmågorna anropas, sidan ska bara ritas.
    return <OpsInloggning auth={{ signInWithGoogle: () => {} }} etikett="Bolag Ops" />;
  }
  if (s === "inloggningbild") {
    // 0.31.1: inloggningen med appens BILDLOGGA. Fyrkantiga mästare som appens (3750 px, mycket luft), här som SVG-data-URL:er:
    // ljus = vit bakgrund, mörk = kolgrå, så att "rätt bild för temat" går att läsa av på pixlarna.
    const svg = (/** @type {string} */ bg, /** @type {string} */ fg) =>
      `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640" viewBox="0 0 640 640"><rect width="640" height="640" fill="${bg}"/><rect x="70" y="210" width="260" height="220" rx="14" fill="${fg}"/><rect x="360" y="290" width="175" height="60" fill="${fg}"/></svg>`)}`;
    return <OpsInloggning auth={{ signInWithGoogle: () => {} }} etikett="Bolag Ops" ordmarke={{ ljus: svg("#ffffff", "#242c27"), mork: svg("#202420", "#e8e4dc") }} />;
  }
  // 0.37.0 (#184): hubben för den aktiva gruppen och modulens insida. Grupperna: g3 har Ekonomi, g2 har inga moduler, g1 har
  // Ekonomi och en modul appen inte registrerat. Saknas `OpsGruppHubb` (0.37.0 och äldre) ritas en markör, och avsnitt 9c blir
  // rött på det i stället för att sidan kastar.
  // "modulsida|/ekonomi/jamforelse": adressen efter strecket är den som visas.
  if (s === "grupphubb" || s.startsWith("modulsida")) {
    const lage = hubbLage();
    if (!lage) return <Full><p data-saknas="OpsGruppHubb">OpsGruppHubb saknas</p></Full>;
    const grupp = { ...grupperLista.find((g) => g.id === aktivIScenen()), moduler: HUBBGRUPPER[aktivIScenen()] ?? [] };
    const poster = Ops.hubbPoster(Ops.hubbForGrupp({ grupp, moduler: lage }).kort, { info: { ekonomi: "Skatten förfaller 12 oktober" } });
    if (s === "grupphubb") {
      return (
        <Full moduler={poster}>
          <Ops.OpsGruppHubb grupp={grupp} moduler={lage} activeHref="/hub" onNavigate={gaTill} info={{ ekonomi: "Skatten förfaller 12 oktober" }} />
        </Full>
      );
    }
    return (
      <Full moduler={poster}>
        <Ops.OpsModulSida modul={lage[0]} activeHref={s.split("|")[1] ?? "/ekonomi/inkomster"} hubHref="/hub" onNavigate={gaTill}>
          <p data-moduldel-innehall="">Delens innehåll</p>
        </Ops.OpsModulSida>
      </Full>
    );
  }
  if (s === "hub") {
    return (
      <Full>
        <OpsHub moduler={hubModuler} activeHref="/hub" onNavigate={gaTill} />
      </Full>
    );
  }
  // 0.31.2 (uppgift 5): Idag med ett utfällt kort och en faktalista, byggd av ramverkets egna komponenter. Typvakten (avsnitt 20) mäter
  // varje synligt textelement här och i de andra sidorna.
  if (s === "idagkort") {
    const { OpsView } = Ops;
    const [vy, setVy] = useState("idag");
    const handelser = [
      {
        id: "e1",
        title: "Kundfaktura 119223 Adavo AB, skickad, väntar betalning, 158 400 kr inkl moms",
        daysLeft: -19,
        role: "Du",
        kind: "Faktura",
        when: "För 19 dagar sedan",
        updatedAt: "Senast 10 sep",
        deadline: "Förfaller 2026-09-10",
        slag: 1,
        slagLabel: "Faktura",
        status: "vantar",
        skapadAv: { namn: "Wint", typ: "agent" },
        skapad: "2026-09-10T09:12:00Z",
        atgard: <OpsButton size="sm" variant="secondary">Bocka av</OpsButton>,
        details: (
          <OpsAttributes
            rows={[
              { label: "Belopp inkl moms", value: "158 400 kr" },
              { label: "Exkl moms", value: "126 720 kr" },
              { label: "Period", value: "2026-07" },
              { label: "Underlag", value: "144 h x 880 kr" },
              { label: "Status", value: "sent" },
              { label: "Hämtad från", value: "Wint" },
              { label: "Försvinner", value: "Försvinner när underlaget ändras, inte när du gör något." },
            ]}
          />
        ),
      },
      { id: "e2", title: "Attest större leverantörsfakturor", daysLeft: 3, role: "Agent", kind: "Uppgift", when: "Om 3 dagar", slag: 2, slagLabel: "Uppgift" },
    ];
    return (
      <Full>
        <OpsView>
          <OpsSegmented ariaLabel="Idag eller kommande" value={vy} onChange={setVy} options={[{ value: "idag", label: "Idag", badge: 3 }, { value: "kommande", label: "Kommande", badge: 76 }]} />
          <OpsEventList
            events={handelser}
            actionHint="Bara påminnelser går att bocka av, och bara för den här gången."
            statusWords={{ vantar: "Väntar" }}
            labels={{ forsenat: "Försenat" }}
          />
          <div className="flex gap-2">
            <OpsFact kind="uppskattat" value="1 200 kr" />
            <OpsTag label="Etikett" />
          </div>
        </OpsView>
      </Full>
    );
  }
  // 0.31.2 (uppgift 6): en lång sida i skalet med bottenrad, för att emulera en hemskärmsapp (iOS standalone) med säkra zoner.
  if (s === "lang") {
    const { OpsView } = Ops;
    const handelser = Array.from({ length: 12 }, (_, i) => ({ id: `l${i}`, title: `Händelse nummer ${i + 1}`, daysLeft: i - 3, role: "Du", kind: "Uppgift", when: `Om ${i} dagar`, slag: 2, slagLabel: "Uppgift" }));
    return (
      <Full>
        <OpsView>
          <OpsEventList events={handelser} />
        </OpsView>
      </Full>
    );
  }
  // Samma sida med listan i `OpsScrollArea` (som bolag-ops Idag): ytan rullar i sig själv och dokumentet ska INTE rulla.
  if (s === "langarea") {
    const { OpsView, OpsScrollArea } = Ops;
    const handelser = Array.from({ length: 12 }, (_, i) => ({ id: `l${i}`, title: `Händelse nummer ${i + 1}`, daysLeft: i - 3, role: "Du", kind: "Uppgift", when: `Om ${i} dagar`, slag: 2, slagLabel: "Uppgift" }));
    return (
      <Full>
        <OpsView>
          <p>Filter</p>
          <OpsScrollArea>
            <OpsEventList events={handelser} />
          </OpsScrollArea>
        </OpsView>
      </Full>
    );
  }
  // 0.32.1 (CP 2026-09-30 08:04, "Kolla storleken och fint på texten i händelserna. Matchar inte det vi har i SessionStudio.
  // Dubbelkolla även inkorgen."): två händelsekort som bolag-ops Idag, en inkorgsrad i `OpsDisclosure` med en summary utan
  // egen klass, och en liten `OpsPill`. `OpsRollmarke` finns inte i 0.32.0: då ritas en markör och provet blir rött på rätt sak.
  if (s === "handelsekort") {
    const { OpsView, OpsDisclosure } = Ops;
    const Roll = Ops.OpsRollmarke ?? (({ label }) => <span data-saknas="OpsRollmarke">{label}</span>);
    const handelser = [
      { id: "k1", title: "Kundfaktura 119223 Adavo AB, skickad, väntar betalning, 158 400 kr inkl moms", daysLeft: -20, role: <Roll kind="human" label="Du" />, kind: "Faktum", slag: 1, slagLabel: "Faktum", when: "För 20 dagar sedan", deadline: "Senast 10 sep", details: <p>Fakta om fakturan.</p> },
      { id: "k2", title: "Attest större leverantörsfakturor", daysLeft: 3, role: <Roll kind="auto" label="Förfaller" />, kind: "Påminnelse", slag: 2, slagLabel: "Påminnelse", when: "Om 3 dagar", deadline: "Senast 3 okt", details: <p>Tre fakturor över 50 000 kr.</p> },
    ];
    return (
      <Full>
        <OpsView>
          <div data-handelser="">
            <OpsEventList events={handelser} />
          </div>
          {/* 0.33.1: en inkorgsrad som REFERENS i montaget, med bolag-ops InboxView:s klasser (datum text-meta, titel text-etikett font-medium,
              pill OpsPill liten). En kopia, så den mäter ingenting: den är bilden bredvid händelsekorten. */}
          <div data-inkorgsrad="" className="flex items-baseline justify-between gap-3 rounded-card border border-line bg-raised px-3 py-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                <span className="shrink-0 tabular-nums text-meta text-ink-muted">2026-09-30</span>
                <span className="text-etikett font-medium text-ink">Kundfaktura 119223 Adavo AB, skickad, väntar</span>
              </div>
              <div className="mt-0.5 text-etikett text-ink-muted">Ärende</div>
            </div>
            <OpsPill size="liten" tone="warning">Hög</OpsPill>
          </div>
          <OpsDisclosure summary={<span data-summary-utan-klass="">Kundfaktura 119223 Adavo AB, skickad</span>}>
            <p>Innehåll</p>
          </OpsDisclosure>
          <span data-pill-liten="">
            <OpsPill size="liten">Ärende</OpsPill>
          </span>
        </OpsView>
      </Full>
    );
  }
  // 0.32.1 (CP 2026-09-30, skärmbild av Profil på dator: "Typsnitten på profil är också fel. Storlek / typsnitt"): profilen som
  // bolag-ops ritar den, med bild (så att Ta bort och Använd initialer syns), roll och en grupp.
  if (s === "profil") {
    const bild = "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="#8E7A4E"/></svg>');
    return (
      <Full>
        <Ops.OpsProfil
          anvandare={{ id: "u1", namn: "Claes Philip Staiger", epost: "claes-philip@staiger.se", bild, telefon: "+46701234567", stad: "Visby", presentation: "", lankar: [], sprak: "sv", tema: "system" }}
          roll="Ägare"
          grupper={[{ grupp: { id: "g1", namn: "Claes Philip Staiger AB" }, roll: "agare" }]}
          onSpara={async () => {}}
          inloggningsBild={bild}
        />
      </Full>
    );
  }
  // 0.32.1: ytor som ska nå bottenraden, se `FullYta`.
  if (s === "fullyta-idag") return <FullYta vy="idag" />;
  if (s === "fullyta-kalender") return <FullYta vy="kalender" />;
  if (s === "kalender") return <KalenderScen />;
  if (s === "kalender-etiketter") return <KalenderEtiketterScen />;
  if (s === "kalender-forbi") return <KalenderForbiScen />;
  if (s === "kalender-appar") return <KalenderApparScen />;
  if (s === "kalender-tillganglighet") return <KalenderTillganglighetScen variant={7} />;
  if (s === "kalender-tillganglighet-3") return <KalenderTillganglighetScen variant={3} />;
  // Samma scen med veckonumren på (granskningen av PR 260: rutan blir smalare och brickan klipptes). Enhetens minne säger "1".
  if (s === "kalender-tillganglighet-vecka") {
    window.__lagring["ops-kalender-veckonummer"] = "1";
    return <KalenderTillganglighetScen variant={7} />;
  }
  if (s === "talk") return <TalkScen />;
  if (s === "textfalt-tal") return <TextfaltTalScen />;
  if (s === "talk-skapapanel") return <TalkSkapapanelScen />;
  if (s === "talk-radpanel") return <TalkRadpanelScen />;
  if (s === "talk-val") return <TalkValScen />;
  if (s === "chatt-forslag") return <ChattForslagScen />;
  if (s === "kalendrar") return <KalendrarScen />;
  if (s === "ny-handelse") return <NyHandelseScen />;
  if (s === "ny-handelse-nav") return <NavNyHandelseScen />;
  if (s === "ny-handelse-tillagg") return <NyHandelseTillaggScen />;
  if (s === "kalender-preliminar") return <KalenderPreliminarScen />;
  if (s === "svar") return <SvarScen />;
  if (s === "handelse") return <HandelseScen />;
  if (s === "handelse-redigera") return <HandelseRedigeraScen />;
  if (s === "tillagg") return <TillaggScen />;
  if (s === "tillagg-installning") return <TillaggInstallningScen />;
  // 0.31.2: Idag som referens för avståndet under toppraden och sidomarginalen: en vanlig vy i `OpsView`, som bolag-ops Idag.
  if (s === "idag") {
    const { OpsView } = Ops;
    return (
      <Full>
        <OpsView>
          <p data-idag-forst="">Idag</p>
        </OpsView>
      </Full>
    );
  }
  // 0.31.0 (fynd 1 i #475): utan `px-4` runt. 0.31.2: Hub äger sin egen ram (`OpsView`), så "naken" är nu samma sak som "hub"
  // (före 0.31.2 hade appen INGEN sidomarginal och inget avstånd under toppraden, se CHANGELOG). Scenerna behålls som alias.
  if (s === "hubnaken") {
    return (
      <Full>
        <OpsHub moduler={hubModuler} activeHref="/hub" onNavigate={gaTill} />
      </Full>
    );
  }
  if (s === "hubmodulnaken") {
    return (
      <Full>
        <OpsHubModul modul={hubModuler[1]} hubHref="/hub" activeHref="/ekonomi" onNavigate={gaTill} />
      </Full>
    );
  }
  // Fynd 3: en sida UNDER modulen bär samma tillbaka-rad, via `OpsView tillbaka`.
  if (s === "hubbarn") {
    const { OpsView } = Ops;
    return (
      <Full>
        <OpsView tillbaka={{ hubHref: "/hub", etikett: "Inkomster", steg: [{ href: "/ekonomi", label: "Ekonomi" }], onNavigate: gaTill }}>
          <p data-barnsida="">Inkomster</p>
        </OpsView>
      </Full>
    );
  }
  if (s === "hubmodul") {
    return (
      <Full>
        <OpsHubModul modul={hubModuler[1]} hubHref="/hub" activeHref="/ekonomi" onNavigate={gaTill} />
      </Full>
    );
  }
  if (s === "fasta") {
    return (
      <OpsAppShell
          fasta={{ idag: { href: "/" }, kalender: { href: "/kalender" }, hub: { href: "/hub" } }}
        moduler={moduler}
        activeHref="/"
        actions={<OpsIconLink href="/inkorg" icon={<Inbox size={IKON} />} label="Inkorg" badge={3} />}
        anvandare={<OpsIconLink avatar href="/profil" label="Min profil" icon={<OpsIdentity name="Claes Philip" seed="u1" size="md" />} />}
        skapa={{ handelse: <p>Formulär</p> }}
        meny={meny}
      >
        <p className="text-brod">innehåll</p>
      </OpsAppShell>
    );
  }
  // Appar-hyllan över bottenraden, med pluset i mitten. Utan `skapa` finns ingen upphöjd knapp, och utan `apparArk` är Appar en länk.
  if (s === "apparark") return <ApparArkScen />;
  if (s === "verktygmeny") return <ApparArkScen snabb />;
  if (s === "karna") return <KarnaScen />;
  if (s.startsWith("verktygsnamn-")) return <VerktygsnamnScen sprak={s.split("-")[1]} yta={s.split("-")[2]} />;
  if (s === "amnen") return <AmnesScen />;
  if (s === "chatt0106-en") return <EngelskScen />;
  if (s === "chatt0106-las") return <LasScen />;
  if (s === "chatt0106-mer") return <MerScen />;
  if (s === "chatt0106-inkorg") return <InkorgScen />;
  if (s === "tal-alla-falt") return <TalAllaScen />;
  if (s === "kommentar-bild") return <KommentarBildScen />;
  if (s === "gastlista") return <GastListaScen full={false} />;
  if (s === "gastlista-full") return <GastListaScen full />;
  if (s === "gastgrupp-lista") return <GastGruppListaScen />;
  if (s === "gastgrupp-telefon") return <GastTelefonScen />;
  if (s === "gastgrupp-medlemmar") return <GastMedlemmarScen />;
  if (s === "gastgrupp-sida") return <GastGruppSidaScen />;
  if (s.startsWith("publikmarke-")) return <PublikMarkeScen sida={s.slice("publikmarke-".length)} />;
  if (s === "gastgrupp-arenden") return <GastArendenSidaScen />;
  if (s === "gastgrupp-mottagare") return <GastMottagareScen />;
  if (s.startsWith("gastsida-")) return <GastSidaScen lage={s.slice("gastsida-".length)} />;
  if (s === "kalenderdelning") return <KalenderdelningScen />;
  if (s === "kalenderdelning-mottagare") return <KalenderdelningMottagareScen />;
  if (s === "kategoriformular") return <KategoriFormularScen typ="sort" />;
  if (s === "kategoriformular-status") return <KategoriFormularScen typ="status" />;
  if (s === "installning") {
    return (
      <Skal>
        <div className="px-4 py-4">
          <OpsKatalogInstallning kategorier={kategorier} ikoner={["wallet", "inbox"]} kanAndra onSpara={() => {}} onArkivera={() => {}} rubrik="Kategorier" groupId="cps-ab" />
        </div>
      </Skal>
    );
  }
  if (s === "installningar") {
    return (
      <Skal>
        <InstallningarScen />
      </Skal>
    );
  }
  if (s === "modultyper") {
    return (
      <Skal>
        <ModultyperScen />
      </Skal>
    );
  }
  if (s === "meddelanden") return <MeddelandeScen />;
  if (s === "meddelanden-ny-grupp") return <MeddelandeNyGruppScen />;
  if (s === "chattnatt") return <ChattNattScen />;
  if (s === "chattbilaga") return <ChattBilagaScen />;
  if (s === "chattinfo") return <ChattinfoScen />;
  if (s === "chattmer") return <ChattMerScen />;
  if (s === "hem") return <HemScen />;
  if (s === "chattsidled") return <ChattSidledScen />;
  if (s === "chattsidled-gast") return <ChattSidledGastScen />;
  // Profilen med Life Hub-kontot (0.229.0, avsnitt 66): kortet, växlaren SV/EN bredvid ett långt namn, kontoknappen och Radera.
  if (s === "profil-konto") {
    return (
      <Full>
        <Ops.OpsProfil
          anvandare={{ id: "u1", namn: "Claes Philip Staiger", epost: "claes-philip@staiger.se", bild: "", telefon: "", stad: "", presentation: "", lankar: [], sprak: "sv", tema: "system" }}
          roll="Ägare"
          grupper={[{ grupp: { id: "g1", namn: "Claes Philip Staiger AB" }, roll: "agare" }]}
          onSpara={async () => {}}
          falt={["sprak"]}
          kontoUrl="https://konto.example/konto"
          raderaKontoUrl="https://konto.example/konto#radera-konto"
        />
      </Full>
    );
  }
  // Hubbarnas plats (0.289.0, avsnitt 68, cllp/lifehub.native#30): profilen i skalet som lifehub.app ritar den (kontoläget), med
  // två hubbar (`hubbprofil`) och med en (`hubbprofil-en`). `hubbar` ges bara till skalet, som appen gör.
  if (s === "hubbprofil" || s === "hubbprofil-en") {
    const hubbar = {
      aktiv: "my",
      lista: s === "hubbprofil"
        ? [{ id: "my", namn: "MY HUB" }, { id: "music", namn: "MUSIC HUB", href: "https://id.example/?open=music" }]
        : [{ id: "my", namn: "MY HUB" }],
      allaHref: "https://id.example/app",
    };
    return (
      <Full hubbar={hubbar}>
        <Ops.OpsProfil
          anvandare={{ id: "u1", namn: "Claes Philip Staiger", epost: "claes-philip@staiger.se", bild: "", telefon: "", stad: "", presentation: "", lankar: [], sprak: "sv", tema: "system" }}
          roll="Ägare"
          grupper={[{ grupp: { id: "g1", namn: "Claes Philip Staiger AB" }, roll: "agare" }]}
          onSpara={async () => {}}
          falt={["sprak"]}
          kontoUrl="https://konto.example/konto"
          raderaKontoUrl="https://konto.example/konto#radera-konto"
        />
      </Full>
    );
  }
  // Väntraden (0.229.0, avsnitt 65): en ensam `OpsVantar` i båda storlekarna, och en `OpsEmpty` som väntar.
  if (s === "vantar") {
    return (
      <main className="flex flex-col gap-6 p-4">
        <Ops.OpsVantar text="Läser nycklarna" />
        <p className="m-0">
          <Ops.OpsVantar storlek="sm" text="Hämtar" />
        </p>
        <Ops.OpsEmpty busy title="Inga rader" busyLabel="Hämtar raderna" />
      </main>
    );
  }
  if (s === "installning-grupper") {
    return (
      <Skal>
        <InstallningTvaGrupper />
      </Skal>
    );
  }
  // Bibliotekets flikrad och detaljens Tillbaka. Saknas komponenten (äldre dist) ritas en markör.
  if (s === "bibliotek" || s === "bibliotekdetalj") {
    return <Full><BibliotekYta oppnaDetalj={s === "bibliotekdetalj"} /></Full>;
  }
  if (s === "bibliotekljud" || s === "bibliotekljuddetalj") {
    return <Full><BibliotekLjudYta oppnaDetalj={s === "bibliotekljuddetalj"} /></Full>;
  }
  if (s === "bibliotekvideo") return <Full><BibliotekVideoYta /></Full>;
  if (s === "bibliotekkarta") return <Full><BibliotekKartaYta /></Full>;
  if (s === "bibliotekhtmlversioner") return <Full><BibliotekHtmlVersionerYta /></Full>;
  if (s === "bibliotekkommentarer") return <Full><BibliotekKommentarerYta /></Full>;
  if (s === "bibliotekhtmlvy") return <BibliotekHtmlVyYta />;
  if (s === "bibliotekhtmlvy-fel") return <BibliotekHtmlVyYta lage="fel" />;
  if (s === "bibliotekhtmlvy-tom") return <BibliotekHtmlVyYta lage="tom" />;
  if (s === "bibliotekhtmloppna") return <Full><BibliotekHtmlOppnaYta /></Full>;
  if (s === "bibliotekhtmloppna-detalj") return <Full><BibliotekHtmlOppnaYta oppnaDetalj /></Full>;
  if (s === "bibliotekhtmlzoom") return <Full><BibliotekHtmlOppnaYta oppnaDetalj bred /></Full>;
  if (s === "bibliotekhtmlvy-bred") return <BibliotekHtmlVyYta bred />;
  // 0.87.0 (#321): utfälld aktivitet. Raden visar rubrik och detalj. Utfällningen ska inte rita dem igen.
  if (s === "aktivitet") {
    const rader = [
      {
        id: "a",
        nar: "2026-10-08T08:15:00.000Z",
        slag: "bank",
        rubrik: "Hämtade transaktioner",
        detalj: "42 poster",
        resultat: "ok",
        kalla: "sync_lf.py",
        lank: { href: "https://example.se/arende/42", etikett: "Öppna ärendet" },
      },
    ];
    const Lista = Ops.OpsActivityList;
    if (!Lista) return <Full><p data-saknas="OpsActivityList">OpsActivityList saknas</p></Full>;
    return (
      <Full>
        <div className="px-4 py-4">
          <Lista entries={rader} kindLabel={() => "Banksynk"} onOpen={() => {}} now={new Date("2026-10-08T12:00:00.000Z")} />
        </div>
      </Full>
    );
  }
  return (
    <Skal>
      <p className="px-4 text-brod">innehåll</p>
    </Skal>
  );
}

createRoot(document.getElementById("root")).render(<Scen />);
window.__redo = true;
