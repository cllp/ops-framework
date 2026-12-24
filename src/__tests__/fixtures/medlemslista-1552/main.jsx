import { createRoot } from "react-dom/client";
import { OpsMedlemslista } from "../../../components/OpsMedlemslista.jsx";
import "./index.css";

createRoot(document.getElementById("rot")).render(
  <div style={{ width: 390 }}>
    <OpsMedlemslista
      personer={[
        { id: "kim", namn: "Kim", roll: "agare" },
        { id: "bo", namn: "Bo", roll: "medlem", atgarder: [{ id: "roll", etikett: "Gör till admin", onValj: () => {} }] },
      ]}
      agenter={[{ id: "agent_grok", namn: "Grok Lead", undertext: "Kims AI · vilande", atgarder: [{ id: "ta-bort", etikett: "Ta bort ur gruppen", onValj: () => {} }] }]}
    />
  </div>,
);
