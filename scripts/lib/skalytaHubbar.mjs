/**
 * Avsnitt 69 i check-skalyta: hubbarnas plats (0.289.0, cllp/lifehub.native#30).
 *
 * CP 2026-12-04: "Byta grupp gör man ofta. Byta hubb sällan, om alls. ... byta hubb under sin profil?" Mätt före ändringen,
 * med EN hubb: arket Byt grupp bar rubriken HUBBAR, ett chip "MY HUB", "Alla hubbar" och "GRUPPER I MY HUB" ovanför en enda
 * grupp, och vid 1280 px stod en naken chevron vid märket. jsdom ritar inte arket som det ser ut, så här mäts det i en riktig
 * webbläsare, i profilen som lifehub.app ritar den (kontoläget) inne i skalet, och med `hubbar` given bara till skalet:
 *
 *   - 390 px, två hubbar: arket Byt grupp har grupprader men ingen hubb, ingen "Alla hubbar" och ingen rubrik "Grupper i".
 *     Profilen har avsnittet "Dina hubbar", synligt, med en markerad hubb (`aria-current`) som inte är en länk, länken till
 *     den andra hubben och "Alla hubbar" sist, och sidan rullar inte i sidled.
 *   - 1280 px, två hubbar: ingen knapp "Byt hubb" vid märket, och avsnittet står i profilen.
 *   - 390 px, en hubb: inget avsnitt "Dina hubbar" och ingen "Alla hubbar" någonstans på sidan.
 *
 * ⛔ GOLV: arket har minst en grupprad, och profilens rubrik "Profil" finns. En scen som inte ritade något är röd, inte grön.
 *
 * Kör ensamt: `node scripts/check-skalyta.mjs --bara-hubbar`. Hela körningen kör det också.
 */

/** @typedef {import("./skalyta0106.mjs").Verktyg} Verktyg */

