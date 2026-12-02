import { createRoot } from "react-dom/client";
import { useState } from "react";
import * as Ops from "OPS_DIST";

/**
 * Ytan för skärmbilderna av "Vilka var med?" (0.285.0, cllp/lifehub.app#1067, `scripts/deltagande-montage.mjs`). Händelsepanelen för en passerad
 * Sammankomst, med deltagandet på sin plats. Allt är syntetiskt. `window.__deltagandeLage` väljer läget: `knapp` (inget utfall, ledaren tittar),
 * `dialog` (dialogen öppnad av montaget) och `genomford` (utfallet sparat, en medlem tittar).
 */

const PERSONER = [
  { id: "uid-anna", namn: "Anna Lind" },
  { id: "uid-bo", namn: "Bo Ek" },
  { id: "uid-cecilia", namn: "Cecilia Holm" },
  { id: "uid-david", namn: "David Berg" },
  { id: "uid-eva", namn: "Eva Sjö" },
  { id: "g_" + "a".repeat(40), namn: "Omar Haddad", gast: true },
];
const SVAR = [
  { id: "uid-anna", svar: "kommer" },
  { id: "uid-bo", svar: "kommer" },
  { id: "uid-cecilia", svar: "kommer" },
  { id: "uid-david", svar: "kommerInte" },
  { id: "uid-eva", svar: "kommer" },
];
const HANDELSE = { id: "h1", titel: "Gitarr nybörjare", datum: "2026-12-01", tid: "18:00", slutTid: "20:00", typ: { namn: "Sammankomst" }, grupp: "Gitarr nybörjare", plats: "Studiecentrum, sal 3" };

function App() {
  const lage = window.__deltagandeLage ?? "knapp";
  const genomford = lage === "genomford";
  const [rader] = useState(genomford ? PERSONER.map((p, i) => ({ id: p.id, deltog: i !== 3 && i !== 5 })) : []);
  const handelse = genomford ? { ...HANDELSE, utfall: { start: "2026-12-01T18:00", slut: "2026-12-01T19:45" } } : HANDELSE;
  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col px-3 py-3">
      <Ops.OpsHandelsePanel
        handelse={handelse}
        onTillbaka={() => {}}
        deltagande={
          <Ops.OpsDeltagande handelse={handelse} personer={PERSONER} rader={rader} svar={SVAR} kanRapportera={!genomford} onSpara={() => new Promise(() => {})} nu="2026-12-01T20:30" />
        }
      />
    </main>
  );
}

createRoot(document.getElementById("root")).render(<App />);
