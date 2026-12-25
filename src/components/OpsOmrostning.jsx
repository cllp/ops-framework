import { useId, useState } from "react";
import { cx } from "../lib/cx.js";
import { forvalda } from "../lib/ord.js";
import { ritasSvaret } from "../lib/agentutseende.js";
import { jamforbar, MAX_ALTERNATIVTEXT } from "../lib/samtal.js";
import { useOpsSprak } from "./OpsSprak.jsx";
import { fokuseraVidVisning } from "../lib/stillaFokus.js";
import { OpsIdentity } from "./OpsIdentity.jsx";
import { IKON_FOR } from "./ikonlexikon.js";
import { BockIkon, KryssIkon, PlusIkon } from "./icons.jsx";

/**
 * Omröstningskortet: frågan, alternativen med stapel, ansikten och "+N", rösta och lägga till alternativ
 * (cllp/lifehub.app#438). Chattens kort och datumomröstningen ritar samma komponent, så de två inte glider isär.
 *
 * ⛔ EN RÖST PER PERSON I CHATTEN, JA/KANSKE/NEJ PER DATUM. Komponenten röstar inte själv. `onRosta` gör raden till
 * chattens tryck (en röst, byt, ta tillbaka). Utan `onRosta` är raden visning, och datumomröstningen lägger Ja, Kanske
 * och Nej i `extra`.
 *
 * ⛔ FÄLTET TAR RADEN (cllp/lifehub.app#742). "Nytt alternativ" har `basis-full`, knapparna står under, så fältet inte
 * blir en smal remsa bredvid knappen vid 390 px.
 */

/** Så många ansikten per alternativ, sedan "+N". CP 2026-10-22: "som ansikten och +N när de inte får plats". */
export const OMROSTNING_ANSIKTEN = 3;

export const ORD_OPSOMROSTNING = {
  laggTillAlternativ: { sv: "Lägg till alternativ", en: "Add option" },
  nyttAlternativ: { sv: "Nytt alternativ", en: "New option" },
  avbryt: { sv: "Avbryt", en: "Cancel" },
  omrostningRostat: { sv: "{n} har röstat", en: "{n} voted" },
  omrostningRost: { sv: "{n} röst", en: "{n} vote" },
  omrostningRoster: { sv: "{n} röster", en: "{n} votes" },
  duHarRostat: { sv: "du har röstat", en: "you voted" },
  omrostningUtanAlternativ: { sv: "Inga alternativ än.", en: "No options yet." },
  alternativFinnsRedan: { sv: "Alternativet finns redan.", en: "The option already exists." },
  omrostningForLang: { sv: "Högst {max} tecken.", en: "At most {max} characters." },
  alternativFel: { sv: "Alternativet kunde inte läggas till.", en: "The option could not be added." },
  omrostningarFel: { sv: "Omröstningen kunde inte hämtas.", en: "The poll could not be loaded." },
  omrostningarFler: { sv: "Alla röster och alternativ i omröstningen visas inte.", en: "Not all votes and options in the poll are shown." },
};

/** @param {number} n @param {Record<string, string | undefined>} t */
const rostantal = (n, t) => (n === 1 ? t.omrostningRost ?? "" : t.omrostningRoster ?? "").replace("{n}", String(n));

/**
 * @param {string} text @param {number} max @param {Record<string, string | undefined>} t
 * @returns {string | null}
 */
const omrostningstextFel = (text, max, t) => (text.trim().length > max ? (t.omrostningForLang ?? "").replace("{max}", String(max)) : null);

/**
 * Ansiktena för dem som röstat, högst `OMROSTNING_ANSIKTEN` och sedan "+N".
 *
 * @param {{ roster: ReadonlyArray<string>, namnFor: (uid: string) => string, bildFor?: (uid: string) => string | undefined,
 *   agentFor?: (uid: string) => (import("../lib/agentutseende.js").Agentsvar | null) }} props `agentFor` ger ett svar för en agent och `null` för en människa.
 *   (cllp/lifehub.app#1437) `{ program: true, bild }` är ett program: `bild` (annars `bildFor`) ritas utan antenn, och utan båda en nyckel.
 */
export function OpsOmrostningAnsikten({ roster, namnFor, bildFor, agentFor }) {
  if (!roster.length) return null;
  return (
    <span aria-hidden="true" data-ansikten="" className="relative flex shrink-0 items-center -space-x-1.5 [&>*]:rounded-full [&>*]:ring-2 [&>*]:ring-surface [&>[data-agentmarke]]:rounded-[30%]">
      {roster.slice(0, OMROSTNING_ANSIKTEN).map((u) => {
        const ritad = ritasSvaret(agentFor?.(u));
        const bild = (ritad.program ? ritad.bild : undefined) ?? bildFor?.(u);
        return <OpsIdentity key={u} name={namnFor(u)} seed={u} imageUrl={bild} icon={ritad.program ? IKON_FOR.program : undefined} size="xs" rund agent={ritad.agent} utseende={ritad.utseende} />;
      })}
      {roster.length > OMROSTNING_ANSIKTEN ? (
        <span data-fler-ansikten="" className="inline-flex size-5 items-center justify-center bg-sunken text-mikro font-medium text-ink-secondary">
          +{roster.length - OMROSTNING_ANSIKTEN}
        </span>
      ) : null}
    </span>
  );
}

