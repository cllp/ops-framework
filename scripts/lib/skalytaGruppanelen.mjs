import path from "node:path";

/**
 * Avsnitt 68 i check-skalyta: GRUPPANELEN OCH HUSET (cllp/ops-framework#727, ersätter gruppkolumnen från #685).
 *
 * CP 2026-12-10, "Kör på 2", med skisserna `gruppanelen-v1.1.png` och `hemknappen-v1.0.png`: en halvgenomskinlig glaspanel från vänster,
 * ca 272 px, under toppraden, med ikon och namn per grupp och Ny grupp sist. Den öppnas med ett tryck på gruppikonen och ett långtryck på
 * Meny, och stängs med ett tryck utanför, ett nytt tryck på ikonen och Escape. Inget svep åt höger. Huset står först bland ikonerna till
 * höger. jsdom kör ingen CSS och inga riktiga fingrar (regel 12), så formen och trycken mäts här, med pekskärm och Chromes egna
 * touch-händelser (`Input.dispatchTouchEvent`), i ljust och mörkt tema:
 *
 *   (1) STÄNGD vid 390 px: ingen panel, Meny bär ett långtryck, och huset står till höger om gruppikonen och före alla andra ikoner till
 *       höger.
 *   (2) ETT TRYCK PÅ GRUPPIKONEN öppnar panelen (och inget ark), och ikonen säger `aria-expanded="true"`.
 *   (3) FORMEN (cllp/lifehub.app#1351: ett eget glasark): arket står 12 px från vänsterkanten, är 272 px brett (högst 1 px ifrån), börjar strax
 *       under huvudet och slutar ovanför fönstrets underkant. Ytan
 *       är halvgenomskinlig med oskärpa, och täckande med `prefers-reduced-transparency`. Golv: fem grupprader och Ny grupp sist, den
 *       aktiva (Bandet) markerad, ingen rad Översikt och inga roller.
 *   (4) HUVUDET DÄMPAS INTE: slöjan börjar under huvudet, och gruppikonen syns kvar uppe till vänster.
 *   (5) ETT TRYCK UTANFÖR stänger panelen, och trycket når inte sidan under.
 *   (6) LÅNGTRYCK PÅ MENY (650 ms) öppnar panelen, och ett tryck på en grupp byter grupp och stänger den.
 *   (7) ETT NYTT TRYCK PÅ GRUPPIKONEN stänger panelen.
 *   (8) INGET SVEP: ett svep åt höger i nedre tredjedelen öppnar ingenting.
 *   (9) VID 1280 PX står huset i högerklungan, och grupplistan är den fasta panelen som förut (ingen glaspanel).
 *  (10) NY GRUPP SIST i panelen öppnar formuläret "Ny grupp" och stänger panelen, och plusset har kvar sin rad. Ersätter 0.37.0 i check-skalyta
 *       (arket utan "Skapa grupp"): CP 2026-12-10, skissen v1.1 har Ny grupp sist.
 *
 * Med `--bilder` sparas panelen stängd och öppen vid 390 px och huvudet vid 1280 px, i båda temana.
 *
 * Kör ensamt: `node scripts/check-skalyta.mjs --bara-gruppanelen`. Hela körningen kör det också.
 */

/** @typedef {import("./skalyta0106.mjs").Verktyg} Verktyg */

const VY = { width: 390, height: 844 };
const DATOR = { width: 1280, height: 800 };

/** @param {import("playwright").Page} page */
const oppenNu = (page) => page.evaluate(() => document.querySelector("[data-gruppanel-glas]") !== null);

/** @param {import("playwright").Page} page @param {string} valjare */
async function mitten(page, valjare) {
  const r = await page.locator(valjare).first().boundingBox();
  if (!r) throw new Error(`${valjare} saknas`);
  return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) };
}

/**
 * Ett finger genom Chromes egen pekskärm: samma händelser (`touch*` och `pointer*` med typen touch) som en telefon skickar.
 * @param {import("playwright").CDPSession} cdp
 */
