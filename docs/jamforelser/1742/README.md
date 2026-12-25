# Tysta notiser och mejl på telefon, cllp/lifehub.app#1742

Före: på 390 px hade raden överst i gruppchatten och i ett samtal med en person bara Sök och Chattinfo. Tysta notiser och mejl fanns bara på dator.

Efter: raden är Sök och ⋮ Mer, som i tråden och i samtal med flera. Menyn har Mejl, Tysta notiser och Chattinfo, samma ord och ordning som i tråden. Namnen i bilderna är med avsikt längre än raden, och kortas.

Bilderna är tagna i Chromium med ramverkets byggda komponenter och påhittade samtal, i ljust och mörkt: `-rad` är raden, `-meny` den öppna menyn. `768` och `1280` är gruppchatten på surfplatta och dator, där ingenting ska ändras.

Samma prov mäter båda: `node scripts/check-skalyta.mjs --bara-mer --bilder <mapp>`. Mot versionen före (`--dist`) är det rött med 8 brott, efter är det grönt med 74 kontroller.
