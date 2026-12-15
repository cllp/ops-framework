Del av cllp/lifehub.app#1101: ett tryck på en hubb i Dina hubbar öppnar en kikning, och en knapp byter hubb.

- **Varje hubbruta är en knapp, aldrig en länk.** Ett tryck byter inte hubb. Kikningen är ett blad nerifrån på telefon och en ruta på dator (`OpsModal`) med hubbens ikon, namn och personens roll (`OpsHubb.roll`). En annan hubb har knappen "Öppna {namn}", som är länken (`href`). Den aktiva hubbens kikning har ingen knapp.
- **Tal från appen** (`OpsHubb.tal`: `grupper`, `olasta`, `vantar`). Ramverket räknar ingenting och frågar ingen annan hubb. Ett tal som saknas får ingen rad, och 0 visas som 0.
- **Profilen: "I den här hubben" flyttar in i kikningen** när det finns två hubbar eller fler. Grupperna med roller står då i den aktiva hubbens kikning (`HubbRader aktivInnehall`). Med en hubb finns ingen ruta att trycka på, och listan står kvar i profilen.
- **Ändrat beteende för appar:** en annan hubb är inte längre en `a`-länk i Dina hubbar. Prov och webbläsarprov som letar efter länken ska öppna kikningen först.
