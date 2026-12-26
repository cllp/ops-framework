/**
 * Ikonerna primitiverna själva behöver, hämtade ur Lucide.
 *
 * ── ⛔ DEN HÄR FILEN INNEHÖLL TIDIGARE HANDRITADE SVG:er ───────────────────
 *
 * Motiveringen var att "ett ramverk som drar in ett helt ikonbibliotek för tre
 * pilar tvingar på alla konsumenter en dependency de inte bad om". **Premissen
 * var fel.** `lucide-react` är träd-skakbart: importerar man tolv ikoner
 * levereras tolv ikoner, inte biblioteket. Kostnaden är ett beroende, inte vikt,
 * och den skillnaden bär hela argumentet.
 *
 * Med premissen borta faller slutsatsen. Handritade SVG:er i Lucides form är en
 * halvmesyr: formspråket utan uppsättningen. Ramverket hade en egen chevron som
 * Lucide redan har, och varje app som ville ha en ikon utöver de fyra fick
 * installera Lucide ändå. Då finns två källor för samma streck, vilket är precis
 * den drift ramverket existerar för att stoppa. Det rapporterades som "finns
 * inga ikoner?".
 *
 * Nu är `lucide-react` en **peer dependency**, som React. Appen installerar den
 * en gång, och både ramverket och appen ritar ur samma uppsättning och samma
 * version.
 *
 * ⛔ Omslaget är kvar med flit, med svenska namn. Det gör att primitiverna
 * importerar från EN plats, så ett byte av ikonuppsättning blir en ändring i den
 * här filen i stället för i tjugo komponenter. Omslaget sätter också
 * `aria-hidden` en gång för alla: ikonen är dekor, betydelsen sitter i texten
 * bredvid eller i komponentens `aria-label`.
 *
 * ⛔ #167: `strokeWidth={1.5}`, INTE LUCIDES EGET FÖRVAL (2). SessionStudio
 * ritar sina egna lucide-ikoner tunnare (`apps/web/src/index.css:437-445`),
 * och ramverket ska se ut som SessionStudio, inte som Lucides standardstil.
 * Talet är också en fixturvärde: `tokens/sessionstudio-profil.json` "ikoner",
 * och `--icon-stroke-width` (tokens.css) sätter samma tal på `.lucide` i
 * `@layer base` för en apps EGNA, direkta lucide-importer. De två måste hållas
 * i takt för hand: talet kan inte läsas ur en CSS-variabel inuti en JSX-prop.
 */

import { KALLMARKEN } from "../lib/kallmarken.js";
import { Archive, ArchiveRestore, AudioLines, Volume2, VolumeX, Copy, BellOff, Camera, Flame, Folder, Image as BildLucide, Laugh, Link, Mail, PartyPopper, Pause, Play, Reply, SkipBack, SkipForward, Square, StickyNote, ThumbsUp, ArrowRight, BookOpen, Briefcase, Building2, Calendar, CalendarDays, CalendarRange, Check, ChevronLeft, ChevronRight, ChevronsLeft, Clock, Crown, ExternalLink, FileText, Globe, Hash, Heart, Home, Info, Layers, Lock, LogOut, MessagesSquare, Mic, SendHorizontal, MapPin, Minimize2, PanelRightOpen, Paperclip, Pencil, Smile, UserX, UsersRound, Zap } from "lucide-react";
import { IKON_FOR } from "./ikonlexikon.js";