function finger(cdp) {
  const skicka = (/** @type {string} */ type, /** @type {{ x: number, y: number }[]} */ punkter) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: punkter });
  return {
    /** @param {{ x: number, y: number }} p @param {number} ms */
    async hall(p, ms) {
      await skicka("touchStart", [p]);
      await new Promise((r) => setTimeout(r, ms));
      await skicka("touchEnd", []);
    },
    /** @param {{ x: number, y: number }} p */
    async tryck(p) {
      await skicka("touchStart", [p]);
      await new Promise((r) => setTimeout(r, 60));
      await skicka("touchEnd", []);
    },
    /** @param {{ x: number, y: number }} fran @param {number} dx */
    async svep(fran, dx) {
      await skicka("touchStart", [fran]);
      for (let i = 1; i <= 8; i += 1) {
        await new Promise((r) => setTimeout(r, 16));
        await skicka("touchMove", [{ x: fran.x + Math.round((dx * i) / 8), y: fran.y }]);
      }
      await skicka("touchEnd", []);
    },
  };
}

/** @param {Verktyg} verktyg @param {"light" | "dark"} tema */
async function telefon({ oppna, krav, matt, bildmapp }, tema) {
  const namn = `68 gruppanelen 390 ${tema}`;
  const { page, context } = await oppna("gruppkolumn", VY, tema, 1, "g2", 0, { kontext: { isMobile: true, hasTouch: true } });
  let steg = "start";
  try {
    const cdp = await context.newCDPSession(page);
    const f = finger(cdp);
    const vanta = (/** @type {number} */ ms) => page.waitForTimeout(ms);

    // (1) Stängd, och huset.
    steg = "1 stängd";
    krav(!(await oppenNu(page)), `${namn} (1): panelen står öppen innan något öppnat den.`);
    const huvud = await page.evaluate(() => {
      const nav = document.querySelector("nav[data-ops-bottenrad]");
      const meny = nav ? [...nav.querySelectorAll("button")].find((b) => (b.textContent || "").trim() === "Meny") : null;
      const synlig = (/** @type {Element} */ el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      };
      const header = document.querySelector("header");
      const ikon = header?.querySelector("[data-gruppvaxlare]");
      const hus = header?.querySelector("[data-hemikon]");
      const ovriga = header ? [...header.querySelectorAll("button, a")].filter((el) => synlig(el) && el !== ikon && el !== hus && !ikon?.contains(el)) : [];
      return {
        menyLang: meny ? meny.hasAttribute("data-langtryck") : null,
        ikonX: ikon && synlig(ikon) ? ikon.getBoundingClientRect().left : null,
        husX: hus && synlig(hus) ? hus.getBoundingClientRect().left : null,
        ovrigaX: ovriga.map((el) => el.getBoundingClientRect().left),
      };
    });
    matt.push(`${namn}: gruppikonen x ${huvud.ikonX}, huset x ${huvud.husX}, övriga ikoner x ${huvud.ovrigaX.map((x) => Math.round(x)).join(", ")}`);
    krav(huvud.menyLang === true, `${namn} (1): Meny i bottenraden bär inget långtryck (data-langtryck: ${huvud.menyLang}).`);
    krav(huvud.ikonX !== null && huvud.husX !== null, `${namn} (1): gruppikonen (${huvud.ikonX}) eller huset (${huvud.husX}) syns inte i huvudet.`);
    krav(huvud.ovrigaX.length >= 2, `${namn} (1): bara ${huvud.ovrigaX.length} andra ikoner i huvudet, väntade minst två (golv).`);
    krav(huvud.husX !== null && huvud.ikonX !== null && huvud.husX > huvud.ikonX + 100 && huvud.ovrigaX.every((x) => x > /** @type {number} */ (huvud.husX)), `${namn} (1): huset står inte först bland ikonerna till höger (hus ${huvud.husX}, övriga ${huvud.ovrigaX.join(", ")}).`);
    if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `gruppanelen-390-${tema}-stangd.png`) });

    // (2) Ett tryck på gruppikonen.
    steg = "2 tryck på ikonen";
    const ikon = await mitten(page, "header [data-gruppvaxlare]");
    await f.tryck(ikon);
    await vanta(300);
    krav(await oppenNu(page), `${namn} (2): ett tryck på gruppikonen öppnade inte panelen.`);
    const efterTryck = await page.evaluate(() => ({
      dialoger: document.querySelectorAll('[role="dialog"]').length,
      expanded: document.querySelector("header [data-gruppvaxlare]")?.getAttribute("aria-expanded") ?? null,
    }));
    krav(efterTryck.dialoger === 1, `${namn} (2): ${efterTryck.dialoger} dialoger öppna, väntade bara panelen.`);
    krav(efterTryck.expanded === "true", `${namn} (2): gruppikonen säger aria-expanded="${efterTryck.expanded}".`);

    // (3) Formen.
    steg = "3 formen";
    const form = await page.evaluate(() => {
      const p = /** @type {HTMLElement | null} */ (document.querySelector("[data-gruppanel-glas]"));
      const h = document.querySelector("header");
      if (!p || !h) return null;
      const r = p.getBoundingClientRect();
      const st = getComputedStyle(p);
      const m = st.backgroundColor.match(/[\d.]+/g) || [];
      const alfa = st.backgroundColor.startsWith("rgba") || st.backgroundColor.includes("/") ? Number(m[m.length - 1]) : 1;
      const rader = [...p.querySelectorAll("button")].map((b) => ({ namn: (b.querySelector(".truncate")?.textContent || "").trim(), aktiv: b.getAttribute("aria-current") === "true" }));
      return { left: r.left, top: r.top, bottom: r.bottom, bredd: r.width, huvudBotten: h.getBoundingClientRect().bottom, hojd: window.innerHeight, alfa, oskarpa: st.backdropFilter || st.webkitBackdropFilter || "", farg: st.backgroundColor, rader, text: p.textContent || "" };
    });
    if (!form) {
      krav(false, `${namn} (3): ingen panel att mäta.`);
    } else {
      matt.push(`${namn}: panelen x ${form.left}, y ${form.top} till ${form.bottom} av ${form.hojd} (huvudet slutar ${form.huvudBotten}), bredd ${form.bredd}, ${form.farg}, ${form.oskarpa || "ingen oskärpa"}, rader ${form.rader.map((r) => r.namn).join(" / ")}`);
      // ⛔ cllp/lifehub.app#1351 (CP 2026-12-15): panelen är ett eget glasark med luft runt om (`--gruppark-luft`, 12 px), inte en kolumn mot
      // vänsterkanten och huvudet. Den börjar strax under huvudet och slutar ovanför fönstrets underkant (bottenraden), så hög som sitt innehåll.
      krav(Math.abs(form.left - 12) <= 0.5, `${namn} (3): arket står inte 12 px från vänsterkanten (x ${form.left}).`);
      krav(Math.abs(form.bredd - 272) <= 1, `${namn} (3): panelen är ${form.bredd} px bred, inte 272.`);
      krav(form.top > form.huvudBotten + 2 && form.top <= form.huvudBotten + 14, `${namn} (3): arket börjar vid y ${form.top}, inte med luft strax under huvudet (${form.huvudBotten}).`);
      krav(form.bottom < form.hojd - 12, `${namn} (3): arket slutar vid y ${form.bottom}, inte ovanför fönstrets underkant (${form.hojd}).`);
      krav(form.alfa > 0.5 && form.alfa < 1, `${namn} (3): panelen är inte halvgenomskinlig (${form.farg}).`);
      krav(/blur/.test(form.oskarpa), `${namn} (3): panelen har ingen oskärpa bakom sig (${form.oskarpa || "ingen"}).`);
      krav(form.rader.length === 6 && form.rader[5].namn === "Ny grupp", `${namn} (3): raderna är ${form.rader.map((r) => r.namn).join(", ")}, väntade fem grupper och Ny grupp sist.`);
      krav(form.rader.filter((r) => r.aktiv).map((r) => r.namn).join() === "Bandet", `${namn} (3): den aktiva gruppen (Bandet) är inte den enda markerade.`);
      krav(!/Översikt|Ägare|Admin|medlemmar/.test(form.text), `${namn} (3): panelen bär en rad Översikt, en roll eller ett medlemsantal ("${form.text.slice(0, 120)}").`);
    }
    await cdp.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-transparency", value: "reduce" }] });
    const tackt = await page.evaluate(() => {
      const p = document.querySelector("[data-gruppanel-glas]");
      return p ? getComputedStyle(p).backgroundColor : null;
    });
    krav(Boolean(tackt) && !/rgba|\//.test(/** @type {string} */ (tackt)), `${namn} (3): med mindre genomskinlighet vald är panelen inte täckande (${tackt}).`);
    await cdp.send("Emulation.setEmulatedMedia", { features: [] });

    // (4) Huvudet dämpas inte.
    steg = "4 huvudet";
    // ⛔ Inte `elementFromPoint`: Radix sätter `pointer-events: none` på <body> medan panelen är öppen, och då svarar den <html> överallt utanför.
    // Slöjans och panelens överkant jämförs med huvudets underkant i stället.
    const lager = await page.evaluate(() => {
      const h = document.querySelector("header");
      const sloja = document.querySelector("[data-gruppanel-glas-sloja]");
      const p = document.querySelector("[data-gruppanel-glas]");
      return { huvud: h ? h.getBoundingClientRect().bottom : null, sloja: sloja ? sloja.getBoundingClientRect().top : null, panel: p ? p.getBoundingClientRect().top : null };
    });
    krav(lager.huvud !== null && lager.sloja !== null && lager.panel !== null && lager.sloja >= lager.huvud - 1.5 && lager.panel >= lager.huvud - 1.5, `${namn} (4): slöjan (${lager.sloja}) eller panelen (${lager.panel}) börjar ovanför huvudets underkant (${lager.huvud}).`);
    if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `gruppanelen-390-${tema}-oppen.png`) });

    // (5) Ett tryck utanför.
    steg = "5 utanför";
    await f.tryck({ x: 340, y: 420 });
    await vanta(400);
    krav(!(await oppenNu(page)), `${namn} (5): ett tryck utanför stängde inte panelen.`);
    const efterUtanfor = await page.evaluate(() => document.querySelectorAll('[role="dialog"]').length);
    krav(efterUtanfor === 0, `${namn} (5): trycket utanför öppnade något under (${efterUtanfor} dialoger).`);

    // (6) Långtryck på Meny, och ett val.
    steg = "6 långtryck";
    await f.hall(await mitten(page, 'nav[data-ops-bottenrad] button:has-text("Meny")'), 650);
    await vanta(300);
    const menyArk = await page.evaluate(() => [...document.querySelectorAll('[role="dialog"]')].some((d) => (d.textContent || "").includes("Logga ut")));
    krav(await oppenNu(page), `${namn} (6): ett långtryck på Meny (650 ms) öppnade inte panelen.`);
    krav(!menyArk, `${namn} (6): långtrycket öppnade arket Meny också.`);
    if (await oppenNu(page)) {
      await f.tryck(await mitten(page, '[data-gruppanel-glas] button:has-text("Föreningen")'));
      await vanta(400);
    }
    const knappNamn = await page.evaluate(() => document.querySelector("header [data-gruppvaxlare]")?.getAttribute("aria-label") ?? null);
    krav(!(await oppenNu(page)), `${namn} (6): panelen står kvar efter ett val.`);
    krav(knappNamn === "Byt grupp, Föreningen vald", `${namn} (6): gruppikonen säger "${knappNamn}" efter valet av Föreningen.`);

    // (7) Ett nytt tryck på ikonen stänger.
    steg = "7 ikonen igen";
    await f.tryck(ikon);
    await vanta(300);
    krav(await oppenNu(page), `${namn} (7): ett tryck på gruppikonen öppnade inte panelen.`);
    await f.tryck(ikon);
    await vanta(400);
    krav(!(await oppenNu(page)), `${namn} (7): ett nytt tryck på gruppikonen stängde inte panelen.`);
    const dialogerEfter = await page.evaluate(() => document.querySelectorAll('[role="dialog"]').length);
    krav(dialogerEfter === 0, `${namn} (7): efter det andra trycket står ${dialogerEfter} dialoger öppna.`);

    // (8) Inget svep.
    steg = "8 svepet";
    await f.svep({ x: 60, y: 700 }, 180);
    await vanta(300);
    const efterSvep = await page.evaluate(() => document.querySelectorAll('[role="dialog"]').length);
    krav(efterSvep === 0, `${namn} (8): ett svep åt höger i nedre tredjedelen öppnade ${efterSvep} dialoger.`);
  } catch (err) {
    krav(false, `${namn}: provet avbröts vid "${steg}" (${String(/** @type {Error} */ (err).message).split("\n")[0]}).`);
  }
  await context.close();
}

