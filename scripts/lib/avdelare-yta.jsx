/*
 * Ytan för före- och efterbilderna av de sista avdelarna (cllp/lifehub.app#1312, `scripts/avdelare-montage.mjs`): de delar som
 * `skalyta-entry.jsx` inte redan ritar. Scenen väljs med `window.__skal`. `OPS_SRC` är källan som ritas (före eller efter).
 */
import { createRoot } from "react-dom/client";
import * as Ops from "OPS_SRC/index.js";
import { OpsLaddaSkelett } from "OPS_SRC/components/OpsLaddaSkelett.jsx";
import { GastVaxlare } from "OPS_SRC/components/GastVaxlare.jsx";
import { KartaInfo } from "OPS_SRC/components/KartaInfo.jsx";
import { ORD_OPSKARTA } from "OPS_SRC/components/OpsKarta.jsx";
import { ORD_KARTVY } from "OPS_SRC/lib/kartord.js";
import { forvalda } from "OPS_SRC/lib/ord.js";

const s = window.__skal;
const nix = () => {};
const KARTLAGREN = [{ typ: "Scen", etikett: "Scener", antal: 4 }, { typ: "Replokal", etikett: "Replokaler", antal: 1 }, { typ: "Förråd", etikett: "Förråd", antal: 0 }];
const KARTPLATSER = ["Stora scenen", "Lilla scenen", "Källaren", "Torget", "Replokalen"].map((namn, i) => ({ nr: i, nyckel: `p${i}`, namn, typ: i < 4 ? "Scen" : "Replokal", status: ["klar", "oppen", "", "", ""][i], farg: ["#416049", "#8f7223", "#4e7558", "#4e7558", "#1c4e63"][i], ikon: "plats", lngLat: [18, 57], feature: { type: "Feature", properties: { namn }, geometry: { type: "Point", coordinates: [18, 57] } } }));
const Sida = ({ children }) => <div className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-6">{children}</div>;
const Rubrik = ({ children }) => <h2 className="m-0 text-etikett font-semibold text-ink-secondary">{children}</h2>;
const MD = "> Ett citat ur ett beslut.\n\nText före linjen.\n\n---\n\nText efter linjen.\n\n| Post | Belopp |\n|---|---|\n| Intäkter | 412 000 |\n| Kostnader | 389 000 |\n| Resultat | 23 000 |";

