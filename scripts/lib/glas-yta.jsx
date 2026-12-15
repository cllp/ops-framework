import { createRoot } from "react-dom/client";
import { useEffect, useState } from "react";
import * as Ops from "OPS_DIST";
import { BookOpen, CheckSquare, FileText, Inbox, Search, SlidersHorizontal, Wallet } from "lucide-react";

/**
 * Ytan för `check-glas.mjs` (cllp/lifehub.app#1351): skalet med den flytande bottenraden, TALK och det flytande plusset, och Idag som en
 * egen rullyta (`OpsScrollArea`) med många rader och tät text bakom kapslarna. En rad med en källa öppnar panelen (`OpsRadPanel`) med lång text
 * och en knapprad. Allt är syntetiskt. `window.__glas.innehall` = "rader" (Idag) eller "skapa" (Nytt ärende, en panel med knapprad).
 */

const KALLOR = {
  paminnelse: {
    etikett: "Påminnelse",
    atgarder: () => [
      { id: "klar", etikett: "Klar", onClick: () => {} },
      { id: "rutin", etikett: "Öppna rutinen", href: "#rutin" },
    ],
    dela: () => ({ onClick: () => {} }),
  },
};

const LANG = "Ljudkollen börjar en timme före insläpp. Mixern i rum B behöver nya kablar, och scenen ska vara tom klockan sex. ";

const RADER = Array.from({ length: 28 }, (_, i) => ({
  id: i === 0 ? "paminnelse:forsta" : `rad-${i}`,
  title: ["Ljudkoll inför spelningen", "Faktura till Visby Kakel", "Repetition i Visby", "Kallelse till årsmöte", "Bokning av lokal i juli", "Styrelsemöte fredag"][i % 6] + ` ${i + 1}`,
  daysLeft: i % 9,
  when: i % 9 === 0 ? "Idag" : `Om ${i % 9} dagar`,
  kind: ["Påminnelse", "Faktura", "Möte"][i % 3],
  details: i === 0 ? <div className="flex flex-col gap-3">{Array.from({ length: 14 }, (_, j) => <p key={j} className="m-0 text-brod">{LANG}</p>)}<p className="m-0 text-brod" data-sista-raden="">Sista raden i panelen.</p></div> : undefined,
}));

/** Tät text och accentytor, det svåraste glaset ska hålla kontrasten över. Ligger sist i listan. */
function Tatt() {
  return (
    <div data-glas-tatt="" className="flex flex-col gap-1 px-4 py-4">
      {Array.from({ length: 10 }, (_, i) => (
        <p key={i} className={i % 3 === 1 ? "m-0 rounded-base bg-accent px-3 py-2 text-rubrik font-bold text-accent-contrast" : "m-0 text-rubrik leading-tight font-bold text-ink"}>
          Kraftig rubrik över hela raden {i + 1} med tät text
        </p>
      ))}
      <p data-sista-idag="" className="m-0 text-brod text-ink">Sista raden i Idag.</p>
    </div>
  );
}

function SkapaForm({ formId }) {
  return (
    <form id={formId} className="flex flex-col gap-3" onSubmit={(e) => e.preventDefault()}>
      {Array.from({ length: 12 }, (_, i) => <p key={i} className="m-0 text-brod">{LANG}</p>)}
      <p data-sista-skapa="" className="m-0 text-brod">Sista raden i formuläret.</p>
    </form>
  );
}

