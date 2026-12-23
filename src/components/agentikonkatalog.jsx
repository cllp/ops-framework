/**
 * De 24 ikonerna en agent kan ha (cllp/lifehub.app#1633).
 *
 * ⛔ LADDAS LAT (`agentikonerLat.js`), ALDRIG MED EN STATISK IMPORT. Första vyns JS har ett tak i appen. En statisk import härifrån lägger alla 24 i
 * startfilen. Proven och `check:agentmarke` mäter att modulen ligger i en egen bit.
 *
 * ⛔ NAMNGIVNA IMPORTER, ALDRIG HELA LUCIDE.
 *
 * ⛔ MÅNEN, SOLEN OCH PALETTEN HÄMTAS UR `IKON_FOR`. Där betyder de temat och utseendet, och `check-ikonlexikon` tillåter ingen andra direktimport. Här
 * är de bilder en ägare VÄLJER åt sin agent, som gruppikonerna, men ritningen ska fortfarande ha en enda källa.
 */
import { Anchor, Bird, Calculator, Cat, Cloud, Coffee, Compass, Feather, Fish, Flame, Gem, Glasses, Hammer, Handshake, Leaf, Music, PartyPopper, Rocket, Sprout, Telescope, Zap } from "lucide-react";
import { IKON_FOR } from "./ikonlexikon.js";

/** Nycklarna är `AGENT_IKONER`. */
/** @type {Readonly<Record<string, import("lucide-react").LucideIcon>>} */
export const AGENTIKONER = Object.freeze({
  hammer: Hammer,
  feather: Feather,
  telescope: Telescope,
  calculator: Calculator,
  "party-popper": PartyPopper,
  handshake: Handshake,
  rocket: Rocket,
  compass: Compass,
  leaf: Leaf,
  flame: Flame,
  moon: IKON_FOR.temaMorkt,
  sun: IKON_FOR.temaLjust,
  cat: Cat,
  bird: Bird,
  fish: Fish,
  gem: Gem,
  anchor: Anchor,
  palette: IKON_FOR.utseende,
  music: Music,
  coffee: Coffee,
  zap: Zap,
  cloud: Cloud,
  sprout: Sprout,
  glasses: Glasses,
});