/**
 * @typedef {{
 *   id: string,
 *   text: string,
 *   antal: number,
 *   egen?: boolean,
 *   roster?: ReadonlyArray<string>,
 *   extra?: import("react").ReactNode,
 *   dataForslag?: boolean,
 *   bast?: boolean,
 *   valt?: boolean,
 * }} OpsOmrostningsalternativ
 */

/**
 * @param {{
 *   id: string,
 *   fraga: string,
 *   alternativ: ReadonlyArray<OpsOmrostningsalternativ>,
 *   antalRostande: number,
 *   namnFor: (uid: string) => string,
 *   bildFor?: (uid: string) => string | undefined,
 *   agentFor?: (uid: string) => (import("../lib/agentutseende.js").Agentsvar | null),
 *   onRosta?: (alternativId: string) => void,
 *   laddad?: boolean,
 *   last?: boolean,
 *   kanLaggaTill?: boolean,
 *   onLaggTill?: (text: string, befintliga: ReadonlyArray<string>) => Promise<void> | void,
 *   laggTillYta?: import("react").ReactNode,
 *   visaAntalRostande?: boolean,
 *   visaBock?: boolean,
 *   bred?: boolean,
 *   felLas?: string | null,
 *   fler?: boolean,
 *   texter?: Partial<Record<keyof typeof ORD_OPSOMROSTNING, string>>,
 *   sprak?: string,
 * }} props
 */
