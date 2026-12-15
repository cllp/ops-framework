import { createRoot } from "react-dom/client";
import * as Ops from "OPS_DIST";

/**
 * Ytan för montaget av listraden och detaljpanelen (0.327.0, cllp/lifehub.app#1346): Idag (`OpsEventList rader tidsrubriker`), en inkorg byggd av
 * `OpsListrad` som appen skulle bygga den, och detaljpanelen för en faktumrad. Raderna är skissens (skiss-lista/rita.py, skiss-detalj/rita.py). Allt är
 * syntetiskt. Vilken yta som ritas kommer från `window.__listrad` ("idag", "inkorg" eller "detalj").
 */

const ikon = (/** @type {string} */ d) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);
const UPPGIFT = ikon("M3 5h2l1 1 2-2M3 12h2l1 1 2-2M3 19h2l1 1 2-2M12 6h9M12 13h9M12 20h9");
const FAKTUM = ikon("M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h8");
const KLOCKA = ikon("M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0");
const TREND = ikon("M22 7 13.5 15.5 8.5 10.5 2 17M16 7h6v6");
const STATUS = { akut: "Akut", oppet: "Ny", klart: "Klar", vantar: "Väntar", pagar: "Pågår" };

const AGENT = "Agent";
const IDAG = [
  { id: "ekonomi:forsakring", title: "Gruppförsäkring (AB) förfaller", daysLeft: -76, when: "76 dagar sen", deadline: "Förföll 30 sep", kind: "Faktum", kindIcon: FAKTUM, slag: 3, slagLabel: "Faktum",
    ursprung: { modul: "Ekonomi" },
    fakta: [
      { etikett: "Belopp", varde: "7 470 kr" },
      { etikett: "Försäkringsgivare", varde: "Provförsäkring AB", under: "000000-0001" },
      { etikett: "Förmedlare", varde: "Provförmedlarna Försäkringskonsult AB", under: "000000-0002" },
      { etikett: "Tillhör", varde: "Företaget" },
    ],
    anteckning: "Markerad som hanterad 11 sep. Betalningsdatum saknas.",
    hjalp: "Försvinner när underlaget ändras, inte när du gör något.",
  },
  { id: "uppgift:635", title: "Godkänn och skicka faktura 1001 till Provkunden", daysLeft: -27, when: "27 dagar sen", kind: "Uppgift", kindIcon: UPPGIFT, slag: 1, slagLabel: "Uppgift", role: AGENT, status: "akut", url: "#635", urlLabel: "#635",
    details: <p className="m-0">Fakturan på 12 400 kr ligger i bokföringen och väntar på ditt godkännande. Agenten har kontrollerat beloppet mot avtalet.</p> },
  { id: "uppgift:629", title: "Provbolaget 1002: saknas i bokföringen", daysLeft: -25, when: "25 dagar sen", kind: "Uppgift", kindIcon: UPPGIFT, slag: 1, slagLabel: "Uppgift", role: AGENT, status: "akut", url: "#629", urlLabel: "#629" },
  { id: "uppgift:631", title: "Provkunden 1003: boka inbetalning mot kundfordran", daysLeft: -25, when: "25 dagar sen", kind: "Uppgift", kindIcon: UPPGIFT, slag: 1, slagLabel: "Uppgift", role: AGENT, url: "#631", urlLabel: "#631" },
  { id: "paminnelse:ring", title: "Ring försäkringsbolaget", daysLeft: -3, when: "3 dagar sen", kind: "Påminnelse", kindIcon: KLOCKA, slag: 2, slagLabel: "Påminnelse", role: "Du" },
  { id: "uppgift:55", title: "Bank: 24 transaktioner utan kategori", daysLeft: 0, kind: "Uppgift", kindIcon: UPPGIFT, slag: 1, slagLabel: "Uppgift", ursprung: { modul: "Ekonomi" }, tid: "09.00", status: "oppet" },
  { id: "ekonomi:moms", title: "Momsdeklaration november", daysLeft: 0, kind: "Faktum", kindIcon: FAKTUM, slag: 3, slagLabel: "Faktum", ursprung: { modul: "Skatteverket" }, tid: "12.00" },
];

