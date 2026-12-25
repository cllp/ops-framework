import path from "node:path";

/**
 * Avsnitt 70 i check-skalyta: SÖK OCH ⋮ MER I VARJE SAMTAL PÅ TELEFON (cllp/lifehub.app#1742).
 *
 * På telefon ritar skalet samtalets smala rad. Den bar bara Sök och Chattinfo i gruppchatten och i ett samtal med en person, så Tysta notiser och mejl
 * gick inte att nå. Nu bär varje samtal samma ⋮ Mer som tråden (#1473). jsdom kör ingen CSS (regel 12), så raden och menyn mäts här, i ljust och mörkt:
 *
 *   (1) 390 px, gruppchatten, ett samtal med en person och tråden: raden är Tillbaka, namnet, Sök och ⋮ Mer. Varje knapp är minst 44 px, hel inom
 *       fönstret och tryckbar i sin mitt, och inget ligger ovanpå något annat. Golv: namnet är så långt att det kortas (annars prövas inte överflödet).
 *   (2) Menyn, öppnad med ett tryck: Mejl, Tysta notiser och Chattinfo sist, i samma ordning som i tråden. Den står under raden, hel inom fönstret, varje
 *       rad är minst 44 px och tryckbar, och Mer säger `aria-expanded="true"`.
 *   (3) Escape stänger, och fokus är tillbaka på Mer.
 *   (4) 768 och 1280 px: samtalets egen rubrikrad har Mejl, Tysta notiser, Sök och Chattinfo, och ingen ⋮ Mer.
 *
 * Med `--bilder` sparas raden och den öppna menyn, i båda temana.
 *
 * Kör ensamt: `node scripts/check-skalyta.mjs --bara-mer`. Hela körningen kör det också.
 */

/** @typedef {import("./skalyta0106.mjs").Verktyg} Verktyg */

const SIST = ["Mejl", "Tysta notiser", "Chattinfo"];

/** Knapparna, rubriken och raderna i menyn, med mått och om mitten går att trycka på. @param {import("playwright").Page} page */
const mat = (page) =>
  page.evaluate(() => {
    /** @param {Element} e */
    const m = (e) => {
      const r = e.getBoundingClientRect();
      const topp = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return { namn: e.getAttribute("aria-label") ?? (e.textContent || "").trim(), x: r.left, y: r.top, h: r.height, w: r.width, hoger: r.right, botten: r.bottom, tryckbar: topp !== null && (e === topp || e.contains(topp)) };
    };
    const rad = document.querySelector("[data-ops-detaljrad]");
    const titel = /** @type {HTMLElement | null} */ (rad?.querySelector("[data-ops-detalj-titel]") ?? null);
    const meny = document.querySelector('[role="menu"]');
    const ruta = meny?.closest("[data-radix-popper-content-wrapper]");
    return {
      rad: rad ? m(rad) : null,
      knappar: rad ? [...rad.querySelectorAll("button")].map(m) : [],
      titel: titel ? { ...m(titel), kortad: titel.scrollWidth > titel.clientWidth } : null,
      ruta: ruta ? m(ruta) : null,
      rader: meny ? [...meny.querySelectorAll('[role="menuitem"]')].map(m) : [],
      expanderad: rad?.querySelector('button[aria-label="Mer"]')?.getAttribute("aria-expanded") ?? null,
      fokus: document.activeElement?.getAttribute("aria-label") ?? null,
      over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      vw: document.documentElement.clientWidth,
      vh: window.innerHeight,
    };
  });

