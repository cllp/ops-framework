import { createRoot } from "react-dom/client";
import { useState } from "react";
import * as Ops from "OPS_DIST";
const GRUPP = "provgrupp";
const MAL = Ops.platsBibliotek(GRUPP, "protokoll");
const PLATSER = [{ id: GRUPP, namn: "Provgrupp" }, { id: MAL, namn: "Protokoll" }];
const av = { uid: "provperson", namn: "Mätperson", typ: "manniska", kalla: "bibliotek" };
const bas = ["Anteckning att flytta", "Budget", "Mötesanteckningar", "Dagordning", "Årsplan"].map((rubrik, i) => ({
  id: `p${i+1}`, ...Ops.byggPost({ groupId: GRUPP, typ: "anteckning", rubrik, text: "Påhittad mätdata.", skapadAv: av, skapad: 1700000000000, andrad: 1700000000000 }),
}));
function Yta() {
  const [poster, setPoster] = useState(bas);
  const [plats, setPlats] = useState(GRUPP);
  const onDela = ({ id, groupId }) => new Promise((resolve, reject) => {
    // Ett styrt serversvar, enbart i mätappen. Ingenting når nätet.
    window.__flyttProv = {
      neka: () => reject(new Error("Flytten nekades av servern")),
      kvittera: () => { setPoster(alla => alla.map(p => p.id === id ? { ...p, groupId } : p)); resolve(); },
    };
  });
  return <main className="mx-auto flex max-w-5xl flex-col gap-4 p-4">
    <h1 className="text-rubrik">Bibliotek</h1>
    <Ops.OpsBibliotek poster={poster.filter(p => p.groupId === plats)} jag={{uid:av.uid,roll:"medlem"}} grupper={PLATSER} platser={PLATSER} plats={plats} onPlats={setPlats} onDela={onDela} onOppna={()=>{}} onStang={()=>{}} onSkapa={()=>{}} onSpara={()=>{}} onRadera={()=>{}} hubHref="/hub" />
  </main>;
}
createRoot(document.getElementById("root")).render(<Yta />);
