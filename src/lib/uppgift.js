/**
 * Uppgift: en inkorgstyp med en dag eller en tid, vem och prioritet (0.78.0, lifehub.app#103 lane 19).
 *
 * ══ ⛔ EN SANNING, I INKORGEN ═══════════════════════════════════════════════
 *
 * CP 2026-10-07: uppgiften lagras en gång, i Inkorgen. Idag, Kommande och
 * Kalendern visar den och kopierar den aldrig. Den är ingen händelse, så den
 * har inga svar och inga deltagare, och den får inget `handelseId`.
 *
 * ⛔ "SÅ SNART SOM MÖJLIGT" BLIR ALDRIG ETT DATUM. Ett automatiskt dagens datum
 * gör uppgiften försenad i morgon, fast ingen bestämt en dag. Vilket
 * prioritetsvärde som betyder det skickar appen in (`snarast`): listan är
 * ärendenas, och ordet är appens.
 */

import React from "react";
import { BockIkon } from "../components/icons.jsx";
import { giltigtDatum } from "./kalendrar.js";

/**
 * `YYYY-MM-DDTHH:MM`, väggklocka i gruppens zon. Ingen zon i strängen: en `Z`
 * hade flyttat dagen. Appen räknar om från gruppens zon innan den sparar.
 */
const UTFORSFORM = /^(\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01]))T([01]\d|2[0-3]):[0-5]\d$/;

/**
 * @typedef {object} Uppgift
 * @property {string} [id]
 * @property {string} rubrik
 * @property {string} [status] Appens ord. Vilka som är öppna och vilka som är klara skickar appen till `visaUppgifter`.
 * @property {string} [typ] Inkorgens typ. `visaUppgifter` läser bara poster med den typ appen skickat.
 * @property {string} [deadline] Senast den dagen, `YYYY-MM-DD`. Aldrig tillsammans med `utfors`.
 * @property {string} [utfors] Dag och tid, `YYYY-MM-DDTHH:MM`, väggklocka i gruppens zon. Aldrig tillsammans med `deadline`.
 * @property {string} [vem] Medlemmens uid.
 * @property {string} [prio] Prioritetens värde, ur samma lista som ärenden.
 */

/**
 * Det som är fel i en uppgift, som meningar. Tom lista: inget fel.
 *
 * @param {unknown} post
 * @param {string} [sprak] Skälens språk (`"en"`, annars svenska).
 * @returns {string[]}
 */
export function uppgiftFel(post, sprak = "sv") {
  const s = (/** @type {string} */ sv, /** @type {string} */ en) => (sprak === "en" ? en : sv);
  const r = post && typeof post === "object" ? /** @type {Record<string, unknown>} */ (post) : {};
  /** @type {string[]} */
  const fel = [];
  const rubrik = typeof r.rubrik === "string" ? r.rubrik.trim() : "";
  if (!rubrik) fel.push(s("Skriv en rubrik.", "Enter a title."));
  const harDeadline = r.deadline !== undefined && r.deadline !== null && r.deadline !== "";
  const harUtfors = r.utfors !== undefined && r.utfors !== null && r.utfors !== "";
  if (harDeadline && harUtfors) fel.push(s("En uppgift har antingen en deadline eller en tid den ska utföras, aldrig båda.", "A task has either a deadline or a time to do it, never both."));
  if (harDeadline && (typeof r.deadline !== "string" || !giltigtDatum(r.deadline))) fel.push(s("Deadline ska vara ett datum, ÅÅÅÅ-MM-DD.", "The deadline must be a date, YYYY-MM-DD."));
  if (harUtfors && (typeof r.utfors !== "string" || !UTFORSFORM.test(r.utfors) || !giltigtDatum(r.utfors.slice(0, 10)))) {
    fel.push(s("Utförs ska vara en dag och ett klockslag, ÅÅÅÅ-MM-DDTHH:MM.", "The time to do it must be a day and a time, YYYY-MM-DDTHH:MM."));
  }
  if (r.vem !== undefined && r.vem !== null && r.vem !== "" && (typeof r.vem !== "string" || !r.vem.trim())) fel.push(s("Vem ska vara en medlem.", "Who must be a member."));
  if (r.prio !== undefined && r.prio !== null && r.prio !== "" && (typeof r.prio !== "string" || !r.prio.trim())) fel.push(s("Prioriteten ska vara ett värde ur listan.", "The priority must be a value from the list."));
  if (r.status !== undefined && r.status !== null && r.status !== "" && (typeof r.status !== "string" || !r.status.trim())) {
    fel.push(s("Status ska vara ett ord.", "The status must be a word."));
  }
  if (r.typ !== undefined && r.typ !== null && r.typ !== "" && (typeof r.typ !== "string" || !r.typ.trim())) {
    fel.push(s("Typen ska vara ett ord.", "The type must be a word."));
  }
  return fel;
}