const RADKALLOR = {
  uppgift: { etikett: "Uppgifter", atgarder: (/** @type {any} */ r) => (r.id === "uppgift:635" ? [{ id: "godkann", etikett: "Godkänn", onClick: () => {} }, { id: "senare", etikett: "Senare", onClick: () => {} }] : []) },
  ekonomi: { etikett: "Ekonomi", atgarder: () => [{ id: "oppna-ekonomi", etikett: "Öppna i Ekonomi", href: "#ekonomi" }], dela: () => ({ skal: "Försäkringar delas inte härifrån.", istallet: "Skriv en händelse om andra ska se den." }) },
  paminnelse: { etikett: "Påminnelse", atgarder: () => [{ id: "klar", etikett: "Klar", onClick: () => {} }] },
};

function Idag() {
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-5">
      <h1 className="m-0 text-titel text-ink">Idag</h1>
      <Ops.OpsEventList rader tidsrubriker events={IDAG} radkallor={RADKALLOR} statusWords={STATUS} ariaLabel="Idag" />
    </main>
  );
}

/** @param {{ id: string, titel: string, datum: string, nr: string, typ: string, till?: string, etikett: string, akut?: boolean, ikonen: any, fil?: string, text?: string, oppen?: boolean }} p */
function Inkorgsrad({ id, titel, datum, nr, typ, till, etikett, akut, ikonen, fil, text, oppen }) {
  const meta = [
    { id: "datum", innehall: datum },
    { id: "nr", innehall: nr },
    { id: "typ", innehall: typ },
    ...(till ? [{ id: "till", innehall: till }] : []),
    ...(fil ? [{ id: "fil", innehall: "1 fil" }] : []),
  ];
  return (
    <Ops.OpsListrad
      key={id}
      namn={titel}
      titel={titel}
      slag={1}
      slagLabel="Uppgift"
      ikon={ikonen}
      akut={akut ? "Akut" : undefined}
      meta={meta}
      etikett={etikett}
      forvaltOppen={oppen}
      utfallning={text ? <p className="m-0">{text}</p> : undefined}
      bilagor={fil ? <a className="inline-flex min-h-8 items-center gap-1.5 rounded-sm px-2.5 text-meta text-ink-secondary ring-1 ring-line" href="#bilaga">{fil}</a> : undefined}
      knappar={text ? [{ id: "svara", etikett: "Svara", onClick: () => {} }, { id: "oppna", etikett: "Öppna ärendet", href: "#37" }, { id: "stang", etikett: "Stäng", onClick: () => {} }] : []}
    />
  );
}

function Inkorg() {
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-5">
      <h1 className="m-0 text-titel text-ink">Inkorg</h1>
      <Ops.OpsListradLista ariaLabel="Inkorg">
        <Inkorgsrad id="55" titel="Bank: 24 transaktioner utan kategori" datum="15 dec" nr="#55" typ="Ekonomi" etikett="Ny" ikonen={TREND} />
        <Inkorgsrad id="37" titel="Life Hub Public Header logo" datum="12 okt" nr="#37" typ="Uppgift" till="Till gruppen" etikett="Klar" akut ikonen={UPPGIFT} fil="LIFE HUB SMALL.png · 16 kB" text="Ny logga till de publika sidornas huvud. Den lilla varianten ska användas under 600 px." oppen />
        <Inkorgsrad id="35" titel="Bankkopplingar och betalningar" datum="12 okt" nr="#35" typ="Uppgift" till="Till gruppen" etikett="Klar" akut ikonen={UPPGIFT} text="Koppla banken till bokföringen." />
        <Inkorgsrad id="32" titel="Betala fakturor manuellt" datum="11 okt" nr="#32" typ="Uppgift" till="Till Prov Person" etikett="Klar" akut ikonen={UPPGIFT} />
        <Inkorgsrad id="45" titel="Prenumeration dras nu från företagskortet" datum="2 nov" nr="#45" typ="Uppgift" till="Till gruppen" etikett="Klar" ikonen={UPPGIFT} />
        <Inkorgsrad id="44" titel="Stäng det gamla kontot hos leverantören" datum="2 nov" nr="#44" typ="Uppgift" till="Till gruppen" etikett="Stängd" ikonen={UPPGIFT} />
      </Ops.OpsListradLista>
    </main>
  );
}

const lage = /** @type {any} */ (window).__listrad;
createRoot(/** @type {HTMLElement} */ (document.getElementById("root"))).render(lage === "inkorg" ? <Inkorg /> : <Idag />);
