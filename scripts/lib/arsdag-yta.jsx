import { createRoot } from "react-dom/client";
import { useState } from "react";
import * as Ops from "OPS_DIST";

/**
 * Ytan för jämförelsebilderna av dagrutan i årsvyn (cllp/lifehub.app#1502), med skissens dag: den 18 juni 2027 har tre poster i tre kalendrar. Allt är syntetiskt.
 */

const KALENDRAR = [
  { id: "barn", namn: "Barnveckor", farg: 2, forvald: true },
  { id: "stuga", namn: "Stugan", farg: 5 },
  { id: "jobb", namn: "Jobb", farg: 4 },
];
const kal = (id) => {
  const k = KALENDRAR.find((x) => x.id === id);
  return { id: k.id, namn: k.namn, farg: k.farg };
};
const nyckel = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const POSTER = [];
for (let v = 0; v < 52; v += 2) POSTER.push({ id: `b${v}`, title: "Barnen", date: nyckel(new Date(2027, 0, 4 + v * 7)), endDate: nyckel(new Date(2027, 0, 10 + v * 7)), kalender: kal("barn") });
POSTER.push(
  { id: "mid", title: "Midsommar i stugan", date: "2027-06-18", endDate: "2027-06-20", kalender: kal("stuga"), handelseId: "h-mid" },
  { id: "plan", title: "Planeringsdagar", date: "2027-06-17", endDate: "2027-06-18", kalender: kal("jobb"), handelseId: "h-plan" },
  { id: "skola", title: "Skolavslutning för Elsa", date: "2027-06-18", time: "09:00", not: "09:00", kalender: kal("barn"), handelseId: "h-skola" },
);

function Yta() {
  const [lagring] = useState(() => {
    const v = new Map();
    return { getItem: (n) => (v.has(n) ? v.get(n) : null), setItem: (n, x) => v.set(n, x) };
  });
  return (
    <main className="mx-auto flex min-h-dvh max-w-6xl flex-col px-3 py-3">
      <Ops.OpsCalendar ariaLabel="Kalender" today={new Date(2027, 5, 15, 12)} entries={POSTER} kalendrar={KALENDRAR} kalenderMinne="p:g" lagring={lagring} arsvy onOppnaHandelse={() => {}} />
    </main>
  );
}

createRoot(document.getElementById("root")).render(<Yta />);
window.__redo = true;
