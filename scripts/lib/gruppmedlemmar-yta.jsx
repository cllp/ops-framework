import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { OpsGruppSida } from "OPS_DIST";

function Yta() {
  const [besked, setBesked] = useState("");
  const personer = [{ id: "p1", namn: "Anna", roll: "agare" }, { id: "p2", namn: "Bo", roll: "medlem" }];
  const agenter = [{ id: "assistent", namn: "Gruppens assistent", status: "aktiv", undertext: "Gruppens AI" }, { id: "egen", namn: "Egen agent", status: "aktiv", undertext: "Din AI" }, { id: "konto", namn: "Agent med konto", status: "aktiv", konto: true, undertext: "Din AI" }];
  return <>
    <OpsGruppSida grupp={{ id: "prov", namn: "Provgrupp", roll: "agare" }} medlemmar={personer} agenter={agenter} medlemsAtgarder={(p) => p.id === "p2" ? [{ id: "skriv", etikett: "Skriv till Bo", onValj: () => setBesked("Bo") }] : []} onSkrivTillAgent={setBesked} agentAtgarder={(a) => a.id === "egen" ? [{ id: "ta-bort", etikett: "Ta bort ur gruppen", onValj: () => setBesked("Borttagning vald") }] : []} />
    <p role="status">{besked}</p>
  </>;
}
createRoot(document.getElementById("root")).render(<Yta />);
