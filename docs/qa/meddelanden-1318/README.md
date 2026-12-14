# Chattens ram, del av lifehub.app 1318

Byggt ramverk, 360, 390 och 1280 px, ljust och mörkt tema, skärmtäthet 3. Syntetisk grupp och syntetiska personer, ingen produktionsdata.

Före rättningen: sex av sex fall röda, rubriken flyttar sig när kugghjulet öppnar inställningar. Logg på arbetsmaskinen: /private/tmp/lh-1318-chatt-red-v5.log.

Efter rättningen: samma ankarkrav gröna i alla sex fall. Nytt tilläggsprov öppnar gruppsamtalet, fyller ett oskickat utkast och kontrollerar skrivfältets placering. På telefon används samtalets eget huvud och Tillbaka återställer listan; på dator finns båda kolumnerna kvar. Logg: /private/tmp/lh-1318-chatt-green-v4.log. Mätvärden finns i matningar.json.

Befintlig useFullHeight mäter efter montering. Återgången får därför samma 300 ms för layoutmätning som provets första visning. Gränserna för geometri är oförändrade, högst en pixel. Provet kör med fem sekunders väntgräns. Bilderna visar listan och inställningarna före återgången.

Kör npm run build och node scripts/check-meddelanden-ram.mjs. Provet ingår också i check:skalyta.
