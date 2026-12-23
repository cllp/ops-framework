import { createRoot } from "react-dom/client";
import { OpsAppShell, OpsCalendar, OpsView } from "OPS_DIST";

/** Ytan för `check-sokfokus.mjs` (cllp/lifehub.app#1315): kalendern i skalet, som i appen på telefonen. */
const Ikon = () => <svg width={24} height={24} aria-hidden="true"><circle cx={12} cy={12} r={8} fill="none" stroke="currentColor" /></svg>;
const SkapaForm = () => <p>Formulär</p>;
const poster = Array.from({ length: 12 }, (_, i) => ({ id: `p${i}`, title: `Möte ${i + 1}`, date: `2026-12-${String(2 + i * 2).padStart(2, "0")}` }));

createRoot(document.getElementById("root")).render(
  <OpsAppShell
    brand="LIFE HUB"
    flytandeNavigering
    profilInnehall="A"
    profilNamn="Alfa Andersson"
    onProfil={() => {}}
    fasta={{ idag: { href: "/idag" }, kalender: { href: "/kalender" }, hub: { href: "/verktyg" } }}
    moduler={[{ href: "/meddelanden", label: "Meddelanden", icon: <Ikon /> }]}
    meny={{ onLoggaUt: async () => {}, sektioner: [] }}
    grupper={{ lista: [{ id: "g", namn: "Gruppen", ikon: "book-open", farg: "#c62828", typ: "delad" }], aktiv: "g", onValj: () => {} }}
    talk={{ onTalk: async () => ({ text: "Prov" }) }}
    skapa={{ handelse: { form: SkapaForm, katalog: null }, lage: "g", sparaEtikett: "Skicka in" }}
    flytandeSkapa={["/kalender"]}
    activeHref="/kalender"
    onNavigate={(href, e) => e.preventDefault()}
  >
    <OpsView>
      <OpsCalendar ariaLabel="Kalender" entries={poster} statusWords={{}} emptyText="Tomt" monthsBack={3} monthsForward={12} />
    </OpsView>
  </OpsAppShell>,
);
