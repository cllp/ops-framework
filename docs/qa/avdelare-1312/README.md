# Avdelare utan att flytta kalenderns bubblor

Mätt mot en byggd lifehub.app på 071e8ff2, med officiellt ramverk 0.317.0 före och lokal kandidat 0.319.0 efter. Det är en diagnostisk kandidat, inte en publicering eller en ompinning i appen.

Fyra fall: 390 och 1280 px i mörkt och ljust tema. Samma fasta tid används i båda körningarna, 13 december 2026 kl 12. Det rättar mätfelet där den tidigare efterkörningen gick över midnatt och misstog dagens avsiktliga kant för en neutral cell.

Föreprovet är rött för synliga avdelare. Efterprovet är grönt för topp, botten, neutral kalendercell och menyns avdelningar. Alla befintliga kalenderbubblors x, y, bredd och höjd skiljer högst en pixel, och radie, bakgrund och textfärg är lika. Datumkrysset tar bort dagen och Skapa öppnar samma panel, som kan avbrytas. Inga sidfel i något fall. Råmåtten finns i fore.json och efter.json.

Kalenderns valda och dagens datum behåller sin markering. OpsCalendar.jsx är orörd; endast den neutrala cellens kant är genomskinlig i OpsCalendarDagruta.

Hela ramverkets kontroll är grön med 7 973 prov i 516 filer enligt /private/tmp/lh-1312-framework-full-serial.log. En tidigare parallell körning hade tidsberoende följdfel och räknas inte som grön. Inga tidsgränser höjda eller prov överhoppade. Den permanenta avdelarvakten har ett tak som sänkts till 74 och fångar även en transparent kant som blir synlig vid hover. Mutation av klassdetekteringen gav rött, återställningen grönt.

Bilderna är syntetiska mätdata. De är inte CP:s privata inspelning.

## Menyvaktens uppdaterade beslut, 14 december

CI 49218487623 hade två brott av 4189 kontroller i check-skalyta: det gamla provet krävde minst tre avdelarlinjer. Menyn hade korrekt noll enligt CP:s nya beslut. Vakten mäter nu minst fyra verkliga avdelningar och sex rader, inga synliga linjer och minst åtta pixlar luft mellan avdelningarna. Ingen tom meny kan gå grön.

Samma riktade browserprov blev rött mot officiell 0.317.0 med linjer och grönt mot denna 0.319.0-kandidat. På både 390 och 1280 px mättes fem avdelningar, noll linjer och 8 px mellan alla avdelningar. Övriga kontrollsteg och mått har inte ändrats. Ny full CI krävs på denna head, den tidigare röda körningen räknas inte som grön.