/**
 * Bygger uppgiften som skrivs i inkorgen, eller kastar med skälet.
 *
 * @param {Uppgift} post
 * @returns {Uppgift}
 */
export function byggUppgift(post, sprak = "sv") {
  const fel = uppgiftFel(post, sprak);
  if (fel.length) throw new Error(fel.join(" "));
  const rubrik = post.rubrik.trim();
  /** @type {Uppgift} */
  const ut = { rubrik, status: post.status || "ny" };
  if (post.id) ut.id = post.id;
  if (post.deadline) ut.deadline = post.deadline;
  if (post.utfors) ut.utfors = post.utfors;
  if (post.vem) ut.vem = post.vem.trim();
  if (post.prio) ut.prio = post.prio.trim();
  if (post.typ) ut.typ = post.typ.trim();
  return Object.freeze(ut);
}

/**
 * Kalenderdagar från `idag` till `iso`, båda `YYYY-MM-DD`. Ingen enhetsklocka.
 * @param {string} iso @param {string} idag @returns {number | null}
 */
function dagarKvar(iso, idag) {
  if (!giltigtDatum(iso) || !giltigtDatum(idag)) return null;
  const ms = 24 * 60 * 60 * 1000;
  const [a1, m1, d1] = idag.split("-").map(Number);
  const [a2, m2, d2] = iso.split("-").map(Number);
  return Math.round((Date.UTC(a2, m2 - 1, d2) - Date.UTC(a1, m1 - 1, d1)) / ms);
}

/**
 * @param {string} namn @param {unknown} v @returns {string[]}
 */
function statuslista(namn, v) {
  if (!Array.isArray(v) || v.length === 0 || v.some((s) => typeof s !== "string" || !s.trim())) {
    throw new Error(`visaUppgifter: ${namn} krävs, en lista med statusar. Utan den gissar funktionen, och en status appen använder hamnar i avvisade.`);
  }
  return v.map((s) => s.trim());
}

/**
 * @param {string} id
 * @param {(id: string) => void} onKlar
 * @param {string} text
 */
function bockKnapp(id, onKlar, text) {
  return React.createElement(
    "button",
    {
      type: "button",
      "aria-label": text,
      "data-uppgift-klar": id,
      className: "relative z-10 inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink-secondary hover:text-ink focus-visible:outline-2 focus-visible:outline-accent",
      onClick: (/** @type {React.MouseEvent} */ e) => {
        e.preventDefault();
        e.stopPropagation();
        onKlar(id);
      },
    },
    React.createElement(BockIkon, { size: 18 }),
  );
}

/**
 * Var uppgifterna syns, härlett ur inkorgens poster. Ingenting skrivs.
 *
 * @param {ReadonlyArray<Uppgift & { id?: string }>} poster
 * @param {{ idag: string, snarast: string, oppna: readonly string[], klara: readonly string[], typ: string, onKlar?: (id: string) => void, bock?: string, namnFor?: (uid: string) => string, sprak?: string }} config
 * @returns {{
 *   idag: import("./events.js").OpsEvent[],
 *   kommande: import("./events.js").OpsEvent[],
 *   kalender: import("./calendar.js").CalendarEntry[],
 *   inkorg: Uppgift[],
 *   hanterade: Uppgift[],
 *   avvisade: { id: string, fel: string[] }[],
 *   ovriga: number,
 * }}
 */
