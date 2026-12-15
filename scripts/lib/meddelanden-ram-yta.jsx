import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import * as Ops from "OPS_DIST";
const MeddelandeIkon = Ops.IKON_FOR.meddelande;

const modul = Ops.defineModule({ id: "meddelanden", namn: { sv: "Meddelanden", en: "Messages" }, nav: [], routes: [], samlingar: [], kallor: {}, skapar: [], hubb: { ikon: <MeddelandeIkon />, rutt: "/meddelanden", startsida: "lista", delar: [{ id: "lista", namn: { sv: "Inkorg", en: "Inbox" }, ikon: <MeddelandeIkon />, rutt: "/meddelanden/lista" }] } });
const kalla = Ops.createSamtalskalla({ kalla: Ops.createMemorySource({}) });
const medlemmar = [{ userId: "anna", namn: "Anna", typ: "person", status: "aktiv" }, { userId: "bo", namn: "Bo", typ: "person", status: "aktiv" }];
function App() {
  const [redo, setRedo] = useState(false);
  const [href, setHref] = useState("/meddelanden");
  const [valt, setValt] = useState(null);
  useEffect(() => { void (async () => { window.__qa = "start"; const s = await kalla.oppnaGrupp({ groupId: "g", uid: "anna" }); window.__qa = "grupp"; await kalla.skicka(s.id, { text: "Ett syntetiskt provmeddelande", av: "bo" }); window.__qa = "klar"; setRedo(true); })(); }, []);
  const navigera = (h, e) => { e?.preventDefault?.(); setHref(h); };
  if (!redo) return <p>Förbereder provdata</p>;
  return <Ops.OpsAppShell brand="LifeHub" flytandeNavigering profilInnehall="A" profilNamn="Alfa Andersson" onProfil={() => {}} meny={{ onLoggaUt: async () => {}, sektioner: [] }} fasta={{ idag: { href: "/idag" }, kalender: { href: "/kalender" }, hub: { href: "/verktyg" } }} moduler={[{ href: "/meddelanden", label: "Meddelanden", icon: <MeddelandeIkon /> }]} activeHref={href} onNavigate={navigera} grupper={{ lista: [{ id: "g", namn: "Alfa", roll: "agare" }], aktiv: "g", onValj: () => {} }}>
    <Ops.OpsMeddelanden kalla={kalla} uid="anna" groupId="g" gruppNamn="Alfa" medlemmar={medlemmar} valt={valt} onValj={setValt} ram={{ farAndra: true }} activeHref={href} modul={modul} tillbaka={{ hubHref: "/verktyg", etikett: "Meddelanden", onNavigate: navigera }} />
  </Ops.OpsAppShell>;
}
createRoot(document.getElementById("root")).render(<App />);
