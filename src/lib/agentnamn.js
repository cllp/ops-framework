/**
 * Namnen på agentens ikoner och färger, på svenska och engelska: det väljaren läser upp (cllp/lifehub.app#1633).
 *
 * ⛔ EN LISTA. Väljaren och nodsidan (`ops-framework/node`) läser samma fil, så att ett namn i ett brev, i en annan app eller i väljaren är samma ord.
 * Ren data utan React och lucide.
 */

/** @type {Readonly<Record<string, { sv: string, en: string }>>} */
export const AGENT_IKONNAMN = Object.freeze({
  hammer: { sv: "Hammare", en: "Hammer" },
  feather: { sv: "Fjäder", en: "Feather" },
  telescope: { sv: "Teleskop", en: "Telescope" },
  calculator: { sv: "Miniräknare", en: "Calculator" },
  "party-popper": { sv: "Konfetti", en: "Party popper" },
  handshake: { sv: "Handslag", en: "Handshake" },
  rocket: { sv: "Raket", en: "Rocket" },
  compass: { sv: "Kompass", en: "Compass" },
  leaf: { sv: "Löv", en: "Leaf" },
  flame: { sv: "Låga", en: "Flame" },
  moon: { sv: "Måne", en: "Moon" },
  sun: { sv: "Sol", en: "Sunshine" },
  cat: { sv: "Katt", en: "Cat" },
  bird: { sv: "Fågel", en: "Bird" },
  fish: { sv: "Fisk", en: "Fish" },
  gem: { sv: "Ädelsten", en: "Gem" },
  anchor: { sv: "Ankare", en: "Anchor" },
  palette: { sv: "Palett", en: "Palette" },
  music: { sv: "Not", en: "Music" },
  coffee: { sv: "Kaffekopp", en: "Coffee" },
  zap: { sv: "Blixt", en: "Lightning" },
  cloud: { sv: "Moln", en: "Cloud" },
  sprout: { sv: "Grodd", en: "Sprout" },
  glasses: { sv: "Glasögon", en: "Glasses" },
});

/** @type {Readonly<Record<string, { sv: string, en: string }>>} */
export const AGENT_FARGNAMN = Object.freeze({
  gron: { sv: "Grön", en: "Green" },
  bla: { sv: "Blå", en: "Blue" },
  rosa: { sv: "Rosa", en: "Pink" },
  orange: { sv: "Orange", en: "Orange" },
  sand: { sv: "Sand", en: "Sand" },
  turkos: { sv: "Turkos", en: "Teal" },
  lila: { sv: "Lila", en: "Purple" },
  gra: { sv: "Grå", en: "Grey" },
});
