import { useState } from "react";
import { createRoot } from "react-dom/client";
import { OpsAppShell, OpsCalendar, OpsSpelaKnapp, OpsView } from "OPS_DIST";

/** Ytan för `check-navigering-skroll.mjs`: kalenderns månad i skalet. `window.__val` sätts före sidan laddas. */
const val = window.__val ?? {};
const Ikon = () => <svg width={24} height={24} aria-hidden="true"><circle cx={12} cy={12} r={8} fill="none" stroke="currentColor" /></svg>;
const SkapaForm = () => <p>Formulär</p>;
const poster = Array.from({ length: 12 }, (_, i) => ({ id: `p${i}`, title: `Möte ${i + 1}`, date: `2026-12-${String(2 + i * 2).padStart(2, "0")}` }));

/** En tyst ljudfil på två sekunder, så att skalet ritar sin riktiga spelrad. */
function tystLjud() {
  const antal = 16000;
  const b = new DataView(new ArrayBuffer(44 + antal));
  const skriv = (plats, text) => [...text].forEach((t, i) => b.setUint8(plats + i, t.charCodeAt(0)));
  skriv(0, "RIFF"); b.setUint32(4, 36 + antal, true); skriv(8, "WAVEfmt "); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true);
  b.setUint32(24, 8000, true); b.setUint32(28, 8000, true); b.setUint16(32, 1, true); b.setUint16(34, 8, true); skriv(36, "data"); b.setUint32(40, antal, true);
  for (let i = 0; i < antal; i++) b.setUint8(44 + i, 128);
  return URL.createObjectURL(new Blob([b], { type: "audio/wav" }));
}
const spar = { id: "s1", namn: "Inspelning", src: tystLjud() };

function Sida() {
  const [pa, setPa] = useState(true);
  return (
    <OpsAppShell
      brand="LIFE HUB"
      {...(val.klassisk ? { nav: [{ href: "/idag", label: "Idag", icon: <Ikon /> }, { href: "/kalender", label: "Kalender", icon: <Ikon /> }] } : {
        flytandeNavigering: true,
        profilInnehall: "A",
        profilNamn: "Alfa Andersson",
        onProfil: () => {},
        fasta: { idag: { href: "/idag" }, kalender: { href: "/kalender" }, hub: { href: "/verktyg" } },
        moduler: [{ href: "/meddelanden", label: "Meddelanden", icon: <Ikon /> }],
      })}
      meny={{ onLoggaUt: async () => {}, sektioner: [] }}
      grupper={{ lista: [{ id: "g", namn: "Gruppen", ikon: "book-open", farg: "#c62828", typ: "delad" }], aktiv: "g", onValj: () => {} }}
      talk={{ onTalk: async () => ({ text: "Prov" }) }}
      skapa={{ handelse: { form: SkapaForm, katalog: null }, lage: "g", sparaEtikett: "Skicka in" }}
      flytandeSkapa={["/kalender"]}
      activeHref="/kalender"
      onNavigate={(href, e) => e.preventDefault()}
    >
      <OpsView>
        <div className="flex h-11 items-center gap-3">
          {val.spelrad ? <OpsSpelaKnapp spar={spar} /> : null}
          <button type="button" onClick={() => setPa((v) => !v)}>Växla valet</button>
          <input aria-label="Fält" className="w-24" />
        </div>
        <OpsCalendar ariaLabel="Kalender" entries={poster} statusWords={{}} emptyText="Tomt" monthsBack={3} monthsForward={12} navigeringVidSkroll={pa} />
      </OpsView>
    </OpsAppShell>
  );
}

createRoot(document.getElementById("root")).render(<Sida />);
