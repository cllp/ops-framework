/**
 * Mätytan för `check-linjering.mjs` (0.287.0), med det CP fotograferade 2026-12-02: vyhuvudet med frågetecken och banderollen med
 * knapp ur Viktiga datum, och Bolagets lista i Ekonomi med en Ändra-knapp i varje värde som i appen. Komponenterna är paketets dist, inte kopior.
 */
import { createRoot } from "react-dom/client";
import * as Ops from "OPS_DIST";

const RADER = [
  ["Firma", "Claes Philip Staiger AB"],
  ["Organisationsnummer", "5568330673"],
  ["Säte", "Visby"],
  ["Räkenskapsår", "Kalenderår (1 jan till 31 dec)"],
  ["Redovisningsmetod", "Wint nu, Bokio Business plus Mynt från 2026-11-01"],
  ["Momsregistreringsnummer", "SE556833067301"],
  ["SNI-kod", "62.201"],
  ["Adress", "SLOTTSBACKEN 3 A, 621 57 VISBY"],
  ["Fakturaserie", "Wint sista 0119227; Bokio från 2026-11-01, senaste 119228"],
  ["Momsperiod", "månadsmoms"],
];

function App() {
  return (
    <div style={{ maxWidth: 880, margin: "0 auto", padding: 16 }}>
      <div data-vyhuvud-yta>
        <Ops.OpsViewHeader title="Viktiga datum" description="Bolagets datum hos Skatteverket och Bolagsverket de kommande tolv månaderna, räknade ur uppgifterna i Bolaget." />
      </div>
      <div data-banderoll-yta className="mb-6">
        <Ops.OpsBanner tone="info" title="Saknas i Bolaget: anställda" action={<Ops.OpsButton variant="primary" onClick={() => {}}>Öppna Bolaget</Ops.OpsButton>} />
      </div>
      <Ops.OpsAttributes
        ariaLabel="Identitet och moms"
        rows={RADER.map(([label, varde]) => ({
          label,
          value: (
            <span className="flex flex-wrap items-baseline justify-between gap-x-2">
              <span data-varde>{varde}</span>
              <Ops.OpsButton size="sm" variant="ghost" onClick={() => {}}>Ändra</Ops.OpsButton>
            </span>
          ),
        }))}
      />
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