/** @param {Verktyg} verktyg @param {"light" | "dark"} tema */
async function dator({ oppna, krav, matt, bildmapp }, tema) {
  const namn = `68 gruppanelen 1280 ${tema}`;
  const { page, context } = await oppna("gruppkolumn", DATOR, tema, 1, "g2");
  try {
    const m = await page.evaluate(() => {
      const header = document.querySelector("header");
      const hus = header?.querySelector("[data-hemikon]");
      const r = hus?.getBoundingClientRect();
      const synlig = (/** @type {Element} */ el) => el.getBoundingClientRect().width > 0;
      const efter = header ? [...header.querySelectorAll("a[href]:not([href='/']), button")].filter((el) => synlig(el) && el !== hus && r && el.getBoundingClientRect().left > r.left) : [];
      return { husX: r && r.width > 0 ? r.left : null, bredd: window.innerWidth, efter: efter.length, glas: document.querySelector("[data-gruppanel-glas]") !== null, panel: document.querySelector('nav[aria-label="Mina grupper"]') !== null };
    });
    matt.push(`${namn}: huset x ${m.husX} av ${m.bredd}, ${m.efter} kontroller till höger om det`);
    krav(m.husX !== null && m.husX > m.bredd / 2, `${namn}: huset står inte i högerklungan (x ${m.husX} av ${m.bredd}).`);
    krav(m.efter >= 1, `${namn}: inga kontroller till höger om huset (golv: avatar och meny).`);
    krav(!m.glas && m.panel, `${namn}: grupplistan är inte den fasta panelen (glaspanel ${m.glas}, fast panel ${m.panel}).`);
    if (bildmapp) await page.screenshot({ path: path.join(bildmapp, `gruppanelen-1280-${tema}.png`) });
  } catch (err) {
    krav(false, `${namn}: provet avbröts (${String(/** @type {Error} */ (err).message).split("\n")[0]}).`);
  }
  await context.close();
}

