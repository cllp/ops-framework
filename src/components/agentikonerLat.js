import { useEffect, useSyncExternalStore } from "react";

/**
 * Hämtar ikonkatalogen en gång och säger till alla märken när den finns (cllp/lifehub.app#1633).
 *
 * ⛔ INGEN `Suspense`. En avatar som kastar ett löfte hade bytt hela listan mot en laddningsyta. Märket ritar förvalets ikon i samma ruta tills
 * katalogen finns, så ingenting hoppar.
 */

/** @type {typeof import("./agentikonkatalog.jsx").AGENTIKONER | null} */
let katalog = null;
/** @type {Promise<typeof import("./agentikonkatalog.jsx").AGENTIKONER> | null} */
let laddning = null;
/** @type {Set<() => void>} */
const lyssnare = new Set();

/**
 * Hämtar ikonerna. En app kan anropa den i förväg, till exempel innan agentens sida öppnas.
 * Ett fel nollar löftet, så att nästa anrop försöker igen.
 */
export function laddaAgentikoner() {
  if (katalog) return Promise.resolve(katalog);
  laddning ??= import("./agentikonkatalog.jsx").then(
    (m) => {
      katalog = m.AGENTIKONER;
      for (const f of lyssnare) f();
      return katalog;
    },
    (fel) => {
      laddning = null;
      throw fel;
    },
  );
  return laddning;
}

/** @param {() => void} f */
const prenumerera = (f) => {
  lyssnare.add(f);
  return () => {
    lyssnare.delete(f);
  };
};
const las = () => katalog;

/** @param {boolean} behovs Falskt för förvalet, som inte behöver någon nedladdning. */
export function useAgentikonkatalog(behovs) {
  const k = useSyncExternalStore(prenumerera, las, las);
  useEffect(() => {
    if (!behovs || katalog) return;
    laddaAgentikoner().catch((fel) => console.error("ops-framework: agentikonerna kunde inte hämtas, förvalet ritas.", fel));
  }, [behovs]);
  return k;
}