export function visaUppgifter(poster, config) {
  if (!config || typeof config.idag !== "string" || !giltigtDatum(config.idag)) {
    throw new Error("visaUppgifter: idag krävs, ÅÅÅÅ-MM-DD i gruppens zon. Ett Date är enhetens klocka och byter dag vid midnatt mot kalendern.");
  }
  if (!config.snarast || typeof config.snarast !== "string") {
    throw new Error("visaUppgifter: snarast krävs, prioritetens värde för så snart som möjligt. Utan det blir en odaterad uppgift tyst bara en inkorgsrad.");
  }
  const oppna = statuslista("oppna", config.oppna);
  const klara = statuslista("klara", config.klara);
  const bada = oppna.filter((s) => klara.includes(s));
  if (bada.length) {
    throw new Error(`visaUppgifter: ${bada.join(", ")} står som både öppen och klar.`);
  }
  if (typeof config.typ !== "string" || !config.typ.trim()) {
    throw new Error("visaUppgifter: typ krävs, inkorgens typ för en uppgift. Utan den hamnar ett ärende med samma prioritet på Idag.");
  }
  const bock = config.bock || (config.sprak === "en" ? "Mark as done" : "Markera klar");
  /** @type {import("./events.js").OpsEvent[]} */
  const idag = [];
  /** @type {import("./events.js").OpsEvent[]} */
  const kommande = [];
  /** @type {import("./calendar.js").CalendarEntry[]} */
  const kalender = [];
  /** @type {Uppgift[]} */
  const inkorg = [];
  /** @type {Uppgift[]} */
  const hanterade = [];
  /** @type {{ id: string, fel: string[] }[]} */
  const avvisade = [];
  let ovriga = 0;

  for (const post of poster || []) {
    if (!post || post.typ !== config.typ) {
      ovriga += 1;
      continue;
    }
    const id = post.id ? String(post.id) : "";
    const fel = uppgiftFel(post, config.sprak);
    if (!id) fel.push(config.sprak === "en" ? "The task has no id." : "Uppgiften saknar id.");
    if (fel.length) {
      avvisade.push({ id, fel });
      continue;
    }
    const status = typeof post.status === "string" ? post.status : "";
    if (status && klara.includes(status)) {
      hanterade.push(post);
      continue;
    }
    if (status && !oppna.includes(status)) {
      avvisade.push({ id, fel: [config.sprak === "en" ? `The status "${status}" is neither open nor done.` : `Status "${status}" är varken öppen eller klar.`] });
      continue;
    }
    const dag = post.deadline || (post.utfors ? post.utfors.slice(0, 10) : "");
    const tid = post.utfors ? post.utfors.slice(11, 16) : "";
    const dagar = dag ? dagarKvar(dag, config.idag) : null;
    const snarast = !dag && post.prio === config.snarast;
    const atgard = config.onKlar ? bockKnapp(id, config.onKlar, bock) : undefined;
    const vem = post.vem ? (config.namnFor ? config.namnFor(post.vem) : post.vem) : undefined;
    /** @type {import("./events.js").OpsEvent} */
    const rad = {
      id,
      title: post.rubrik.trim(),
      daysLeft: snarast ? 0 : dagar,
      ...(snarast ? { snarast: true } : {}),
      ...(vem ? { role: vem } : {}),
      ...(atgard ? { atgard } : {}),
      ...(post.deadline ? { deadline: post.deadline } : {}),
      ...(tid ? { when: tid } : {}),
    };
    if (!dag && !snarast) {
      inkorg.push(post);
      continue;
    }
    if (snarast || (dagar !== null && dagar <= 0)) idag.push(rad);
    else if (dagar !== null && dagar > 0) kommande.push(rad);
    else {
      avvisade.push({ id, fel: [config.sprak === "en" ? "The date could not be read." : "Datumet gick inte att läsa."] });
      continue;
    }
    if (dag && dagar !== null) {
      kalender.push({
        id,
        date: dag,
        title: post.rubrik.trim(),
        ...(post.deadline ? { allDay: true } : {}),
        ...(tid ? { not: tid } : {}),
        ...(atgard ? { atgard } : {}),
      });
    }
  }

  // Försenat först, sedan i dag, sedan en odaterad "så snart som möjligt" (daysLeft 0 men utan dag).
  const ordning = (/** @type {import("./events.js").OpsEvent} */ r) => (r.daysLeft === 0 && !r.deadline && !r.when ? 0.5 : /** @type {number} */ (r.daysLeft));
  idag.sort((a, b) => ordning(a) - ordning(b));
  kommande.sort((a, b) => /** @type {number} */ (a.daysLeft) - /** @type {number} */ (b.daysLeft));
  return { idag, kommande, kalender, inkorg, hanterade, avvisade, ovriga };
}
