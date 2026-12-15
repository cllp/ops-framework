import { useEffect, useRef, useState } from "react";
import { OpsButton } from "./OpsButton.jsx";
import { OpsCheckbox } from "./OpsToggle.jsx";
import { ChevronNedIkon } from "./icons.jsx";
import { validateNav } from "../lib/nav.js";
import { ordet } from "../lib/ord.js";

/** Taken för personens fästa verktyg i #1313. De första tre visas under lg. */
export const PERSONLIGA_VERKTYG_TAK = Object.freeze({ mobil: 3, dator: 6 });

/**
 * @typedef {object} PersonligaVerktyg
 * @property {string} omfattning Stabil nyckel för person och grupp, så ett osparat utkast aldrig följer med vid byte.
 * @property {ReadonlyArray<import("../lib/nav.js").NavPost>} poster Tillåtna destinationer från appens befintliga katalog.
 * @property {ReadonlyArray<string>} valda Fästa adresser i personens ordning.
 * @property {ReadonlyArray<string>} ordning Verktygsbladets personliga ordning.
 * @property {(val: { valda: string[], ordning: string[] }) => void | Promise<void>} onSpara Appen äger lagringen, aldrig gruppens installerade moduler.
 * @property {"enhet" | "konto"} [sparasPa] (0.329.0, lifehub.app#1349) Var appen sparar valet, så att formuläret säger det som är sant. Förval
 *   "enhet" (webbläsaren). "konto" när appen sparar det på personens konto för gruppen (CP 2026-12-15: "skall sparas på kontot för den gruppen
 *   man ställer in"). Ramverket sparar ingenting själv: ordet är det enda som skiljer.
 */
const ORD = {
  fast: { sv: "Fästa verktyg", en: "Pinned tools" },
  hint: { sv: "Valet gäller den här enheten: tre på telefonen, upp till sex på datorn.", en: "Your choices apply to this device: three on phone, up to six on desktop." },
  hintKonto: { sv: "Valet sparas på ditt konto för den här gruppen och följer med till dina andra enheter: tre syns på telefonen, upp till sex på datorn.", en: "Your choices are saved to your account for this group and follow you to your other devices: three show on phone, up to six on desktop." },
  spara: { sv: "Spara", en: "Save" },
  sparar: { sv: "Sparar…", en: "Saving…" },
  avbryt: { sv: "Avbryt", en: "Cancel" },
  upp: { sv: "Flytta upp", en: "Move up" },
  ner: { sv: "Flytta ned", en: "Move down" },
  fel: { sv: "Valet kunde inte sparas. Försök igen.", en: "Your choices could not be saved. Try again." },
};

/**
 * Personlig anpassning i befintliga verktygsbladet, utan installations- eller adminskrivning.
 * @param {{ val: PersonligaVerktyg, sprak: string, onKlar: () => void }} props
 */
export function PersonligaVerktygForm({ val, sprak, onKlar }) {
  const monterad = useRef(true);
  useEffect(() => { monterad.current = true; return () => { monterad.current = false; }; }, []);
  const t = (/** @type {keyof typeof ORD} */ nyckel) => ordet(ORD, nyckel, sprak);
  const poster = [...val.ordning, ...val.poster.map((p) => p.href)]
    .filter((href, i, alla) => alla.indexOf(href) === i)
    .map((href) => val.poster.find((p) => p.href === href)).filter((post) => post != null);
  const [ordning, setOrdning] = useState(poster.map((p) => p.href));
  const [valda, setValda] = useState(val.valda.filter((href) => poster.some((p) => p.href === href)).slice(0, PERSONLIGA_VERKTYG_TAK.dator));
  const [fel, setFel] = useState(false);
  const [sparar, setSparar] = useState(false);
  const flytta = (/** @type {string} */ href, /** @type {number} */ steg) => setOrdning((nu) => {
    const i = nu.indexOf(href); const j = i + steg;
    if (i < 0 || j < 0 || j >= nu.length) return nu;
    const nya = [...nu]; [nya[i], nya[j]] = [nya[j], nya[i]]; return nya;
  });
  return <section aria-label={t("fast")} className="flex min-h-0 flex-1 flex-col gap-3">
    <p className="m-0 text-hjalp text-ink-muted">{t(val.sparasPa === "konto" ? "hintKonto" : "hint")}</p>
    <ul className="m-0 flex min-h-0 flex-1 list-none flex-col gap-2 overflow-auto p-0">
      {ordning.map((href, i) => {
        const post = poster.find((p) => p.href === href);
        if (!post) return null;
        const fast = valda.includes(href);
        return <li key={href} className="flex items-center gap-2">
          <div className="min-w-0 flex-1"><OpsCheckbox label={post.label} checked={fast} disabled={sparar || (!fast && valda.length >= PERSONLIGA_VERKTYG_TAK.dator)} onChange={(pa) => setValda((nu) => pa ? [...nu, href] : nu.filter((h) => h !== href))} /></div>
          <OpsButton iconOnly variant="ghost" ariaLabel={`${t("upp")}: ${post.label}`} disabled={sparar || i === 0} onClick={() => flytta(href, -1)}><span className="rotate-180"><ChevronNedIkon size={18} /></span></OpsButton>
          <OpsButton iconOnly variant="ghost" ariaLabel={`${t("ner")}: ${post.label}`} disabled={sparar || i === ordning.length - 1} onClick={() => flytta(href, 1)}><ChevronNedIkon size={18} /></OpsButton>
        </li>;
      })}
    </ul>
    {fel ? <p role="alert" className="m-0 text-hjalp text-danger">{t("fel")}</p> : null}
    <div className="flex shrink-0 gap-2">
      <OpsButton busyLabel={t("sparar")} onClick={async () => {
        setFel(false);
        setSparar(true);
        try { await val.onSpara({ valda: ordning.filter((href) => valda.includes(href)), ordning }); if (monterad.current) onKlar(); }
        catch { if (monterad.current) setFel(true); }
        finally { if (monterad.current) setSparar(false); }
      }}>{t("spara")}</OpsButton>
      <OpsButton variant="ghost" disabled={sparar} onClick={onKlar}>{t("avbryt")}</OpsButton>
    </div>
  </section>;
}


/** @param {unknown} val */
export function validatePersonligaVerktyg(val) {
  if (val === undefined) return;
  const v = /** @type {PersonligaVerktyg} */ (val);
  if (!v || typeof v.omfattning !== "string" || !v.omfattning || !Array.isArray(v.valda) || !v.valda.every((h) => typeof h === "string") || !Array.isArray(v.ordning) || !v.ordning.every((h) => typeof h === "string") || typeof v.onSpara !== "function") throw new Error("personligaVerktyg kräver omfattning, poster, valda, ordning och onSpara.");
  if (v.sparasPa !== undefined && v.sparasPa !== "enhet" && v.sparasPa !== "konto") throw new Error(`personligaVerktyg: sparasPa ska vara "enhet" eller "konto", fick ${JSON.stringify(v.sparasPa)}.`);
  validateNav(v.poster, "personligaVerktyg");
  if (new Set(v.poster.map((p) => p.href)).size !== v.poster.length) throw new Error("personligaVerktyg: poster ska ha unika adresser.");
}
