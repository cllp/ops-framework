import { createRoot } from "react-dom/client";
import { useState } from "react";
import { OpsAppShell, OpsBrand, OpsButton, OpsCalendar, OpsDataProvider, OpsIconLink, createMemorySource } from "OPS_DIST";
import { Settings, MessageCircle } from "lucide-react";

const kalla = createMemorySource({});
const fasta = { idag: { href: "/idag" }, kalender: { href: "/kalender" }, hub: { href: "/verktyg" }, meddelanden: { href: "/meddelanden", badge: 3 } };
const grupp = { id: "provgrupp", namn: { sv: "Provgrupp", en: "Test group" }, farg: "3", ikon: "bok" };

function Sida() {
  const [href, setHref] = useState("/idag");
  const [infalld, setInfalld] = useState(false);
  const navigera = (href, e) => { e.preventDefault(); setHref(href); };
  return (
    <OpsDataProvider source={kalla}>
      <OpsAppShell
        brand={<OpsBrand namn="Provmärke" bild={window.__dagprov.bild} />}
        fasta={fasta}
        moduler={[]}
        activeHref={href}
        onNavigate={navigera}
        grupper={{ lista: [grupp], aktiv: grupp.id, onValj: () => {}, infalld, onInfalld: setInfalld }}
        snabbmenyer
        apparArk={{ moduler: [], grupp: { moduler: [] }, farAndra: false }}
        talk={{ onTalk: async () => ({ text: "Prov" }) }}
        skapa={{ handelse: { katalog: null, form: (props) => <p data-provad-dag={props.datum ?? ""}>Ny händelse</p> } }}
        actions={<OpsIconLink kvarIHuvudet href="/meddelanden" label="Meddelanden" icon={<MessageCircle />} badge={3} onNavigate={navigera} />}
      >
        <div className="p-4" data-provvy={href}>
          {href === "/kalender" ? <OpsCalendar ariaLabel="Provkalender" entries={[]} monthsBack={0} monthsForward={0} today={new Date(2026, 11, 10)} onSkapa={(dagar) => window.__dagprov.skapad = dagar} verktygsradSlut={<OpsButton variant="ghost" iconOnly ariaLabel="Kalenderns inställningar"><Settings size={22} /></OpsButton>} /> : <h1 className="text-rubrik">{href === "/idag" ? "Idag" : "Meddelanden"}</h1>}
        </div>
      </OpsAppShell>
    </OpsDataProvider>
  );
}
createRoot(document.getElementById("root")).render(<Sida />);
