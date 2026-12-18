import { cx } from "../lib/cx.js";
import { ChevronVansterIkon } from "./icons.jsx";

const KNAPP = "inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-base text-ink-muted transition-colors duration-(--duration-fast) ease-standard hover:text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent";

/**
 * Den smala toppraden i detaljläget på telefon (cllp/lifehub.app#1468): tillbaka, rubrik med en rad under, högst två åtgärder. Inget streck under.
 * Skalet ritar den i stället för den vanliga toppraden, se `detaljlage.js`.
 *
 * @param {{ detalj: import("./detaljlage.js").DetaljPost }} props
 */
export function OpsDetaljRad({ detalj }) {
  return (
    <header data-ops-topprad="" data-ops-detaljrad="" className={cx("sticky top-0 z-(--z-chrome) bg-surface pt-(--safe-top)")}>
      <div className="flex h-(--topbar-height) items-center gap-1 px-1">
        <button type="button" data-ops-detalj-tillbaka="" aria-label={detalj.tillbakaEtikett} onClick={detalj.onTillbaka} className={KNAPP}>
          <ChevronVansterIkon size={22} />
        </button>
        <div className="min-w-0 flex-1 px-1">
          <div data-ops-detalj-titel="" className="truncate text-etikett font-medium text-ink">{detalj.titel}</div>
          {detalj.undertitel ? <div data-ops-detalj-undertitel="" className="truncate text-liten text-ink-muted">{detalj.undertitel}</div> : null}
        </div>
        {detalj.atgarder.map((a) => (
          <button
            key={a.etikett}
            type="button"
            data-ops-detalj-atgard=""
            aria-label={a.etikett}
            aria-pressed={a.pressed}
            aria-expanded={a.expanded}
            onClick={a.onClick}
            className={KNAPP}
          >
            {a.ikon}
          </button>
        ))}
      </div>
    </header>
  );
}