/** @param {import("playwright").Page} page */
function profilen(page) {
  return page.evaluate(() => {
    const avsnitt = document.querySelector('section[aria-label="Dina hubbar"]');
    const r = avsnitt?.getBoundingClientRect();
    const lankar = avsnitt ? [...avsnitt.querySelectorAll("a")].map((a) => ({ text: (a.textContent || "").trim(), href: a.getAttribute("href") })) : [];
    // 0.330.0 (cllp/lifehub.app#1101): varje hubb är en knapp som öppnar en kikning, ingen länk.
    const knappar = avsnitt ? [...avsnitt.querySelectorAll("button[data-hubb]")].map((b) => ({ id: b.getAttribute("data-hubb"), text: (b.textContent || "").trim() })) : [];
    const aktiva = avsnitt ? [...avsnitt.querySelectorAll('[aria-current="true"]')].map((e) => ({ text: (e.textContent || "").trim(), tagg: e.tagName })) : [];
    return {
      rubrik: [...document.querySelectorAll("h1")].some((h) => (h.textContent || "").trim() === "Profil"),
      avsnitt: !!avsnitt,
      synligt: !!r && r.width > 0 && r.height > 0,
      lankar,
      knappar,
      aktiva,
      // innerText och inte textContent: sidans inbäddade skript bär ordet som text.
      allaPaSidan: document.body.innerText.includes("Alla hubbar"),
      over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });
}

/** @param {Verktyg} v */
export async function hubbarnasPlats(v) {
  // 390 px, två hubbar: arket och profilen.
  {
    const namn = "hubbar 390 px, två hubbar";
    /** @type {import("playwright").BrowserContext | null} */
    let context = null;
    try {
      const o = await v.oppna("hubbprofil", { width: 390, height: 844 });
      context = o.context;
      const p = await profilen(o.page);
      v.krav(p.rubrik, `${namn}: profilens rubrik "Profil" saknas. Golv.`);
      v.krav(p.avsnitt && p.synligt, `${namn}: avsnittet "Dina hubbar" saknas eller syns inte i profilen (${JSON.stringify(p)}).`);
      v.krav(p.aktiva.length === 1 && p.aktiva[0].text.includes("MY HUB") && p.aktiva[0].tagg !== "A", `${namn}: den aktiva hubben ska vara en markerad rad som inte är en länk (${JSON.stringify(p.aktiva)}).`);
      v.krav(
        p.lankar.length === 1 && p.lankar[0].text.includes("Alla hubbar") && p.lankar[0].href === "https://id.example/app" && p.knappar.length === 2,
        `${namn}: väntat två hubbknappar (ingen länk till MUSIC HUB) och "Alla hubbar" som enda länk (${JSON.stringify({ lankar: p.lankar, knappar: p.knappar })}).`,
      );
      // Ett tryck på MUSIC HUB öppnar kikningen, och länken till hubben står där.
      await o.page.locator('button[data-hubb="music"]').click();
      const kik = o.page.getByRole("dialog", { name: "MUSIC HUB" });
      await kik.waitFor();
      const kikLank = await kik.locator("a").evaluateAll((as) => as.map((a) => ({ text: (a.textContent || "").trim(), href: a.getAttribute("href") })));
      v.krav(
        kikLank.length === 1 && kikLank[0].href === "https://id.example/?open=music",
        `${namn}: kikningen ska bära en länk Öppna MUSIC HUB till hubben (${JSON.stringify(kikLank)}).`,
      );
      if (v.bildmapp) await o.page.screenshot({ path: `${v.bildmapp}/hubbar-kikning-390.png` });
      await o.page.keyboard.press("Escape");
      await kik.waitFor({ state: "detached" });
      v.krav(p.over <= 0, `${namn}: sidan rullar ${p.over} px i sidled.`);
      v.matt.push(`${namn}, profilen: ${JSON.stringify({ aktiva: p.aktiva, lankar: p.lankar, over: p.over })}`);
      if (v.bildmapp) await o.page.screenshot({ path: `${v.bildmapp}/hubbar-profil-2-390.png`, fullPage: true });

      await o.page.getByRole("button", { name: /^Byt grupp, / }).first().click();
      const ark = o.page.getByRole("dialog").first();
      await ark.waitFor();
      const a = await ark.evaluate((el) => ({
        grupprader: el.querySelectorAll('[role="list"] button, ul button').length,
        hubbar: el.querySelectorAll("[data-hubbar]").length,
        hubblankar: [...el.querySelectorAll("a")].filter((x) => /HUB|Alla hubbar/.test(x.textContent || "")).length,
        gruppRubrik: /Grupper i/i.test(el.textContent || ""),
        text: (el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 160),
      }));
      v.krav(a.grupprader >= 1, `${namn}: arket Byt grupp har ${a.grupprader} grupprader, väntat minst 1. Golv.`);
      v.krav(a.hubbar === 0 && a.hubblankar === 0 && !a.gruppRubrik, `${namn}: arket Byt grupp bär hubbar (${JSON.stringify(a)}). Hubbarna står i profilen sedan 0.289.0.`);
      v.matt.push(`${namn}, arket: ${JSON.stringify(a)}`);
      if (v.bildmapp) await o.page.screenshot({ path: `${v.bildmapp}/hubbar-byt-grupp-2-390.png` });
    } catch (e) {
      v.krav(false, `${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
    }
    await context?.close();
  }

  // 1280 px, två hubbar: ingen meny vid märket, avsnittet i profilen.
  {
    const namn = "hubbar 1280 px, två hubbar";
    /** @type {import("playwright").BrowserContext | null} */
    let context = null;
    try {
      const o = await v.oppna("hubbprofil", { width: 1280, height: 900 });
      context = o.context;
      const p = await profilen(o.page);
      const chevron = await o.page.getByRole("button", { name: /Byt hubb/ }).count();
      v.krav(p.rubrik, `${namn}: profilens rubrik "Profil" saknas. Golv.`);
      v.krav(chevron === 0, `${namn}: ${chevron} knappar "Byt hubb" vid märket, väntat 0.`);
      v.krav(p.avsnitt && p.synligt && p.knappar.length === 2, `${namn}: avsnittet "Dina hubbar" saknas i profilen (${JSON.stringify(p)}).`);
      v.matt.push(`${namn}: chevron ${chevron}, profilen ${JSON.stringify({ aktiva: p.aktiva, lankar: p.lankar })}`);
      if (v.bildmapp) await o.page.screenshot({ path: `${v.bildmapp}/hubbar-profil-2-1280.png`, fullPage: true });
    } catch (e) {
      v.krav(false, `${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
    }
    await context?.close();
  }

  // 390 px, en hubb: ingenting om hubbar någonstans.
  {
    const namn = "hubbar 390 px, en hubb";
    /** @type {import("playwright").BrowserContext | null} */
    let context = null;
    try {
      const o = await v.oppna("hubbprofil-en", { width: 390, height: 844 });
      context = o.context;
      const p = await profilen(o.page);
      v.krav(p.rubrik, `${namn}: profilens rubrik "Profil" saknas. Golv.`);
      v.krav(!p.avsnitt && !p.allaPaSidan, `${namn}: profilen visar hubbar med en enda hubb (${JSON.stringify(p)}).`);
      await o.page.getByRole("button", { name: /^Byt grupp, / }).first().click();
      const ark = o.page.getByRole("dialog").first();
      await ark.waitFor();
      const a = await ark.evaluate((el) => ({ hubbar: el.querySelectorAll("[data-hubbar]").length, alla: (el.textContent || "").includes("Alla hubbar"), gruppRubrik: /Grupper i/i.test(el.textContent || "") }));
      v.krav(a.hubbar === 0 && !a.alla && !a.gruppRubrik, `${namn}: arket Byt grupp bär hubbar med en enda hubb (${JSON.stringify(a)}).`);
      v.matt.push(`${namn}: profilen ${JSON.stringify({ avsnitt: p.avsnitt, alla: p.allaPaSidan })}, arket ${JSON.stringify(a)}`);
      if (v.bildmapp) await o.page.screenshot({ path: `${v.bildmapp}/hubbar-byt-grupp-1-390.png` });
    } catch (e) {
      v.krav(false, `${namn}: provet avbröts (${String(/** @type {Error} */ (e).message).split("\n")[0]}).`);
    }
    await context?.close();
  }
}