function Scen() {
  if (s === "listor") {
    return (
      <Sida>
        <Rubrik>Lista</Rubrik>
        <Ops.OpsCard>
          <Ops.OpsList ariaLabel="Exempel">
            {["Ring revisorn", "Lämna bilen på service", "Skicka fakturan"].map((t) => (
              <Ops.OpsListRow key={t} interactive onClick={nix}>
                <span className="text-etikett text-ink">{t}</span>
              </Ops.OpsListRow>
            ))}
          </Ops.OpsList>
        </Ops.OpsCard>
        <Rubrik>Tabell</Rubrik>
        <Ops.OpsCard>
          <Ops.OpsTable
            caption="Kostnader"
            hideCaption
            columns={[{ key: "namn", label: "Post" }, { key: "jan", label: "Januari", numeric: true }, { key: "feb", label: "Februari", numeric: true }]}
            rows={["Lokal", "Programvara", "Resor", "Försäkring"].map((namn, i) => ({ id: namn, namn, jan: `${(i + 1) * 1200} kr`, feb: `${(i + 1) * 900} kr` }))}
          />
        </Ops.OpsCard>
        <Rubrik>Uppdelning</Rubrik>
        <Ops.OpsBreakdown onToggle={nix} total={{ label: "Summa per månad", value: "12 400 kr" }} groups={[{ id: "a", label: "Lokal", value: "8 000 kr", on: true }, { id: "b", label: "Programvara", value: "4 400 kr", on: true }]} />
        <Ops.OpsShareChart ariaLabel="Fördelning" segments={[{ id: "a", label: "Lokal", value: 8000, display: "8 000 kr", details: "Hyra och el, betalas månadsvis." }, { id: "b", label: "Programvara", value: 4400, display: "4 400 kr", details: "Licenser." }]} />
        <Rubrik>Text</Rubrik>
        <Ops.OpsMarkdown text={MD} />
        <Ops.OpsTabs ariaLabel="Delar" value="a" onChange={nix} tabs={[{ id: "a", label: "Översikt" }, { id: "b", label: "Historik" }]}>
          <Ops.OpsTabPanel id="a"><p className="m-0 text-etikett text-ink">Innehållet under fliken.</p></Ops.OpsTabPanel>
          <Ops.OpsTabPanel id="b">b</Ops.OpsTabPanel>
        </Ops.OpsTabs>
      </Sida>
    );
  }
  if (s === "filter") {
    return (
      <Sida>
        <div className="flex justify-end">
          <Ops.OpsFilterPanel
            ariaLabel="Filtrera"
            value={{ status: "vantar" }}
            onChange={nix}
            groups={[{ id: "status", label: "Status", options: [{ value: "vantar", label: "Väntar" }, { value: "klar", label: "Klar" }] }, { id: "slag", label: "Slag", options: [{ value: "mote", label: "Möte" }] }]}
            sorting={{ label: "Sortera", value: "ny", onChange: nix, options: [{ value: "ny", label: "Nyast" }, { value: "gammal", label: "Äldst" }] }}
          />
        </div>
      </Sida>
    );
  }
  if (s === "taggar") {
    return (
      <Sida>
        <div className="flex justify-end">
          <Ops.OpsTaggFilter taggar={[{ tagg: "rep", antal: 3 }, { tagg: "ekonomi", antal: 1 }]} valda={["rep"]} onValda={nix} extra={{ rubrik: "Mappar", lista: [{ namn: "Avtal", antal: 2 }], valda: [], onValda: nix }} />
        </div>
      </Sida>
    );
  }
  if (s === "skapai") {
    return <Ops.OpsSkapaI open onOpenChange={nix} onValj={nix} sektioner={[{ id: "a", rubrik: "Grupper", poster: [{ id: "1", namn: "Alfa" }, { id: "2", namn: "Beta" }] }, { id: "b", rubrik: "Projekt", poster: [{ id: "3", namn: "Höstturnén" }] }]} />;
  }
  if (s === "panel") {
    return (
      <Sida>
        <div className="flex justify-end">
          <Ops.OpsPanel label="Meny" trigger={<button type="button" className="min-h-11 rounded-base px-3">Öppna panelen</button>}>
            {() => (
              <div>
                <Ops.OpsPanelHeader title="Inställningar" onBack={nix} />
                <Ops.OpsPanelRow label="Profil" onClick={nix} />
                <Ops.OpsPanelRow label="Utseende" onClick={nix} />
              </div>
            )}
          </Ops.OpsPanel>
        </div>
      </Sida>
    );
  }
  if (s === "publik") {
    const texter = { huvudnavigering: "Huvudmeny", oppnaMeny: "Öppna menyn", stangMeny: "Stäng menyn", mobilmeny: "Meny" };
    const logga = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='96' height='28'><rect width='96' height='28' rx='6' fill='%23c2703d'/></svg>";
    return (
      <div className="bg-publik-ljus text-publik-ljus-text">
        <Ops.OpsPublikHuvud ton="ljus" texter={texter} logga={{ alt: "Life Hub", src: logga }} lankar={[{ href: "#a", label: "Funktioner" }, { href: "#b", label: "Priser" }]} />
        <div className="px-4 py-10">Sidans innehåll under toppraden.</div>
        <Ops.PublikHuvud namn="gast" aktivt="sv" etikett="Språk" onVal={nix} huvud={<strong>LifeHub</strong>} />
        <div className="px-4 py-10">Sidans innehåll under gästens topprad.</div>
        <Ops.OpsPublikFot tagline="Ett ställe för det som händer" copyright="Exempel" navEtikett="Sidfot" ar={2026} grupper={[{ rubrik: "Produkt", lankar: [{ href: "#a", label: "Funktioner" }] }]} />
      </div>
    );
  }
  if (s === "skelett") return <OpsLaddaSkelett />;
  if (s === "vaxlare") {
    const t = { vaxlareEtikett: "Dina inbjudningar", vaxlareHelaGruppen: "Hela gruppen", vaxlareHandelser: "Händelser och omröstningar", vaxlareProjekt: "Projekt", vaxlareOmrostning: "Omröstning", vaxlareVisas: "Visas nu", vaxlareFel: "", minaInbjudningar: "Mina inbjudningar", vaxlareMina: "Mina inbjudningar" };
    return (
      <Sida>
        <GastVaxlare t={t} visas="a" onVaxla={nix} onMina={nix} rader={[{ id: "a", grupp: "Källan", namn: "" }, { id: "b", grupp: null, namn: "Höstturnén", projekt: true }]} />
      </Sida>
    );
  }
  if (s === "karta") {
    return (
      <div className="relative h-dvh bg-canvas">
        <KartaInfo titel="Karta" beskrivning="Platser vi använder." lager={KARTLAGREN} objekt={KARTPLATSER} syns={() => true} statusar={["klar", "oppen"]} valdaStatusar={[]} valdaLager={[]} onStatus={nix} onLager={nix} onVisaAlla={nix} vald={null} onValj={nix} onOversikt={nix} plan={[{ nar: "2 juli", rubrik: "Avresa" }, { nar: "3 juli", rubrik: "Middag", text: "Vid kajen." }]} planrad={-1} onPlanrad={nix} visarPlan={false} onVisarPlan={nix} sokKartan={() => []} onKartnamn={nix} lagesrader={[]} onZoomaHit={nix} lage="uppe" onLage={nix} bred={window.innerWidth >= 768} helskarm={false} slagnamn={(o) => o.typ} varden={new Map()} sprak="sv" onFraga={nix} onDela={nix} texter={{ ...forvalda(ORD_OPSKARTA, "sv"), ...forvalda(ORD_KARTVY, "sv") }} />
      </div>
    );
  }
  return <p>okänd scen {s}</p>;
}
createRoot(document.getElementById("root")).render(<Scen />);