/** @param {Verktyg} v */
export async function merISamtalen(v) {
  for (const tema of ["light", "dark"])
    for (const vilket of ["grupp", "privat", "trad"]) {
      const namn = `Mer ${vilket} 390 px ${tema}`;
      /** @type {import("playwright").BrowserContext | null} */
      let context = null;
      try {
        const o = await v.oppna("chattmer", { width: 390, height: 844 }, tema, 1, vilket);
        context = o.context;
        const { page } = o;
        await page.locator("[data-ops-detaljrad]").waitFor();
        await page.locator("[data-ops-samtal] [data-meddelande], [data-ops-trad] [data-meddelande]").first().waitFor();
        const a = await mat(page);
        v.matt.push(`${namn}, raden: ${JSON.stringify({ rad: a.rad, titel: a.titel, knappar: a.knappar })}`);
        v.krav(a.knappar.map((k) => k.namn).join("|") === "Tillbaka|Sök i samtalet|Mer", `${namn}: raden har ${a.knappar.map((k) => k.namn).join(", ")}, väntat Tillbaka, Sök i samtalet och Mer (#1742).`);
        v.krav(a.titel?.kortad === true, `${namn}: namnet ska vara så långt att det kortas. Golv.`);
        v.krav(a.knappar.every((k) => k.w >= 43.5 && k.h >= 43.5 && k.x >= 0 && k.hoger <= a.vw + 0.5 && k.tryckbar), `${namn}: varje knapp ska vara minst 44 px, hel inom fönstret och tryckbar (${JSON.stringify(a.knappar)}).`);
        const delar = [a.knappar[0], a.titel, ...a.knappar.slice(1)];
        v.krav(delar.every((d, i) => i === 0 || (d && delar[i - 1] && d.x >= /** @type {any} */ (delar[i - 1]).hoger - 0.5)), `${namn}: pilen, namnet och knapparna ligger på varandra (${JSON.stringify(delar.map((d) => [d?.namn, d?.x, d?.hoger]))}).`);
        v.krav(a.over <= 0, `${namn}: sidan rullar ${a.over} px i sidled.`);
        if (v.bildmapp) await page.screenshot({ path: path.join(v.bildmapp, `${vilket}-390-${tema}-rad.png`) });

        await page.locator('[data-ops-detaljrad] button[aria-label="Mer"]').click();
        await page.getByRole("menu").waitFor();
        await page.waitForTimeout(250);
        const b = await mat(page);
        v.matt.push(`${namn}, menyn: ${JSON.stringify({ ruta: b.ruta, rader: b.rader })}`);
        const rader = b.rader.map((r) => r.namn);
        v.krav(rader.slice(-3).join("|") === SIST.join("|"), `${namn}: menyn har ${rader.join(", ")}, väntat ${SIST.join(", ")} sist.`);
        if (vilket !== "trad") v.krav(rader.length === 3, `${namn}: menyn har ${rader.length} rader (${rader.join(", ")}), väntat tre.`);
        v.krav(b.rader.every((r) => r.h >= 43.5 && r.tryckbar), `${namn}: varje rad i menyn ska vara minst 44 px och tryckbar (${JSON.stringify(b.rader)}).`);
        v.krav(!!b.ruta && !!b.rad && b.ruta.y >= b.rad.botten - 0.5 && b.ruta.x >= 0 && b.ruta.hoger <= b.vw && b.ruta.botten <= b.vh, `${namn}: menyn ska stå under raden och vara hel inom fönstret (${JSON.stringify({ ruta: b.ruta, rad: b.rad })}).`);
        v.krav(b.expanderad === "true", `${namn}: Mer ska säga aria-expanded="true" med menyn öppen (${b.expanderad}).`);
        v.krav(b.over <= 0, `${namn}: sidan rullar ${b.over} px i sidled med menyn öppen.`);
        if (v.bildmapp) await page.screenshot({ path: path.join(v.bildmapp, `${vilket}-390-${tema}-meny.png`) });

        await page.keyboard.press("Escape");
        await page.getByRole("menu").waitFor({ state: "detached" });
        // Rutan lämnar tillbaka fokus i en egen uppgift efter att den försvunnit. Kommer det aldrig faller kravet nedan.
        await page.waitForFunction(() => document.activeElement?.getAttribute("aria-label") === "Mer", null, { timeout: 2000 }).catch(() => {});
        const c = await mat(page);
        v.krav(c.fokus === "Mer" && c.expanderad === "false", `${namn}: Escape ska stänga menyn och lämna fokus på Mer (${JSON.stringify({ fokus: c.fokus, expanderad: c.expanderad })}).`);
      } catch (e) {
        v.krav(false, `${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
      }
      await context?.close();
    }

  for (const vp of [{ width: 768, height: 1024 }, { width: 1280, height: 900 }])
    for (const vilket of ["grupp", "privat"]) {
      const namn = `Mer ${vilket} ${vp.width} px`;
      /** @type {import("playwright").BrowserContext | null} */
      let context = null;
      try {
        const o = await v.oppna("chattmer", vp, "light", 1, vilket);
        context = o.context;
        await o.page.locator("[data-ops-samtal] header [data-chattverktyg]").first().waitFor();
        const d = await o.page.evaluate(() => ({
          verktyg: [...document.querySelectorAll("[data-ops-samtal] header [data-chattverktyg]")].map((e) => e.getAttribute("data-chattverktyg")),
          smal: document.querySelectorAll("[data-ops-detaljrad]").length,
        }));
        v.krav(d.verktyg.join() === "mejl,tyst,sok,info" && d.smal === 0, `${namn}: rubrikraden är ${JSON.stringify(d)}, väntat mejl, tyst, sok och info och ingen smal rad.`);
        // Samma bild varje gång, så att två byggen går att jämföra bild för bild: raderna tonar in.
        if (v.bildmapp) {
          await o.page.waitForTimeout(500);
          await o.page.screenshot({ path: path.join(v.bildmapp, `${vilket}-${vp.width}-light.png`) });
        }
      } catch (e) {
        v.krav(false, `${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
      }
      await context?.close();
    }
}
