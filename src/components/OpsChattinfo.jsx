import { useState } from "react";
import { isImage } from "../lib/file.js";
import { bilagaUrDokument } from "../lib/handelsemodell.js";
import { lankarI } from "../lib/markdown.js";
import { BilagaVisning } from "./BilagaVisning.jsx";
import { BildIkon, FilIkon, GruppIkon, LankIkon, KryssIkon } from "./icons.jsx";
import { ritasRadenSomAgent } from "../lib/agentutseende.js";
import { OpsIdentity } from "./OpsIdentity.jsx";
import { OpsAgentVaken } from "./OpsAgentVaken.jsx";
import { statusDokForAgent, agentenArVackt } from "../lib/agentvaken.js";
import { OpsTabs, OpsTabPanel } from "./OpsTabs.jsx";
import { forvalda } from "../lib/ord.js";

/**
 * Texterna panelen och verktygsraden delar (0.80.0, #301). Ett hem, så att knappen och fliken inte får olika namn.
 */
/**
 * Chattinfos ord på båda språken (0.106.0, #385). Den svenska formen står bara här, och `CHATTINFO_TEXTER` läser den härifrån.
 * ⛔ Ingen `@type Ordbok` här: typen ska bära nycklarna, så att `texter` i panelen prövas mot dem.
 */
export const ORD_CHATTINFO = {
  mejl: { sv: "Mejl", en: "Email" },
  tystaNotiser: { sv: "Tysta notiser", en: "Mute notifications" },
  notiserTysta: { sv: "Notiser är tysta", en: "Notifications are muted" },
  chattinfo: { sv: "Chattinfo", en: "Chat info" },
  stangChattinfo: { sv: "Stäng chattinfo", en: "Close chat info" },
  medlemmar: { sv: "Medlemmar", en: "Members" },
  bilder: { sv: "Bilder", en: "Images" },
  dokument: { sv: "Dokument", en: "Documents" },
  lankar: { sv: "Länkar", en: "Links" },
  ingaMedlemmar: { sv: "Inga medlemmar.", en: "No members." },
  ingaBilder: { sv: "Inga bilder.", en: "No images." },
  ingaDokument: { sv: "Inga dokument.", en: "No documents." },
  ingaLankar: { sv: "Inga länkar.", en: "No links." },
  hamtarBilaga: { sv: "Hämtar bilagan…", en: "Loading the attachment…" },
  hamtarBilagor: { sv: "Hämtar bilagor…", en: "Loading attachments…" },
  bilagorFler: { sv: "Äldre bilagor visas inte.", en: "Older attachments are not shown." },
  bilagorFel: { sv: "Bilagorna kunde inte hämtas.", en: "The attachments could not be loaded." },
  lankarUrLaddade: { sv: "Länkarna är de som står i de laddade meddelandena.", en: "The links are the ones in the loaded messages." },
  aldreLankar: { sv: "Det kan finnas fler länkar i äldre meddelanden.", en: "There may be more links in older messages." },
};

/** Chattinfos förval på svenska, ur `ORD_CHATTINFO`. */
export const CHATTINFO_TEXTER = /** @type {Record<keyof typeof ORD_CHATTINFO, string>} */ (forvalda(ORD_CHATTINFO, "sv"));

