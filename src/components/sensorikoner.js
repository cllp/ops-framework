import { BatteryMedium, DoorOpen, Droplets, Gauge, PersonStanding, PlugZap, Thermometer } from "lucide-react";
/**
 * Sensorernas mätvärden (0.279.0, cllp/lifehub.app#1036): vad ett mätvärde mäter, inte vilken sorts givare som skickar det (en Shelly kan mäta både ström och temperatur).
 * StreamHub ritar varje mätvärde med bilden här, så att samma värde ser likadant ut på sidan och i Bokningen.
 *
 * ⛔ EN EGEN KARTA OCH INTE NYCKLAR I `IKON_FOR` (0.280.0). I 0.279.0 stod de i `IKON_FOR`, och då hamnade alla sju i appens startbunt: `IKON_FOR` används av
 * appens skal före första vyn, och en karta tas med i sin helhet. Mätt i lifehub.app samma dag: 756 byte över `check:jsstorlek`, och bara StreamHubs sida, som laddas
 * senare, ritar dem. En egen export i en EGEN FIL som bara den sidan importerar hamnar i sidans bit. ⛔ En egen export i samma fil räckte inte (mätt: alla sju låg kvar i startbunten), eftersom en modul hamnar i en bit i sin helhet. Vakten (`check-ikonlexikon`) räknar båda kartorna: en bild betyder en sak, över båda.
 * ⛔ STRÖM OCH EFFEKT DELAR `effekt` (`PlugZap`): båda är elen. Inte `Zap`, som redan är Aktivitet (`AktivitetIkon`).
 * ⛔ `matvarde` (`Gauge`) är ett mätvärde utan namn, inte frågetecknet: värdet är inte okänt, bara inte namngivet.
 *
 * @type {Readonly<{ temperatur: import("lucide-react").LucideIcon, fukt: import("lucide-react").LucideIcon, effekt: import("lucide-react").LucideIcon, dorr: import("lucide-react").LucideIcon, rorelse: import("lucide-react").LucideIcon, batteri: import("lucide-react").LucideIcon, matvarde: import("lucide-react").LucideIcon }>}
 */
export const SENSORIKON_FOR = Object.freeze({
  temperatur: Thermometer,
  fukt: Droplets,
  effekt: PlugZap,
  dorr: DoorOpen,
  rorelse: PersonStanding,
  batteri: BatteryMedium,
  matvarde: Gauge,
});
