#!/usr/bin/env bash
# Kör ett kommando ensam på maskinen: väntar på låset, kör, släpper.
#
#   bash scripts/ci/las.sh <lås> <max sekunder> <kommando...>
#
# ══ ⛔ VARFÖR (cllp/lifehub.app#880, CP 2026-11-18 08.09: alla jobb på 2017-Macen) ══════════════════════════════════════════
#
# Fem repons runners står på samma Mac, och deras jobb kör samtidigt. Två saker får då inte ske samtidigt:
#   - Firestore-emulatorn står på port 8080 i alla repon. Två regelprov samtidigt ger "port taken" (körning 44197961443), och
#     emulatorn-ensam.sh hade stängt den andra repons emulator mitt i dess prov.
#   - Tunga sviter (grinden, vitest, e2e) slår i sina tidsgränser när de delar en maskin (arbetsreglernas regel 14).
# På boxen löstes det med `flock`. macOS har inget `flock`, så låset är en katalog: `mkdir` är atomiskt på båda.
#
# ⛔ ETT LÅS VARS ÄGARE INTE LEVER TAS ÖVER, och det skrivs ut. Ett jobb som avbryts (en avbruten körning dödar processerna utan att
# städa) lämnar annars katalogen kvar, och varje senare jobb hade väntat till taket. Utan ägare (dog innan den hann skriva sitt id)
# tas låset över när katalogen är äldre än en minut.
# ⛔ TAKET ÄR ETT FEL, INTE EN VÄG FÖRBI: når väntan taket avslutas jobbet rött med vem som höll låset.
set -euo pipefail

if [ "$#" -lt 3 ]; then
  echo "användning: las.sh <lås> <max sekunder> <kommando...>" >&2
  exit 2
fi
las="$1"
max="$2"
shift 2
dir="$las.d"
start=$(date +%s)
skrev=0
while ! mkdir "$dir" 2> /dev/null; do
  agare="$(cat "$dir/pid" 2> /dev/null || true)"
  if [ -n "$agare" ] && ! kill -0 "$agare" 2> /dev/null; then
    echo "las: $las hölls av process $agare, som inte lever längre. Tar över låset."
    # Flytta undan katalogen i ett steg, så att två väntande inte båda tar bort den och den ena raderar ett lås som just tagits.
    mv "$dir" "$dir.gammal.$$" 2> /dev/null && rm -rf "$dir.gammal.$$"
    continue
  fi
  if [ -z "$agare" ] && [ -n "$(find "$dir" -maxdepth 0 -mmin +1 2> /dev/null)" ]; then
    echo "las: $las har ingen ägare och är äldre än en minut. Tar över låset."
    mv "$dir" "$dir.gammal.$$" 2> /dev/null && rm -rf "$dir.gammal.$$"
    continue
  fi
  if [ $(($(date +%s) - start)) -ge "$max" ]; then
    echo "::error::las: väntade $max sekunder på $las, som hålls av process ${agare:-okänd}."
    exit 1
  fi
  if [ "$skrev" = 0 ]; then
    echo "las: väntar på $las (hålls av process ${agare:-okänd})"
    skrev=1
  fi
  sleep 2
done
# ⛔ ÄGAREN SKRIVS I ETT STEG (2026-12-16, tåget 49676495182: "in b, in a, ut a, ut b"). `echo > fil` skapar filen och skriver sedan, och
# en väntande som läste mellan de två stegen kunde få ett halvt id, se en ägare som inte lever och ta över ett lås som hölls. En fil som
# skrivs bredvid och byter namn med `mv` syns antingen inte alls eller hel.
echo "$$" > "$dir/pid.$$" && mv "$dir/pid.$$" "$dir/pid"
trap 'rm -rf "$dir"' EXIT
echo "las: har $las efter $(($(date +%s) - start)) sekunder"
"$@"
