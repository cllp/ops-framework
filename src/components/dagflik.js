import { createContext, useContext, useEffect } from "react";

/**
 * Kalendern registrerar samma skapa-åtgärd som dess plus använder.
 * Ref i stället för en kopia av de valda dagarna (#1276).
 * @type {import("react").Context<import("react").MutableRefObject<(() => void) | null> | null>}
 */
export const DagflikSkapa = createContext(/** @type {import("react").MutableRefObject<(() => void) | null> | null} */ (null));

/**
 * Registrera vyns egen skapa-åtgärd i den gemensamma dagflikens meny.
 * Samma callback används som av vyn, så valt datum inte får en kopia i skalet.
 * Utanför skalet finns ingen dagflik och inget registreras.
 * @param {(() => void) | undefined} onSkapa
 */
export function useDagflikSkapa(onSkapa) {
  const mal = useContext(DagflikSkapa);
  useEffect(() => {
    if (!mal || !onSkapa) return undefined;
    mal.current = onSkapa;
    return () => { if (mal.current === onSkapa) mal.current = null; };
  }, [mal, onSkapa]);
}