/**
 * Panelen Chattinfo: Medlemmar, Bilder, Dokument och Länkar (0.80.0, #301).
 *
 * ⛔ FYRA FLIKAR, INGEN VIDEO. Video kräver en fil utanför dokumentet, och det är inte det här ärendet.
 * Bilder är bildtyperna. Dokument är de andra typerna som får bifogas. Länkarna härleds ur meddelandenas text
 * (`lankarI`), de lagras inte igen.
 *
 * @param {object} props
 * @param {ReadonlyArray<{ userId: string, namn?: string, bild?: string, typ?: string, ritasSomAgent?: true, utseende?: import("../lib/agentutseende.js").Agentutseende }>} [props.medlemmar]
 * @param {ReadonlyArray<{ id?: string, namn?: string, typ?: string, dataUrl?: string, tecken?: number }> | null} [props.bilagor]
 *   `null` betyder att de inte hämtats än. En tom lista betyder att det inte finns några.
 * @param {boolean} [props.bilagorFler]
 * @param {string | null} [props.bilagorFel]
 * @param {ReadonlyArray<{ text?: string }>} [props.meddelanden]
 * @param {boolean} [props.aldreFinns] Det kan finnas meddelanden bakom sidan, alltså länkar som inte lästs.
 * @param {(uid: string) => string} props.namnFor
 * @param {() => void} props.onStang
 * @param {typeof CHATTINFO_TEXTER} props.texter
 * @param {{ dok?: unknown, alla?: ReadonlyArray<{ id?: string }> | null } | null} [props.agentStatus] Statusdokumenten, samma källa som chattens statusrad.
 * @param {ReadonlySet<string> | ReadonlyArray<string> | null} [props.agentVantar] (cllp/lifehub.app#1863) De av `agentVackta` som fått meddelandet men inte hörts.
 * @param {ReadonlySet<string> | ReadonlyArray<string> | null} [props.agentVackta] Agenter som är väckta. Utelämnad: ingen svag punkt.
 * @param {string} [props.groupId]
 */
