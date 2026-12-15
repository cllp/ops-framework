import { createRoot } from "react-dom/client";
import { useState } from "react";
import { OpsAppShell, OpsBrand, OpsButton, OpsCalendar, OpsDataProvider, OpsEventList, OpsIconLink, createMemorySource } from "OPS_DIST";
import { HelpCircle, History, MessageCircle, Settings } from "lucide-react";

/*
 * Ytan för åtta-felen-passet (0.329.0, cllp/lifehub.app#1366): skalet med bottenraden och, under Idag, en radlista med långtryck och, under Kalender, en
 * kalender med kalendrar, typer och status i verktygsraden. Allt är syntetiskt.
 */
const inspelare = { starta: () => Promise.resolve(), stoppa: () => Promise.resolve({ blob: new Blob(["ljud"], { type: "audio/webm" }), mimeType: "audio/webm", sekunder: 3 }), kasta: () => {}, niva: () => 0.4 };
const kalla = createMemorySource({});
const fasta = { idag: { href: "/idag" }, kalender: { href: "/kalender" }, hub: { href: "/verktyg" } };
const grupper = [{ id: "hem", namn: "Mitt hem", ikon: "hus", roll: "agare" }];
// Antalet kalendrar kommer från `window.__atta.kalendrar`: en lång lista är det som gör rullgardinen högre än utrymmet under knappen.
const ANTAL = window.__atta?.kalendrar ?? 2;
const KALENDRAR = [
  { id: "hem", namn: "Mitt hem", farg: 3, grupp: true, forvald: true },
  ...Array.from({ length: ANTAL - 1 }, (_, i) => ({ id: `k${i}`, namn: `Barnveckor ${i + 1}`, farg: (i % 6) + 1 })),
];
const POSTER = [
  { id: "a", date: "2026-12-14", title: "Möte med banken", typ: "mote", status: "oppet" },
  { id: "b", date: "2026-12-16", title: "Skicka fakturan", typ: "uppgift", status: "pagar" },
];
const HANDELSER = Array.from({ length: 8 }, (_, i) => ({ id: `paminnelse:p${i}`, title: `Påminnelse nummer ${i + 1}`, daysLeft: i, when: i === 0 ? "Idag" : `Om ${i} dagar`, kind: "Påminnelse" }));
const RADKALLOR = { paminnelse: { etikett: "Påminnelse", atgarder: () => [{ id: "klar", etikett: "Klar", onClick: () => {} }], dela: () => ({ skal: "Påminnelser delas inte ännu." }) } };
const minne = () => { const v = new Map(); return { getItem: (n) => (v.has(n) ? v.get(n) : null), setItem: (n, x) => v.set(n, x) }; };

function Sida() {
  const [href, setHref] = useState(window.__atta?.start || "/idag");
  const [lagring] = useState(minne);
  const navigera = (h, e) => { e?.preventDefault?.(); setHref(h); };
  return (
    <OpsDataProvider source={kalla}>
      <OpsAppShell
        brand={<OpsBrand namn="LifeHub" />}
        flytandeNavigering
        profilInnehall="A"
        profilNamn="Alfa Andersson"
        onProfil={() => {}}
        fasta={fasta}
        moduler={[{ href: "/meddelanden", label: "Meddelanden", icon: <MessageCircle /> }]}
        activeHref={href}
        onNavigate={navigera}
        grupper={{ lista: grupper, aktiv: "hem", hem: { etikett: "Mitt hem", onValj: () => {} }, onValj: () => {} }}
        meny={{
          onLoggaUt: async () => {},
          appVersion: "My v1.0.1945",
          sektioner: [
            // Ingen egen rad "Min profil": profilen står överst i menyn sedan cllp/lifehub.app#1343 (`profilNamn`, `onProfil`).
            [{ key: "utseende", etikett: "Utseende", undervy: <p>Tema</p> }],
            [{ key: "aktivitet", etikett: "Aktivitet", ikon: <History size={20} />, undervy: <p>Aktivitet</p> }, { key: "installningar", etikett: "Inställningar", ikon: <Settings size={20} />, onClick: () => {} }, { key: "hjalp", etikett: "Hjälp", ikon: <HelpCircle size={20} />, onClick: () => {} }],
          ],
        }}
        actions={<OpsIconLink kvarIHuvudet href="/meddelanden" label="Meddelanden" icon={<MessageCircle />} badge={3} onNavigate={navigera} />}
        talk={{ inspelare, onTalk: async () => {} }}
        skapa={{ lage: "hem", handelse: { form: ({ formId }) => <form id={formId} />, katalog: null }, arende: ({ formId }) => <form id={formId} /> }}
        flytandeSkapa={["/idag", "/kalender"]}
        radkallor={RADKALLOR}
      >
        <div className="p-4" data-provvy={href}>
          {href === "/kalender" ? (
            <OpsCalendar
              ariaLabel="Provkalender"
              entries={POSTER}
              typer={[{ id: "mote", namn: "Möte" }, { id: "uppgift", namn: "Uppgift" }]}
              statusWords={{ oppet: "Öppet", pagar: "Pågår" }}
              kalendrar={KALENDRAR}
              kalenderMinne="person:hem"
              lagring={lagring}
              monthsBack={0}
              monthsForward={0}
              today={new Date(2026, 11, 15, 12)}
              onHanteraKalendrar={() => {}}
              onSkapa={() => {}}
              tillganglighet={{ pa: false, onByt: () => {} }}
              verktygsradSlut={<OpsButton variant="ghost" iconOnly ariaLabel="Kalenderns inställningar"><Settings /></OpsButton>}
            />
          ) : (
            <OpsEventList events={HANDELSER} radkallor={RADKALLOR} ariaLabel="Idag" rader tidsrubriker />
          )}
        </div>
      </OpsAppShell>
    </OpsDataProvider>
  );
}
createRoot(document.getElementById("root")).render(<Sida />);