export function OpsOmrostning({
  id,
  fraga,
  alternativ,
  antalRostande,
  namnFor,
  bildFor,
  agentFor,
  onRosta,
  laddad = true,
  last = false,
  kanLaggaTill = false,
  onLaggTill,
  laggTillYta,
  visaAntalRostande = true,
  visaBock = true,
  bred = false,
  felLas = null,
  fler = false,
  texter: egnaTexter,
  sprak,
}) {
  if (typeof id !== "string" || id === "") throw new Error("OpsOmrostning: id krävs.");
  if (typeof fraga !== "string") throw new Error("OpsOmrostning: fraga krävs.");
  if (!Array.isArray(alternativ)) throw new Error("OpsOmrostning: alternativ ska vara en lista.");
  if (typeof namnFor !== "function") throw new Error("OpsOmrostning: namnFor krävs.");

  const spraket = useOpsSprak();
  const t = { ...forvalda(ORD_OPSOMROSTNING, sprak ?? spraket), ...egnaTexter };
  const rubrikId = useId();
  const faltId = useId();
  const felId = useId();
  const [laggerTill, setLaggerTill] = useState(false);
  const [nytt, setNytt] = useState("");
  const [fel, setFel] = useState(/** @type {string | null} */ (null));
  const [arbetar, setArbetar] = useState(false);
  const langdFel = omrostningstextFel(nytt, MAX_ALTERNATIVTEXT, t);
  const farRosta = Boolean(onRosta) && !last;
  const farLaggaTill = Boolean(onLaggTill) && kanLaggaTill && !last;
  const stangFalt = () => {
    setLaggerTill(false);
    setNytt("");
    setFel(null);
  };
  const spara = async () => {
    const text = nytt.trim();
    if (!text || langdFel || arbetar || !onLaggTill) return;
    if (alternativ.some((a) => jamforbar(a.text) === jamforbar(text))) {
      setFel(t.alternativFinnsRedan ?? null);
      return;
    }
    setArbetar(true);
    try {
      await onLaggTill(
        text,
        alternativ.map((a) => a.text),
      );
      stangFalt();
    } catch {
      setFel(t.alternativFel ?? null);
    } finally {
      setArbetar(false);
    }
  };

  return (
    <div data-omrostning={id} className={cx("flex max-w-full flex-col gap-2 rounded-2xl bg-hover p-3 text-ink", bred ? "w-full" : "w-72")}>
      <h3 id={rubrikId} data-omrostning-fraga="" className="m-0 text-etikett font-semibold wrap-anywhere">
        {fraga}
      </h3>
      <div role="group" aria-labelledby={rubrikId} className="flex flex-col gap-1.5">
        {laddad && alternativ.length === 0 ? <p data-omrostning-tom="" className="m-0 text-liten text-ink-muted">{t.omrostningUtanAlternativ}</p> : null}
        {alternativ.map((a) => {
          const roster = a.roster ?? [];
          const innehall = (
            <>
              {visaBock ? (
                <span aria-hidden="true" className={cx("relative inline-flex size-4 shrink-0 items-center justify-center rounded-full border", a.egen ? "border-accent bg-accent text-accent-contrast" : "border-line-strong")}>
                  {a.egen ? <BockIkon size={12} /> : null}
                </span>
              ) : null}
              <span aria-hidden="true" className="relative min-w-0 flex-1 text-etikett wrap-anywhere">{a.text}</span>
              <OpsOmrostningAnsikten roster={roster} namnFor={namnFor} bildFor={bildFor} agentFor={agentFor} />
              <span aria-hidden="true" data-antal="" className="relative shrink-0 text-meta tabular-nums text-ink-secondary">{a.antal}</span>
            </>
          );
          const radKlass = cx(
            "relative flex min-h-11 w-full items-center gap-2 overflow-hidden rounded-xl border bg-surface px-3 py-1.5 text-left",
            a.egen ? "border-accent" : "border-transparent",
            farRosta ? "cursor-pointer hover:bg-canvas focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent" : "",
          );
          return (
            <div
              key={a.id}
              data-forslag={a.dataForslag ? a.id : undefined}
              data-bast={a.bast ? "" : undefined}
              data-valt={a.valt ? "" : undefined}
              className="flex flex-col gap-2"
            >
              {farRosta ? (
                <button
                  type="button"
                  data-omrostningsval={a.id}
                  aria-pressed={Boolean(a.egen)}
                  aria-label={`${a.text}, ${rostantal(a.antal, t)}${a.egen ? `, ${t.duHarRostat}` : ""}`}
                  onClick={() => onRosta?.(a.id)}
                  className={radKlass}
                >
                  <span aria-hidden="true" data-stapel="" className="absolute inset-y-0 left-0 bg-accent-faint" style={{ width: `${antalRostande ? Math.round((a.antal / antalRostande) * 100) : 0}%` }} />
                  {innehall}
                </button>
              ) : (
                <div data-omrostningsval={a.id} className={radKlass}>
                  <span aria-hidden="true" data-stapel="" className="absolute inset-y-0 left-0 bg-accent-faint" style={{ width: `${antalRostande ? Math.round((a.antal / Math.max(antalRostande, 1)) * 100) : 0}%` }} />
                  {innehall}
                </div>
              )}
              {a.extra ? <div data-omrostning-extra={a.id}>{a.extra}</div> : null}
            </div>
          );
        })}
        {farLaggaTill && !laggerTill ? (
          <button
            type="button"
            data-lagg-till-alternativ=""
            onClick={() => setLaggerTill(true)}
            className="flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-xl px-3 text-left text-etikett text-accent hover:bg-accent-faint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <PlusIkon size={16} />
            {t.laggTillAlternativ}
          </button>
        ) : null}
        {farLaggaTill && laggerTill ? (
          <form
            data-nytt-alternativ=""
            className="flex flex-wrap items-center gap-1.5"
            onSubmit={(e) => {
              e.preventDefault();
              spara();
            }}
          >
            <label htmlFor={faltId} className="sr-only">{t.nyttAlternativ}</label>
            <input
              id={faltId}
              value={nytt}
              ref={fokuseraVidVisning}
              aria-invalid={Boolean(fel || langdFel) || undefined}
              aria-describedby={fel || langdFel ? felId : undefined}
              placeholder={t.nyttAlternativ}
              onChange={(e) => {
                setNytt(e.target.value);
                setFel(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  e.preventDefault();
                  stangFalt();
                }
              }}
              className="min-h-11 min-w-0 basis-full rounded-xl border border-line bg-surface px-3 text-etikett text-ink outline-none focus-visible:border-accent"
            />
            <button type="submit" disabled={!nytt.trim() || Boolean(langdFel) || arbetar} aria-busy={arbetar || undefined} className="inline-flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-xl bg-accent px-3 text-meta font-medium text-accent-contrast hover:bg-accent-hover disabled:cursor-default disabled:opacity-60">
              {t.laggTillAlternativ}
            </button>
            <button type="button" onClick={stangFalt} aria-label={t.avbryt} className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-xl text-ink-secondary hover:bg-canvas">
              <KryssIkon size={16} />
            </button>
          </form>
        ) : null}
        {farLaggaTill && laggerTill && (fel || langdFel) ? (
          <p id={felId} role="alert" data-alternativfel="" className="m-0 text-liten text-danger">{fel ?? langdFel}</p>
        ) : null}
        {laggTillYta && !last ? laggTillYta : null}
      </div>
      {visaAntalRostande ? <p data-omrostning-antal="" className="m-0 text-liten text-ink-muted">{(t.omrostningRostat ?? "").replace("{n}", String(antalRostande))}</p> : null}
      {felLas ? (
        <p data-omrostningsfel="lasa" role="alert" className="m-0 text-liten text-danger">
          {felLas}
        </p>
      ) : null}
      {fler ? (
        <p data-omrostning-fler="" role="status" className="m-0 text-liten text-ink-muted">
          {t.omrostningarFler}
        </p>
      ) : null}
    </div>
  );
}