/** Reaktionen "tumme" (0.75.0). @param {{ size?: number }} props */
export function TummeUppIkon({ size = 20 }) {
  return <ThumbsUp size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/** Reaktionen "skratt" (0.75.0). @param {{ size?: number }} props */
export function SkrattIkon({ size = 20 }) {
  return <Laugh size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/** Reaktionen "eld" (0.75.0). @param {{ size?: number }} props */
export function EldIkon({ size = 20 }) {
  return <Flame size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/** Reaktionen "klapp" (0.75.0). ⛔ Lucide har ingen applåd, så `PartyPopper` står för den (CP 2026-10-07). @param {{ size?: number }} props */
export function ApplodIkon({ size = 20 }) {
  return <PartyPopper size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/** @param {{ size?: number }} props */
export function GemIkon({ size = 16 }) {
  return <Paperclip size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/**
 * En bilaga som inte är en bild.
 *
 * ⛔ `FileText` och inte ett formatspecifikt märke. Ramverket vet inte om filen
 * är en PDF, ett kalkylark eller ett kontoutdrag, och en ikon som påstår
 * "kalkylark" om en PDF är en gissning användaren tror på.
 *
 * @param {{ size?: number }} props
 */
export function FilIkon({ size = 20 }) {
  return <FileText size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/** @param {{ size?: number }} props */
export function ChevronNedIkon({ size = 16 }) {
  const Ikon = IKON_FOR.fallUt;
  return <Ikon size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/** TALK: mikrofonen i fältet, som skickar det som spelats in (0.57.0). @param {{ size?: number }} props */
export function MikrofonIkon({ size = 20 }) {
  return <Mic size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/** TALK: inställningarna i fältet, vart det inspelade ska och vilken modell (0.57.0). @param {{ size?: number }} props */
export function KugghjulIkon({ size = 20 }) {
  const Ikon = IKON_FOR.installningar;
  return <Ikon size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/** @param {{ size?: number }} props */
export function KryssIkon({ size = 16 }) {
  const Ikon = IKON_FOR.stang;
  return <Ikon size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/** @param {{ size?: number }} props */
export function MenuIcon({ size = 24 }) {
  const Ikon = IKON_FOR.meny;
  return <Ikon size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/**
 * ⛔ Standardikonen för huvudåtgärden i bottenraden. Appen får skicka en egen,
 * men får ALDRIG behöva det: en app utan ikonval ska ändå få en knapp som ser ut
 * som en knapp, inte en tom cirkel.
 *
 * @param {{ size?: number }} props
 */
export function PlusIkon({ size = 24 }) {
  const Ikon = IKON_FOR.skapa;
  return <Ikon size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/** @param {{ size?: number }} props */
export function BockIkon({ size = 16 }) {
  return <Check size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/** @param {{ size?: number }} props */
export function SolIkon({ size = 18 }) {
  const Ikon = IKON_FOR.temaLjust;
  return <Ikon size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/** @param {{ size?: number }} props */
export function ManeIkon({ size = 18 }) {
  const Ikon = IKON_FOR.temaMorkt;
  return <Ikon size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/**
 * Följ systemet: en skärm, alltså "vad enheten säger" (`IKON_FOR.temaSystem`). ⛔ Bilden betyder läget, inte "tema". I
 * `OpsThemeToggle` visar knappen NUVARANDE läge, så i systemläget står en skärm i topplisten och läses som "dator"
 * (designgenomgången 2026-11-04, cllp/lifehub.app#634). Det är en fråga om var växlaren sitter, och den väntar på CP.
 * @param {{ size?: number }} props
 */
export function SkarmIkon({ size = 18 }) {
  const Ikon = IKON_FOR.temaSystem;
  return <Ikon size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/**
 * ⛔ Samma två ikoner som SessionStudio använder för helskärm, avläst ur dess
 * `AppHeader`. Paritet betyder att samma sak ser likadan ut, och en egen
 * expandera-pil hade varit ett tredje formspråk för en knapp som redan har ett.
 */
export function HelskarmIkon({ size = 20 }) {
  const Ikon = IKON_FOR.helskarm;
  return <Ikon size={size} aria-hidden="true" strokeWidth={1.5} />;
}

export function HelskarmAvIkon({ size = 20 }) {
  return <Minimize2 size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/**
 * Filter, och BARA filter (`IKON_FOR.filter`). ⛔ Designgenomgången 2026-11-04 (cllp/lifehub.app#634) fann skjutreglaget
 * som filter, som Inställningar och som platsväljaren i Biblioteket på samma skärmar. En väljare har `GruppvalIkon`, en
 * inställning har `KugghjulIkon`.
 * @param {{ size?: number }} props
 */
export function ReglageIkon({ size = 20 }) {
  const Ikon = IKON_FOR.filter;
  return <Ikon size={size} aria-hidden="true" strokeWidth={1.5} />;
}


/**
 * Sorteringens bild.
 *
 * ⛔ DEN FINNS FÖR ATT SORTERINGEN ÄR RAMVERKETS EGEN SAK. Grupperna i
 * `OpsFilterPanel` är appens: vilken bild som betyder "roll" beror på vad
 * rollerna ÄR, och det vet bara appen. Sorteringen är tvärtom samma sak i varje
 * app som finns, nämligen i vilken ordning raderna ligger, så att låta varje app
 * välja bild åt den är att be dem svara på en fråga som redan är besvarad.
 *
 * ⛔ SKÄLET ÄR OCKSÅ ETT FEL SOM FANNS. Föll `sorting.icon` bort ritades
 * reglageikonen, alltså SAMMA bild som en grupp utan egen ikon får. Två olika
 * kontroller med samma bild bredvid varandra är inte en skönhetsfläck, det är
 * två knappar man inte kan skilja på. Båda vyerna i bolag-ops skickade in
 * `ArrowDownUp` för att komma runt det, alltså samma rad kod två gånger för att
 * täcka över samma hål.
 *
 * @param {{ size?: number }} props
 */
export function SortIcon({ size = 20 }) {
  const Ikon = IKON_FOR.sortering;
  return <Ikon size={size} aria-hidden="true" strokeWidth={1.5} />;
}


/**
 * Byt vad vyn visar: vilken grupp eller vilket bibliotek (`IKON_FOR.gruppval`).
 *
 * ⛔ FINNS FÖR ATT PLATSVÄLJAREN I BIBLIOTEKET RITADE SKJUTREGLAGET (designgenomgången 2026-11-04, cllp/lifehub.app#634).
 * Den hade det från SessionStudios "My Library", men där bredvid stod filtren med samma bild, och en väljare är inte ett
 * filter: väljaren byter vad man tittar på, filtret smalnar av det man redan tittar på. Förebilden är ett golv (regel 13).
 * @param {{ size?: number }} props
 */
export function GruppvalIkon({ size = 16 }) {
  const Ikon = IKON_FOR.gruppval;
  return <Ikon size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/**
 * Chevron åt höger. Raden som öppnar en undervy i en panel.
 *
 * ⛔ SAMMA FAMILJ SOM `ChevronNedIkon`, alltså lucide och inte en handskriven
 * svg. Två chevroner i samma panel, en nedåt på en flik och en höger på en rad,
 * får inte se ut som två olika familjer.
 *
 * @param {{ size?: number }} props
 */
export function ChevronHogerIkon({ size = 16 }) {
  return <ChevronRight size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/** Tillbaka till föregående vy i en panel. @param {{ size?: number }} props */
export function ChevronVansterIkon({ size = 16 }) {
  return <ChevronLeft size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/** « i toppraden: fäller ut appikonerna som inte ryms (0.247.0, cllp/lifehub.app#909, CP: "en << som visar fler i sidled"). @param {{ size?: number }} props */
export function DubbelChevronVansterIkon({ size = 20 }) {
  return <ChevronsLeft size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/**
 * Raden lämnar appen. #157: "extern-länk-ikon på rader som lämnar appen."
 * Mätt i SessionStudios `AppHeader.jsx`: samma `ExternalLink`, på Support-raden.
 * @param {{ size?: number }} props
 */
export function ExternLankIkon({ size = 16 }) {
  return <ExternalLink size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/** Utloggningsraden i användarmenyn (#157). @param {{ size?: number }} props */
export function LoggaUtIkon({ size = 16 }) {
  return <LogOut size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/**
 * Sex standardikoner för en profilbild UTAN Storage (#164, korrigering C).
 * Se `PROFILIKONER` i `src/lib/grupp.js` för id:na och skälet.
 * @param {{ size?: number }} props
 */
export function PersonIkon({ size = 20 }) {
  const Ikon = IKON_FOR.person;
  return <Ikon size={size} aria-hidden="true" strokeWidth={1.5} />;
}
/** @param {{ size?: number }} props */
export function StjarnaIkon({ size = 20 }) {
  const Ikon = IKON_FOR.stjarna;
  return <Ikon size={size} aria-hidden="true" strokeWidth={1.5} />;
}
/** @param {{ size?: number }} props */
export function HjartaIkon({ size = 20 }) {
  return <Heart size={size} aria-hidden="true" strokeWidth={1.5} />;
}
/** @param {{ size?: number }} props */
export function BlixtIkon({ size = 20 }) {
  return <Zap size={size} aria-hidden="true" strokeWidth={1.5} />;
}
/** @param {{ size?: number }} props */
export function LeendeIkon({ size = 20 }) {
  return <Smile size={size} aria-hidden="true" strokeWidth={1.5} />;
}
/** @param {{ size?: number }} props */
export function KronaIkon({ size = 20 }) {
  return <Crown size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/**
 * Tio standardikoner för en GRUPPS märke (0.32.0, #180). Se `GRUPPIKONER` i `src/lib/grupp.js` för id:na och
 * skälet. Stjärna, hjärta, blixt och krona är samma ikoner som profilens (ovan), de behöver inga nya.
 * @param {{ size?: number }} props
 */
export function InfoIkon({ size = 14 }) {
  return <Info size={size} aria-hidden="true" strokeWidth={1.5} />;
}
/** Mejl i chattens verktygsrad (0.80.0, #301). @param {{ size?: number }} props */
export function MejlIkon({ size = 16 }) {
  return <Mail size={size} aria-hidden="true" strokeWidth={1.5} />;
}
/** Tysta notiser i chattens verktygsrad (0.80.0, #301). @param {{ size?: number }} props */
export function TystIkon({ size = 16 }) {
  return <BellOff size={size} aria-hidden="true" strokeWidth={1.5} />;
}
/**
 * Knappen för Chattinfo i chattens huvud (granskningen av PR 307). Samma ikon som förebilden (`PanelRightOpen`): den säger
 * att en panel fälls ut vid sidan, vilket ett i-tecken inte gör.
 * @param {{ size?: number }} props
 */
export function PanelIkon({ size = 16 }) {
  return <PanelRightOpen size={size} aria-hidden="true" strokeWidth={1.5} />;
}
/** En länk i Chattinfo (0.80.0, #301). @param {{ size?: number }} props */
export function LankIkon({ size = 16 }) {
  return <Link size={size} aria-hidden="true" strokeWidth={1.5} />;
}
/** @param {{ size?: number }} props */
export function PlatsIkon({ size = 14 }) {
  return <MapPin size={size} aria-hidden="true" strokeWidth={1.5} />;
}
/** @param {{ size?: number }} props */
export function GruppIkon({ size = 20 }) {
  const Ikon = IKON_FOR.grupp;
  return <Ikon size={size} aria-hidden="true" strokeWidth={1.5} />;
}
/** @param {{ size?: number }} props */
export function PortfoljIkon({ size = 20 }) {
  return <Briefcase size={size} aria-hidden="true" strokeWidth={1.5} />;
}
/** @param {{ size?: number }} props */
export function ByggnadIkon({ size = 20 }) {
  return <Building2 size={size} aria-hidden="true" strokeWidth={1.5} />;
}
/** @param {{ size?: number }} props */
export function HusIkon({ size = 20 }) {
  return <Home size={size} aria-hidden="true" strokeWidth={1.5} />;
}
/** @param {{ size?: number }} props */
export function BokIkon({ size = 20 }) {
  return <BookOpen size={size} aria-hidden="true" strokeWidth={1.5} />;
}
/** @param {{ size?: number }} props */
export function JordglobIkon({ size = 20 }) {
  return <Globe size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/**
 * Tre punkter, en meny med sällanåtgärder. #158: "Rensa flyttar till
 * trepunktsmenyn." Mätt i SessionStudios `ActivityFeedPanel.jsx`.
 * @param {{ size?: number }} props
 */
export function MerIkon({ size = 18 }) {
  const Ikon = IKON_FOR.mer;
  return <Ikon size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/**
 * Ändra-raden i en kataloginställning (#164). Mätt i SessionStudios mönster
 * för redigeringsknappar: en penna, ikon plus ord, aldrig ikonen ensam.
 * @param {{ size?: number }} props
 */
export function AndraIkon({ size = 16 }) {
  return <Pencil size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/**
 * Arkivera-raden i en kataloginställning (#164).
 * @param {{ size?: number }} props
 */
export function ArkiveraIkon({ size = 16 }) {
  return <Archive size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/**
 * Ta fram-raden: motsatsen till Arkivera, samma rad men en arkiverad kategori
 * (#164). En egen ikon i stället för att återanvända `ArkiveraIkon` med
 * flit: en pil som pekar tillbaka ut är en annan handling än en som lägger
 * undan, och samma bild på båda hade gjort knappen tvetydig.
 * @param {{ size?: number }} props
 */
export function TaFramIkon({ size = 16 }) {
  return <ArchiveRestore size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/**
 * Notiser-raden i hamburgarmenyn (#164). Sektion 1: Notiser och Aktivitet.
 * @param {{ size?: number }} props
 */
export function NotisIkon({ size = 16 }) {
  const Ikon = IKON_FOR.notiser;
  return <Ikon size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/**
 * Aktivitet-raden i hamburgarmenyn (#164). Skild från `KlockIkon` i
 * `OpsActivity.jsx` (den ensamma undantagsritningen check-handritade-ikoner
 * dokumenterar): den här är en riktig lucide-ikon i den delade uppsättningen,
 * eftersom menyraden inte är samma yta som panelens egen knapp.
 * @param {{ size?: number }} props
 */
export function AktivitetIkon({ size = 16 }) {
  return <Zap size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/**
 * "Ny händelse" i plusset (#168). Mätt ur SessionStudios create-meny
 * (`apps/web/src/components/AppHeader.jsx`, "Ny session"-raden): 18 px
 * (`w-4.5 h-4.5`), samma ikon Lucide-familjen redan kallar `CalendarPlus`.
 * @param {{ size?: number }} props
 */
export function HandelsePlusIkon({ size = 18 }) {
  const Ikon = IKON_FOR.nyHandelse;
  return <Ikon size={size} aria-hidden="true" />;
}

/**
 * "Nytt ärende" i plusset (#168), i TALK:s val och i förslagen (`IKON_FOR.arende`).
 *
 * ⛔ HÄR STOD `Inbox`, MED SKÄLET "RAMVERKET HAR INGEN EGEN INKORG-IKON". Skälet var sant i ramverket och falskt på
 * skärmen: appen ritar Inkorgen med samma `Inbox`, och designgenomgången 2026-11-04 (cllp/lifehub.app#634) såg samma låda
 * betyda både Inkorgen och Ärenden. Ett ärende är en uppgift, så det är `ListChecks`; lådan är Inkorgens (`IKON_FOR.inkorg`).
 * @param {{ size?: number }} props
 */
export function ArendePlusIkon({ size = 18 }) {
  const Ikon = IKON_FOR.arende;
  return <Ikon size={size} aria-hidden="true" />;
}

/**
 * Fasta poster (0.30.0, #173): Idag, Kalender och Hub äger ramverket, och deras
 * ikoner med dem. Idag är SessionStudios `today` (`MobileTabBar.jsx:23`,
 * `Calendar`), Kalender är `CalendarDays` (`:24`), och Hub är `LayoutGrid`, samma
 * ikon bolag-ops hade för sin Översikt (`web/src/app/App.jsx:121`) innan den
 * blev Hub. Storleken sätts av raden som ritar dem (20 px i bottenraden, 16 px i
 * menyn), inte här.
 * @param {{ size?: number }} props
 */
export function IdagIkon({ size = 20 }) {
  return <Calendar size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/** @param {{ size?: number }} props */
export function KalenderIkon({ size = 20 }) {
  return <CalendarDays size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/** Visa året (cllp/lifehub.app#874): årsvyn i helskärm. `CalendarRange`, skild från Kalendrar (`CalendarDays`) i samma verktygsrad. @param {{ size?: number }} props */
export function ArsvyIkon({ size = 20 }) {
  return <CalendarRange size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/** @param {{ size?: number }} props */
export function HubIkon({ size = 20 }) {
  const Ikon = IKON_FOR.appar;
  return <Ikon size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/**
 * Meddelanden (0.34.0, #182). SS använder `MessageSquare` i inkorgen (`ChatInboxPanel.jsx:962`), i samtalets huvud
 * (`ChatPanelHeader.jsx:34`) och på "Nytt meddelande" (`DMPanel.jsx:214`). Samma ikon här, i plusset och på ingången.
 * @param {{ size?: number }} props
 */
export function MeddelandeIkon({ size = 18 }) {
  const Ikon = IKON_FOR.meddelande;
  return <Ikon size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/** En tråd i gruppchatten: "Svara i tråd" och märket med antal svar (0.68.0, lifehub.app#60). @param {{ size?: number }} props */
export function TradIkon({ size = 14 }) {
  return <MessagesSquare size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/** Skicka i samtalets skrivfält. @param {{ size?: number }} props */
export function SkickaIkon({ size = 18 }) {
  return <SendHorizontal size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/** Hänglåset på raden "Bara ni två ser det här" (0.34.0). @param {{ size?: number }} props */
export function LasIkon({ size = 14 }) {
  return <Lock size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/** Sökfältet i inkorgen (SS `Search w-3 h-3`, `ChatInboxPanel.jsx:1067`). @param {{ size?: number }} props */
export function SokIkon({ size = 14 }) {
  const Ikon = IKON_FOR.sok;
  return <Ikon size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/**
 * Anteckning (0.114.0, cllp/ops-framework#402): valet efter talet som sparar det sagda som en anteckning. `StickyNote` är ett
 * lapp-blad och skiljer sig från `ListChecks` (Ärende) och `MessageSquare` (Meddelande) bredvid, i samma tunna streck.
 * @param {{ size?: number }} props
 */
export function AnteckningIkon({ size = 18 }) {
  return <StickyNote size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/** Agenten som mottagare och deltagare (0.34.0, plats för #185). @param {{ size?: number }} props */
export function AgentIkon({ size = 18 }) {
  const Ikon = IKON_FOR.agent;
  return <Ikon size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/**
 * Antennen på en agents märke (cllp/lifehub.app#1633). Ritas i rutans egna koordinater och sticker ut ovanför den (29 procent av sidan), utan att ta
 * plats i layouten. Färgen är föräldrens textfärg. ⛔ Lucide har ingen lös antenn, därför ritad här. Golven i px håller den synlig vid 20 px.
 * @param {{ sida: number }} props
 */
export function AgentAntenn({ sida }) {
  return (
    <svg aria-hidden="true" data-agentantenn="" width={sida} height={sida} viewBox={`0 0 ${sida} ${sida}`} className="pointer-events-none absolute inset-0 overflow-visible">
      <line x1={sida * 0.77} y1={sida * 0.08} x2={sida * 0.85} y2={-sida * 0.19} stroke="currentColor" strokeWidth={Math.max(1.5, sida * 0.06)} strokeLinecap="round" />
      <circle cx={sida * 0.85} cy={-sida * 0.2} r={Math.max(2, sida * 0.09)} fill="currentColor" />
    </svg>
  );
}

/**
 * Veckonummer (0.36.0, #179 F1). SS `CalendarViewToolbar.jsx` ritar knappen med `Hash`.
 * @param {{ size?: number }} props
 */
export function VeckonummerIkon({ size = 14 }) {
  return <Hash size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/**
 * Någon är borta eller upptagen (0.61.0, #259): brickan i kalenderns dagsruta. SS-appen ritar `UserX` (`DayCell.js:179`).
 * @param {{ size?: number }} props
 */
export function BortaIkon({ size = 10 }) {
  return <UserX size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/**
 * Kalenderlager (0.61.0, #259): brickan i dagsrutan och knappen i verktygsraden. SS ritar alltid den generiska `Layers` i rutan,
 * aldrig lagrets egen ikon (SS 2026-04-25: "N ikoner per dag fungerar inte").
 * @param {{ size?: number }} props
 */
export function LagerIkon({ size = 10 }) {
  return <Layers size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/**
 * Tillgänglighetsläget i kalenderns verktygsrad (0.61.0, #259). SS `CalendarViewToolbar` ritar `UsersRound`.
 * @param {{ size?: number }} props
 */
export function TillganglighetIkon({ size = 14 }) {
  return <UsersRound size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/**
 * Datumet och klockan i händelsepanelens informationsruta (0.40.0, #214). SS `EventDetailInfoTabInline.jsx:132-148` ritar `Calendar` (w-5)
 * framför datumet och `Clock` (w-5) framför tiden. `IdagIkon` är samma `Calendar`, men ett namn som säger "Idag" framför ett datum är fel
 * ord, så datumet har ett eget namn i stället för att låna ett.
 * @param {{ size?: number }} props
 */
export function DatumIkon({ size = 20 }) {
  return <Calendar size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/** @param {{ size?: number }} props */
export function KlockaIkon({ size = 20 }) {
  return <Clock size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/** Pilen mellan två datum i en händelse över flera dagar (SS `EventDetail.jsx`, `ArrowRight`). @param {{ size?: number }} props */
export function PilHogerIkon({ size = 16 }) {
  return <ArrowRight size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/** En omröstning i chatten (cllp/lifehub.app#438): samma bild som snabbmenyns omröstning, ur kartan. @param {{ size?: number }} props */
export function OmrostningIkon({ size = 18 }) {
  const Ikon = IKON_FOR.omrostning;
  return <Ikon size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/** Fäst ett meddelande i samtalet (chattens nattskiva). @param {{ size?: number }} props */
export function FastIkon({ size = 16 }) {
  const Ikon = IKON_FOR.nal;
  return <Ikon size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/** Svara med citat i ett privat samtal (chattens nattskiva). @param {{ size?: number }} props */
export function CiteraIkon({ size = 16 }) {
  return <Reply size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/** Kopiera ett meddelandes text (0.106.0, #386). @param {{ size?: number }} props */
export function KopieraIkon({ size = 16 }) {
  return <Copy size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/**
 * Ett röstsamtal med agenten: en ljudvåg (CP 2026-11-18). I TALK-fältet medan man pratar, och bredvid skrivfältet i agentens chatt. Röstinmatningen
 * i skrivfältet (chattens nattskiva) som ikonen först ritades för är borta sedan 0.230.0, så betydelsen är fortfarande en: rösten till agenten.
 * @param {{ size?: number }} props
 */
export function LjudvagIkon({ size = 18 }) {
  return <AudioLines size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/** Uppläsningen av agentens svar är på (CP 2026-11-18, högtalarknappen i TALK). @param {{ size?: number }} props */
export function HogtalareIkon({ size = 18 }) {
  return <Volume2 size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/** Uppläsningen av agentens svar är av: svaret visas bara (CP 2026-11-18). @param {{ size?: number }} props */
export function HogtalareAvIkon({ size = 18 }) {
  return <VolumeX size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/** Spela upp ett ljud. @param {{ size?: number }} props */
export function SpelaIkon({ size = 18 }) {
  return <Play size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/** Pausa ett ljud. @param {{ size?: number }} props */
export function PausaIkon({ size = 18 }) {
  return <Pause size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/** Hoppa bakåt i ett ljud. @param {{ size?: number }} props */
export function HoppaBakatIkon({ size = 18 }) {
  return <SkipBack size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/** Hoppa framåt i ett ljud. @param {{ size?: number }} props */
export function HoppaFramatIkon({ size = 18 }) {
  return <SkipForward size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/** Stoppa något som pågår, i skrivfältet (chattens nattskiva). @param {{ size?: number }} props */
export function StoppIkon({ size = 14 }) {
  return <Square size={size} aria-hidden="true" strokeWidth={1.5} fill="currentColor" />;
}

/** Bifoga bild (chattens nattskiva). @param {{ size?: number }} props */
export function BildIkon({ size = 18 }) {
  return <BildLucide size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/** Ta foto (chattens nattskiva). @param {{ size?: number }} props */
export function KameraIkon({ size = 18 }) {
  return <Camera size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/** Välj fil (chattens nattskiva). @param {{ size?: number }} props */
export function MappIkon({ size = 18 }) {
  return <Folder size={size} aria-hidden="true" strokeWidth={1.5} />;
}

/**
 * Märket för en musikkälla (0.128.0, cllp/lifehub.app#378): Spotify, YouTube, Apple Music eller SoundCloud, ritat ur `KALLMARKEN` (CC0, se den filen). En okänd källa
 * (`annat`) ritas som en jordglob, samma som en länk utan källa har haft hela tiden. Märket är dekor: namnet står i texten bredvid eller i `aria-label` på det som bär det.
 * Fyllt med `currentColor`, så temat och läget bär färgen och ikonen inte behöver en egen.
 *
 * @param {{ kalla?: string, size?: number }} props
 */
export function KallIkon({ kalla, size = 20 }) {
  const d = kalla && Object.prototype.hasOwnProperty.call(KALLMARKEN, kalla) ? KALLMARKEN[/** @type {keyof typeof KALLMARKEN} */ (kalla)] : null;
  if (!d) return <Globe size={size} aria-hidden="true" strokeWidth={1.5} />;
  return (
    <svg data-kall-ikon={kalla} viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true" focusable="false">
      <path d={d} />
    </svg>
  );
}
