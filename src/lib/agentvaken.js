/**
 * Agentens vakenläge, mätt ur samma statusdokument som chattens statusrad (cllp/lifehub.app#1543 skiva a).
 *
 * Tre lägen, ingen gissning:
 *   arbetar: statusraden är satt eller uppdaterad de senaste två minuterna (`agentstatus`);
 *   vackt: agenten är väckt men har ännu inte satt status, och bara när anroparen säger att den är väckt;
 *   vila: ingen punkt. En extern agent i vila är inte fel och går att nämna ändå.
 *
 * ⛔ VÄCKT GISSAS ALDRIG. Utan `vackt` blir läget vila, även om någon just skickat ett meddelande.
 */

import { agentId as gruppensAgentId } from "./grupp.js";
import { AGENTSTATUS_ID, AGENTSTATUSTEXT_MAX, agentstatus } from "./samtal.js";

/**
 * @typedef {"arbetar" | "vackt" | "vila"} AgentVakenLage
 * @typedef {{ lage: AgentVakenLage, text: string, sedan: number | null }} AgentVaken
 */

/**
 * Statusdokumentet för en agent. Appens inbyggda agent (`agentId(groupId)`) skriver `agent`. Varje annan agent skriver ett
 * dokument med sin uid, samma uppdelning som statusraden i chatten.
 *
 * @param {string} uid
 * @param {{ dok?: unknown, alla?: ReadonlyArray<{ id?: string }> | null, groupId?: string | null }} kalla
 * @returns {unknown}
 */
export function statusDokForAgent(uid, kalla = {}) {
  if (typeof uid !== "string" || !uid) return null;
  const alla = Array.isArray(kalla.alla) ? kalla.alla : [];
  const groupId = typeof kalla.groupId === "string" && kalla.groupId ? kalla.groupId : null;
  const inbyggd = groupId ? gruppensAgentId(groupId) : null;
  if (uid === inbyggd || uid === AGENTSTATUS_ID) {
    if (kalla.dok !== undefined && kalla.dok !== null) return kalla.dok;
    return alla.find((r) => r && r.id === AGENTSTATUS_ID) ?? null;
  }
  return alla.find((r) => r && r.id === uid) ?? null;
}

/**
 * Agentens egen korta rad ur statusdokumentet, eller tom sträng. Samma kapning som chattens statusrad.
 * @param {unknown} dok
 * @returns {string}
 */
export function agentensStatustext(dok) {
  if (!dok || typeof dok !== "object") return "";
  const t = /** @type {{ text?: unknown }} */ (dok).text;
  return typeof t === "string" ? t.trim().slice(0, AGENTSTATUSTEXT_MAX) : "";
}

/**
 * Läget för en agent just nu.
 *
 * @param {{ dok?: unknown, vackt?: boolean, nu?: number }} p
 *   `vackt` är sant bara när väckningen är känd (klientens väckning efter ett skickat meddelande, eller en prop). Utelämnad: ingen gissning.
 * @returns {AgentVaken}
 */
export function agentVakenLage({ dok = null, vackt = false, nu = Date.now() } = {}) {
  const visning = agentstatus(dok, nu);
  if (visning && !("fel" in visning)) {
    return { lage: "arbetar", text: agentensStatustext(dok), sedan: visning.sedan };
  }
  // En gammal eller ogiltig status är inte "väckt utan status". Då är läget vila, och chattens felrad säger resten.
  if (visning && "fel" in visning) return { lage: "vila", text: "", sedan: null };
  if (vackt === true) return { lage: "vackt", text: "", sedan: null };
  return { lage: "vila", text: "", sedan: null };
}

/**
 * Sant när `vackta` innehåller agentens uid. En mängd, en lista eller ingenting.
 * @param {unknown} vackta
 * @param {string} uid
 * @returns {boolean}
 */
export function agentenArVackt(vackta, uid) {
  if (!uid) return false;
  if (vackta instanceof Set) return vackta.has(uid);
  if (Array.isArray(vackta)) return vackta.includes(uid);
  return false;
}
