import { createRoot } from "react-dom/client";
import { useState } from "react";
import { OpsAppShell, OpsBrand, OpsButton, OpsCalendar, OpsDataProvider, OpsIconLink, createMemorySource } from "OPS_DIST";
import { MessageCircle, Settings } from "lucide-react";

const kalla = createMemorySource({});
const fasta = { idag: { href: "/idag" }, kalender: { href: "/kalender" }, hub: { href: "/verktyg" } };
const grupper = [{ id: "hem", namn: "Mitt hem", ikon: "hus", roll: "agare" }, { id: "prov", namn: "Provgrupp", ikon: "bok", roll: "medlem" }];
function Sida() {
  const [href, setHref] = useState("/idag");
  const [aktiv, setAktiv] = useState(window.__bottenprov.grupp);
  const navigera = (h, e) => { e.preventDefault(); setHref(h); };
  return <OpsDataProvider source={kalla}><OpsAppShell
    brand={<OpsBrand namn="LifeHub" bild={window.__bottenprov.bild} />}
    fasta={fasta}
    moduler={[{ href: "/meddelanden", label: "Meddelanden", icon: <MessageCircle /> }]}
    activeHref={href} onNavigate={navigera}
    grupper={{ lista: grupper, aktiv, hem: { etikett: "Mitt hem", onValj: () => setAktiv("hem") }, onValj: setAktiv }}
    meny={{ sektioner: [], onLoggaUt: () => {} }}
    actions={<OpsIconLink kvarIHuvudet href="/meddelanden" label="Meddelanden" icon={<MessageCircle />} badge={3} onNavigate={navigera} />}
    talk={{ onTalk: async () => ({ text: "Prov" }) }}
  ><div className="p-4" data-provvy={href}>
    {href === "/kalender" ? <OpsCalendar ariaLabel="Provkalender" entries={[]} monthsBack={0} monthsForward={0} today={new Date(2026, 11, 12)} verktygsradSlut={<OpsButton variant="ghost" iconOnly ariaLabel="Kalenderns inställningar"><Settings /></OpsButton>} /> : <><h1 className="text-rubrik">{href === "/idag" ? "Idag" : href === "/verktyg" ? "Verktyg" : "Meddelanden"}</h1><p>{grupper.find((g) => g.id === aktiv).namn}</p></>}
  </div></OpsAppShell></OpsDataProvider>;
}
createRoot(document.getElementById("root")).render(<Sida />);