/** Öppnar Nytt ärende när sidan laddas, för mätningen av skapa-panelen. */
function OppnaSkapa() {
  const oppna = Ops.useOppnaSkapa();
  useEffect(() => {
    oppna("handelse");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}

const modul = (id, namn, Ikon) =>
  Ops.defineModule({ id, namn: { sv: namn, en: namn }, nav: [], routes: [], samlingar: [], kallor: {}, skapar: [], hubb: { ikon: <Ikon />, rutt: `/${id}`, startsida: "lista", delar: [{ id: "lista", namn: { sv: namn, en: namn }, ikon: <Ikon />, rutt: `/${id}/lista` }] } });
const MODULER = [modul("bibliotek", "Bibliotek", BookOpen), modul("arenden", "Ärenden", CheckSquare), modul("ekonomi", "Ekonomi", Wallet), modul("dokument", "Dokument", FileText), modul("meddelanden", "Meddelanden", Inbox)];
/** Personens fästa verktyg, så att kortet har Anpassa som i appen. */
const PERSONLIGA = {
  omfattning: "u1|g",
  poster: MODULER.map((m) => ({ href: `/${m.id}`, label: m.namn.sv, icon: m.hubb.ikon })),
  valda: ["/bibliotek", "/arenden"],
  ordning: [],
  onSpara: async () => {},
};
const GRUPPER = [
  { id: "g", namn: "Alfa", roll: "agare" },
  { id: "b", namn: "Bandet", roll: "medlem" },
  { id: "f", namn: "Föreningen", roll: "medlem" },
  { id: "k", namn: "Kulturrum", roll: "medlem" },
  { id: "m", namn: "Marknaden", roll: "medlem" },
];
/** En sida som rullar dokumentet (inga fasta element): toningen börjar direkt under toppraden. */
function Sida() {
  return (
    <div data-glas-sida="" className="flex flex-col gap-3 px-4 py-2">
      {Array.from({ length: 30 }, (_, i) => (
        <p key={i} className="m-0 rounded-base bg-raised px-4 py-3 text-brod text-ink">Rad {i + 1} på en sida som rullar hela dokumentet.</p>
      ))}
    </div>
  );
}

function Kalender() {
  const [lagring] = useState(() => {
    const v = new Map();
    return { getItem: (n) => (v.has(n) ? v.get(n) : null), setItem: (n, x) => v.set(n, x) };
  });
  const poster = Array.from({ length: 40 }, (_, i) => ({ id: `k${i}`, date: `2026-${String(10 + Math.floor(i / 14)).padStart(2, "0")}-${String((i % 14) * 2 + 1).padStart(2, "0")}`, title: `Post ${i + 1}` }));
  return <Ops.OpsCalendar ariaLabel="Kalender" today={new Date(2026, 10, 15, 12)} monthsBack={1} monthsForward={1} entries={poster} lagring={lagring} onSkapa={() => {}} />;
}

const samtalskalla = Ops.createSamtalskalla({ kalla: Ops.createMemorySource({}) });
const CHATTMODUL = MODULER.find((m) => m.id === "meddelanden");
const MEDLEMMAR = [{ userId: "anna", namn: "Anna", typ: "person", status: "aktiv" }, { userId: "bo", namn: "Bo", typ: "person", status: "aktiv" }];

/** Gruppens samtal med skrivfältet längst ned, för mätningen av Skicka mot mikrofonen (cllp/lifehub.app#1360). */
function Chatt({ navigera, href }) {
  const [valt, setValt] = useState(null);
  useEffect(() => {
    void (async () => {
      const s = await samtalskalla.oppnaGrupp({ groupId: "g", uid: "anna" });
      await samtalskalla.skicka(s.id, { text: "Ett syntetiskt provmeddelande", av: "bo" });
      setValt(s.id);
    })();
  }, []);
  if (!valt) return <p>Förbereder provdata</p>;
  return <Ops.OpsMeddelanden kalla={samtalskalla} uid="anna" groupId="g" gruppNamn="Alfa" medlemmar={MEDLEMMAR} valt={valt} onValj={setValt} ram={{ farAndra: true }} activeHref={href} modul={CHATTMODUL} tillbaka={{ hubHref: "/verktyg", etikett: "Meddelanden", onNavigate: navigera }} />;
}

function App() {
  const prov = window.__glas;
  const [href, setHref] = useState(prov.innehall === "kalender" ? "/kalender" : prov.innehall === "sida" ? "/sida" : prov.innehall === "chatt" ? "/meddelanden" : "/idag");
  const navigera = (h, e) => {
    e?.preventDefault?.();
    setHref(h);
  };
  return (
    <Ops.OpsAppShell
      brand="LifeHub"
      flytandeNavigering
      profilInnehall="A"
      profilNamn="Alfa Andersson"
      onProfil={() => {}}
      meny={{ onLoggaUt: async () => {}, sektioner: [] }}
      fasta={{ idag: { href: "/idag" }, kalender: { href: "/kalender" }, hub: { href: "/verktyg" } }}
      moduler={[{ href: "/meddelanden", label: "Meddelanden", icon: <Inbox /> }]}
      activeHref={href}
      onNavigate={navigera}
      grupper={{ lista: GRUPPER, aktiv: "g", onValj: () => {} }}
      apparArk={{ moduler: MODULER, grupp: { moduler: MODULER.map((m) => m.id) }, farAndra: false }}
      personligaVerktyg={PERSONLIGA}
      actions={<Ops.OpsIconLink kvarIHuvudet href="/sok" label="Sök" icon={<Search />} onNavigate={navigera} />}
      talk={{ onTalk: async () => ({ text: "Prov" }) }}
      skapa={{ handelse: { form: SkapaForm, katalog: null }, lage: "g", sparaEtikett: "Skicka in" }}
      flytandeSkapa={["/idag", "/kalender"]}
      radkallor={KALLOR}
    >
      {prov.innehall === "skapa" ? <OppnaSkapa /> : null}
      <Ops.OpsView>
        {href === "/kalender" ? (
          <Kalender />
        ) : href === "/meddelanden" ? (
          <Chatt navigera={navigera} href={href} />
        ) : href === "/idag" ? (
          <>
            {/* Det fasta elementet under toppraden, som appens Idag/Kommande och filterknappen. Listan rullar under det och tonar in under dess underkant. */}
            <div data-glas-fast="" className="flex items-center gap-2 px-4 pt-2 pb-2">
              <Ops.OpsSegmented ariaLabel="Visa" value="idag" onChange={() => {}} options={[{ value: "idag", label: "Idag" }, { value: "kommande", label: "Kommande" }]} />
              <span className="ml-auto inline-flex"><Ops.OpsButton variant="ghost" iconOnly ariaLabel="Filter"><SlidersHorizontal /></Ops.OpsButton></span>
            </div>
            <Ops.OpsScrollArea>
              <Ops.OpsEventList events={RADER} radkallor={KALLOR} ariaLabel="Idag" />
              <Tatt />
            </Ops.OpsScrollArea>
          </>
        ) : (
          <Sida />
        )}
      </Ops.OpsView>
    </Ops.OpsAppShell>
  );
}

createRoot(document.getElementById("root")).render(<App />);