export function OpsChattinfo({ medlemmar = [], bilagor = null, bilagorFler = false, bilagorFel = null, meddelanden = [], aldreFinns = false, namnFor, onStang, texter: t, agentStatus = null, agentVackta = null, agentVantar = null, groupId }) {
  const [flik, setFlik] = useState("medlemmar");
  const personer = medlemmar ?? [];
  const filer = bilagor ?? [];
  const bilder = filer.filter((b) => b && isImage(/** @type {string} */ (b.typ)));
  const dokument = filer.filter((b) => b && b.typ && !isImage(b.typ));
  /** @type {Array<{ url: string, text: string }>} */
  const lankar = [];
  const sedda = new Set();
  for (const m of meddelanden ?? []) {
    for (const l of lankarI(m?.text)) {
      if (sedda.has(l.url)) continue;
      sedda.add(l.url);
      lankar.push(l);
    }
  }
  // ⛔ Ikon och antal, som förebilden. Antalet saknas medan filerna hämtas: "inte hämtat" och "noll" ska inte se likadana ut.
  const hamtat = bilagor !== null;
  const flikar = [
    { id: "medlemmar", label: t.medlemmar, icon: <GruppIkon size={18} />, badge: personer.length },
    { id: "bilder", label: t.bilder, icon: <BildIkon size={18} />, ...(hamtat ? { badge: bilder.length } : {}) },
    { id: "dokument", label: t.dokument, icon: <FilIkon size={18} />, ...(hamtat ? { badge: dokument.length } : {}) },
    { id: "lankar", label: t.lankar, icon: <LankIkon size={18} />, badge: lankar.length },
  ];

  return (
    <div data-chattinfo="" className="flex h-full min-h-0 w-full flex-col bg-canvas">
      <div className="flex shrink-0 items-center gap-2 px-3 py-2">
        <h3 className="m-0 min-w-0 flex-1 truncate text-etikett font-semibold text-ink">{t.chattinfo}</h3>
        <button
          type="button"
          aria-label={t.stangChattinfo}
          onClick={onStang}
          data-stang-chattinfo=""
          className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-base text-ink-muted hover:bg-hover hover:text-ink focus-visible:outline-2 focus-visible:outline-accent"
        >
          <KryssIkon size={16} />
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-2">
        <OpsTabs tabs={flikar} value={flik} onChange={setFlik} ariaLabel={t.chattinfo}>
          <OpsTabPanel id="medlemmar">
            {personer.length === 0 ? <p className="m-0 text-meta text-ink-muted">{t.ingaMedlemmar}</p> : null}
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {personer.map((p) => (
                <li key={p.userId} data-chattinfo-medlem={p.userId} className="flex items-center gap-2">
                  <OpsIdentity name={namnFor(p.userId)} seed={p.userId} imageUrl={p.bild} size="sm" rund agent={ritasRadenSomAgent(p)} utseende={p.utseende} />
                  {p.typ === "agent" ? (
                    <span className="min-w-0 flex-1 text-etikett text-ink">
                      <OpsAgentVaken
                        namn={namnFor(p.userId)}
                        dok={statusDokForAgent(p.userId, { dok: agentStatus?.dok, alla: agentStatus?.alla, groupId })}
                        vackt={agentenArVackt(agentVackta, p.userId)}
                        vantar={agentenArVackt(agentVantar, p.userId)}
                      />
                    </span>
                  ) : (
                    <span className="min-w-0 truncate text-etikett text-ink">{namnFor(p.userId)}</span>
                  )}
                </li>
              ))}
            </ul>
          </OpsTabPanel>
          <OpsTabPanel id="bilder">
            {bilagorFel ? <p role="alert" className="m-0 text-meta text-danger">{bilagorFel}</p> : null}
            {bilagor === null && !bilagorFel ? <p className="m-0 text-meta text-ink-muted">{t.hamtarBilagor}</p> : null}
            {bilagor && bilder.length === 0 ? <p data-inga-bilder="" className="m-0 text-meta text-ink-muted">{t.ingaBilder}</p> : null}
            <div className="grid grid-cols-2 gap-2">
              {bilder.map((b) => (
                <span key={b.id || b.namn} data-chattinfo-bild={b.namn} className="min-w-0">
                  <BilagaVisning bilaga={/** @type {any} */ (bilagaUrDokument(b))} alt={b.namn || t.bilder} marke="data-chattinfo-bilaga" />
                </span>
              ))}
            </div>
            {bilagorFler ? <p className="m-0 mt-2 text-liten text-ink-muted">{t.bilagorFler}</p> : null}
          </OpsTabPanel>
          <OpsTabPanel id="dokument">
            {bilagorFel ? <p role="alert" className="m-0 text-meta text-danger">{bilagorFel}</p> : null}
            {bilagor === null && !bilagorFel ? <p className="m-0 text-meta text-ink-muted">{t.hamtarBilagor}</p> : null}
            {bilagor && dokument.length === 0 ? <p data-inga-dokument="" className="m-0 text-meta text-ink-muted">{t.ingaDokument}</p> : null}
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {dokument.map((b) => (
                <li key={b.id || b.namn} data-chattinfo-dokument={b.namn}>
                  <BilagaVisning bilaga={/** @type {any} */ (bilagaUrDokument(b))} alt={b.namn || t.dokument} marke="data-chattinfo-bilaga" />
                </li>
              ))}
            </ul>
            {bilagorFler ? <p className="m-0 mt-2 text-liten text-ink-muted">{t.bilagorFler}</p> : null}
          </OpsTabPanel>
          <OpsTabPanel id="lankar">
            <p className="m-0 mb-2 text-liten text-ink-muted">{t.lankarUrLaddade}</p>
            {lankar.length === 0 ? <p data-inga-lankar="" className="m-0 text-meta text-ink-muted">{t.ingaLankar}</p> : null}
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {lankar.map((l) => (
                <li key={l.url}>
                  <a href={l.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-etikett text-accent underline">
                    <LankIkon size={14} />
                    <span className="min-w-0 truncate">{l.text}</span>
                  </a>
                </li>
              ))}
            </ul>
            {aldreFinns ? <p className="m-0 mt-2 text-liten text-ink-muted">{t.aldreLankar}</p> : null}
          </OpsTabPanel>
        </OpsTabs>
      </div>
    </div>
  );
}
