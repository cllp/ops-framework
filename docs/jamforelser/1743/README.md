# Hem som första fliken, cllp/lifehub.app#1743

Före: huvudmenyn var Idag, Kalender och Verktyg. Vägen till gruppens start var ett hus i huvudet (med Meny i bottenraden) eller gruppväxlaren (den flytande raden).

Efter: Hem, Idag, Kalender och Verktyg, i samma ordning på telefon, surfplatta och dator. Inget hus i huvudet. Startsidan har ingen tillbakapil, och huvudmenyn ligger kvar.

Bilderna är tagna i Chromium med ramverkets byggda komponenter och påhittade grupper, i ljust och mörkt, i textstorleken Mellan. `-stor-text` är 320 px med texten i Stor, det trängsta fallet. `-med-meny` är den klassiska raden med Meny; de andra är den flytande raden, som LifeHub har. Samma sida ritas i båda: sidans innehåll är ett exempel, det riktiga byggs i appen.

Samma prov mäter båda: `node scripts/check-skalyta.mjs --bara-hem --bilder <mapp>`.