/** (10) Ny grupp i panelen. @param {Verktyg} verktyg */
async function nyGruppIPanelen({ oppna, krav, matt }) {
  const namn = "68 gruppanelen 390 ny grupp";
  const { page, context } = await oppna("nygrupp", VY);
  let steg = "start";
  try {
    steg = "öppna panelen";
    await page.locator("header [data-gruppvaxlare]").click({ timeout: 3000 });
    await page.waitForSelector("[data-gruppanel-glas]", { timeout: 3000 });
    await page.waitForTimeout(300);
    const d = await page.evaluate(() => {
      const p = /** @type {HTMLElement} */ (document.querySelector("[data-gruppanel-glas]"));
      const knappar = [...p.querySelectorAll("button")].map((x) => (x.querySelector(".truncate")?.textContent || "").trim());
      return { knappar, rader: p.querySelectorAll("[data-gruppanel-glas-rad]").length, sist: knappar[knappar.length - 1] ?? null };
    });
    matt.push(`${namn}: raderna ${JSON.stringify(d.knappar)}`);
    krav(d.rader >= 2, `${namn}: ${d.rader} grupprader, väntat minst 2 (golv).`);
    krav(d.sist === "Ny grupp", `${namn}: sista raden är "${d.sist}", väntat "Ny grupp".`);
    steg = "Ny grupp";
    await page.locator("[data-gruppanel-glas-ny]").click({ timeout: 3000 });
    await page.waitForSelector("[data-gruppformular]", { timeout: 3000 });
    const efter = await page.evaluate(() => ({ panel: document.querySelector("[data-gruppanel-glas]") !== null, rubrik: (document.querySelector("[data-skapa-panel] h2") || {}).textContent }));
    krav(!efter.panel && efter.rubrik === "Ny grupp", `${namn}: Ny grupp öppnade ${efter.rubrik ? `"${efter.rubrik}"` : "inget formulär"} och panelen ${efter.panel ? "står kvar" : "stängdes"}, väntat formuläret "Ny grupp" och panelen stängd.`);
  } catch (err) {
    krav(false, `${namn}: provet avbröts vid "${steg}" (${String(/** @type {Error} */ (err).message).split("\n")[0]}).`);
  }
  await context.close();
  // Plusset har kvar sin rad Ny grupp: en egen sida, så att formuläret ovan inte står i vägen.
  const ny = await oppna("nygrupp", VY);
  try {
    await ny.page.getByRole("button", { name: "Skapa", exact: true }).last().click({ timeout: 3000 });
    const antal = await ny.page.getByRole("button", { name: "Ny grupp" }).count();
    krav(antal >= 1, `${namn}: plusset saknar "Ny grupp" (${antal}).`);
  } catch (err) {
    krav(false, `${namn}: plusset gick inte att öppna (${String(/** @type {Error} */ (err).message).split("\n")[0]}).`);
  }
  await ny.context.close();
}

/** @param {Verktyg} verktyg */
export async function gruppanelen(verktyg) {
  for (const tema of /** @type {const} */ (["light", "dark"])) {
    await telefon(verktyg, tema);
    await dator(verktyg, tema);
  }
  await nyGruppIPanelen(verktyg);
}
