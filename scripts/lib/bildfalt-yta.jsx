/** Ytan för bildfältet (cllp/lifehub.app#1840). Fotograferas av `bildfalt-montage.mjs`. */
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { OpsBildfalt, OpsField, OpsGruppFormular, OpsInput, OpsPanelFot, OpsButton, OpsSprakProvider } from "OPS_DIST";

/** Teckningar i stället för fotografier: montaget får inte hämta något. */
const NAMN = ["Hamnen", "Stranden", "Kyrkan", "Muren", "Torget", "Trädgården", "Fyren", "Raukarna", "Kajen", "Marknaden", "Vägen till badet", "Köket", "Matsalen", "Rum 1", "Rum 2"];
const teckning = (/** @type {number} */ i) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 90"><rect width="120" height="90" fill="hsl(${(i * 47) % 360} 35% 62%)"/><path d="M0 ${60 + (i % 4) * 4} L35 ${30 + (i % 5) * 5} L70 62 L95 ${40 + (i % 3) * 6} L120 66 V90 H0Z" fill="hsl(${(i * 47) % 360} 35% 38%)"/><circle cx="${20 + ((i * 17) % 80)}" cy="18" r="8" fill="hsl(45 70% 82%)"/></svg>`)}`;
const BILDER = NAMN.map((namn, i) => ({ id: `b${i}`, namn, bild: async () => (i === 6 ? null : teckning(i)) }));
const laddaUpp = () => new Promise(() => {});

function Yta() {
  const [en, setEn] = useState("");
  const [vald, setVald] = useState("b1");
  const [flera, setFlera] = useState(["b2", "b0", "b9"]);
  return (
    <OpsSprakProvider sprak="sv">
      <div className="mx-auto flex max-w-xl flex-col gap-6 p-6">
        <OpsField label="Namn"><OpsInput value="Pensionat Fyren" onChange={() => {}} /></OpsField>
        <div data-prov="tom"><OpsField label="Bild"><OpsBildfalt value={en} onChange={setEn} bilder={BILDER} onLaddaUpp={laddaUpp} /></OpsField></div>
        <div data-prov="en"><OpsField label="Bild" hint="Visas överst på sidan."><OpsBildfalt value={vald} onChange={setVald} bilder={BILDER} onLaddaUpp={laddaUpp} /></OpsField></div>
        <div data-prov="flera"><OpsField label="Bilder"><OpsBildfalt flera max={8} value={flera} onChange={setFlera} bilder={BILDER} onLaddaUpp={laddaUpp} /></OpsField></div>
        <div data-prov="tomt-bibliotek"><OpsField label="Omslag"><OpsBildfalt value="" onChange={() => {}} bilder={[]} onLaddaUpp={laddaUpp} /></OpsField></div>
        <OpsPanelFot onAvbryt={() => {}}><OpsButton variant="primary">Spara</OpsButton></OpsPanelFot>
      </div>
    </OpsSprakProvider>
  );
}

const GRUPP = { id: "g1", namn: "Pensionat Fyren", farg: "2", ikon: "hus", bild: "grupper/g1/a.png", beskrivning: "", ort: "Visby" };
function Grupp() {
  return (
    <OpsSprakProvider sprak="sv">
      <div className="mx-auto max-w-xl p-6">
        <OpsGruppFormular formId="g" grupp={/** @type {any} */ (GRUPP)} bildUrl={teckning(3)} onLaddaUppBild={laddaUpp} onTaBortBild={async () => {}} onSkapa={async () => ({ groupId: "g1" })} onSpara={async () => {}} sprak="sv" />
      </div>
    </OpsSprakProvider>
  );
}

createRoot(/** @type {HTMLElement} */ (document.getElementById("root"))).render(document.body.dataset.scen === "grupp" ? <Grupp /> : <Yta />);
