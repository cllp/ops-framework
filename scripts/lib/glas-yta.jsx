import { createRoot } from "react-dom/client";
import { useEffect, useState } from "react";
import * as Ops from "OPS_DIST";
import { Inbox, Search } from "lucide-react";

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

function App() {
  const prov = window.__glas;
  const [href, setHref] = useState("/idag");
  const navigera = (h, e) => {
    e?.preventDefault?.();
    setHref(h);
  };
  return (
    <Ops.OpsAppShell
      brand="LifeHub"
      flytandeNavigering
      profilInnehall="A"
      meny={{ onLoggaUt: async () => {}, sektioner: [] }}
      fasta={{ idag: { href: "/idag" }, kalender: { href: "/kalender" }, hub: { href: "/verktyg" } }}
      moduler={[{ href: "/meddelanden", label: "Meddelanden", icon: <Inbox /> }]}
      activeHref={href}
      onNavigate={navigera}
      grupper={{ lista: [{ id: "g", namn: "Alfa", roll: "agare" }, { id: "b", namn: "Bandet", roll: "medlem" }], aktiv: "g", onValj: () => {} }}
      actions={<Ops.OpsIconLink kvarIHuvudet href="/sok" label="Sök" icon={<Search />} onNavigate={navigera} />}
      talk={{ onTalk: async () => ({ text: "Prov" }) }}
      skapa={{ handelse: { form: SkapaForm, katalog: null }, lage: "g", sparaEtikett: "Skicka in" }}
      flytandeSkapa={["/idag"]}
      radkallor={KALLOR}
    >
      {prov.innehall === "skapa" ? <OppnaSkapa /> : null}
      <Ops.OpsView>
        <h1 className="m-0 px-4 pt-2 text-rubrik">Idag</h1>
        <Ops.OpsScrollArea>
          <Ops.OpsEventList events={RADER} radkallor={KALLOR} ariaLabel="Idag" />
          <Tatt />
        </Ops.OpsScrollArea>
      </Ops.OpsView>
    </Ops.OpsAppShell>
  );
}

createRoot(document.getElementById("root")).render(<App />);
