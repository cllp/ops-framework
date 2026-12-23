import { useState } from "react";
import { createRoot } from "react-dom/client";
import {
  AGENT_FARGER,
  AGENT_IKONER,
  AGENTMARKE_STORLEKAR,
  OpsAgentMarke,
  OpsAgentUtseendeValjare,
  OpsGruppanel,
  OpsGruppSida,
  OpsIdentity,
  OpsMeddelanden,
  OpsProcess,
  OpsView,
  createMemorySource,
  createSamtalskalla,
} from "OPS_DIST";

/** Ytan för `check-agentmarke.mjs` (cllp/lifehub.app#1633): medlemslistan, staplade avatarer och processen; `valj` väljaren; `chatt` chatten; `rutnat` alla val. */
const hugo = { ikon: "rocket", farg: "lila" };
/** En logga som egen bild: fyller rutan, så att rundningen och antennen syns mot den. */
const logga = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="#f2c14e"/><circle cx="32" cy="32" r="18" fill="#1d3557"/></svg>')}`;

function Lista() {
  return (
    <OpsView>
      <OpsGruppSida
        grupp={{ id: "g", namn: "Provgruppen" }}
        medlemmar={[
          { id: "anna", namn: "Anna Ek", roll: "agare" },
          { id: "bo", namn: "Bo Lind", roll: "medlem" },
          // Ett konto som är en AI: en person i datan, ritad med antenn.
          { id: "k", namn: "Kontot", roll: "medlem", ritasSomAgent: true, utseende: { ikon: "compass", farg: "bla" } },
        ]}
        agenter={[
          { id: "a", namn: "Hugo", status: "aktiv", utseende: hugo },
          { id: "b", namn: "Kalle", status: "aktiv", utseende: { ikon: "fish", farg: "turkos" } },
          { id: "c", namn: "Utan val", status: "aktiv" },
          { id: "d", namn: "Med logga", status: "aktiv", bild: logga },
        ]}
      />
      <OpsGruppanel
        grupper={[
          {
            id: "g",
            namn: "Provgruppen",
            avatarer: [
              { id: "anna", namn: "Anna Ek" },
              { id: "a", namn: "Hugo", typ: "agent", utseende: hugo },
              { id: "d", namn: "Med logga", typ: "agent", bild: logga },
              { id: "c", namn: "Utan val", typ: "agent" },
            ],
          },
        ]}
        aktiv="g"
        onValj={() => {}}
      />
      <div data-storlekar="" className="flex flex-wrap items-end gap-4 pt-4">
        {Object.keys(AGENTMARKE_STORLEKAR).map((s) => (
          <OpsAgentMarke key={s} name={s} size={s} utseende={hugo} />
        ))}
        {Object.keys(AGENTMARKE_STORLEKAR).map((s) => (
          <OpsAgentMarke key={`logga-${s}`} name={`logga ${s}`} size={s} imageUrl={logga} utseende={{ ikon: "", farg: "orange" }} />
        ))}
      </div>
      <OpsProcess
        ariaLabel="Månadens bokföring"
        steg={[
          { id: "1", namn: "Kvitton", vem: "Hugo", marke: <OpsIdentity name="Hugo" seed="a" size="md" agent utseende={hugo} /> },
          { id: "2", namn: "Godkänn", vem: "Anna", marke: <OpsIdentity name="Anna Ek" seed="anna" size="md" rund /> },
        ]}
      />
    </OpsView>
  );
}

function Valj() {
  const [v, setV] = useState(hugo);
  return (
    <OpsView>
      <OpsAgentUtseendeValjare namn="Hugo" value={v} onChange={setV} />
    </OpsView>
  );
}

function Rutnat() {
  return (
    <OpsView>
      <div data-rutnat="" className="flex flex-wrap gap-4 pt-4">
        {AGENT_IKONER.map((ikon, i) => (
          <OpsAgentMarke key={ikon} name={ikon} utseende={{ ikon, farg: AGENT_FARGER[i % 8] }} />
        ))}
      </div>
    </OpsView>
  );
}

async function chatt() {
  let t = Date.now() - 3600000;
  const s = createSamtalskalla({ kalla: createMemorySource({}), omnamnanden: true, klocka: () => (t += 400000) });
  const g = await s.oppnaGrupp({ groupId: "g", uid: "anna" });
  await s.skicka(g.id, { text: "Kan du se över momsen?", av: "anna" });
  await s.skicka(g.id, { text: "Jag tittar på det nu.", av: "agent_g" });
  await s.skicka(g.id, { text: "Bra, tack.", av: "bo" });
  await s.skicka(g.id, { text: "Klart, tre kvitton saknas.", av: "agent_k" });
  await s.skicka(g.id, { text: "Jag har lagt in dem.", av: "agent_l" });
  const medlemmar = [
    { userId: "anna", namn: "Anna Ek", typ: "person", status: "aktiv" },
    { userId: "bo", namn: "Bo Lind", typ: "person", status: "aktiv" },
    { userId: "agent_g", namn: "Hugo", typ: "agent", status: "aktiv", utseende: hugo },
    { userId: "agent_k", namn: "Kalle", typ: "agent", status: "aktiv", utseende: { ikon: "fish", farg: "turkos" } },
    { userId: "agent_l", namn: "Med logga", typ: "agent", status: "aktiv", bild: logga },
  ];
  return function Chatt() {
    return (
      <div className="flex h-dvh flex-col">
        <OpsMeddelanden kalla={s} uid="anna" groupId="g" gruppNamn="Provgruppen" medlemmar={medlemmar} valt={g.id} />
      </div>
    );
  };
}

const rot = createRoot(document.getElementById("root"));
if (window.__yta === "chatt") chatt().then((Chatt) => rot.render(<Chatt />));
else rot.render(window.__yta === "valj" ? <Valj /> : window.__yta === "rutnat" ? <Rutnat /> : <Lista />);
