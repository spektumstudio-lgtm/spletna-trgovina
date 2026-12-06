# GUDZIE naročila

## Google Apps Script

V samostojen projekt v lasti gudzie.store@gmail.com dodajte datoteke Backend.gs, Email.gs in EmailAssets.gs. V nastavitvah projekta nastavite časovni pas Europe/Ljubljana. Zaženite `setupGudzie` in potrdite dostop do Google Sheets, sprožilcev in pošiljanja e-pošte. Nastane zasebni dokument GUDZIE – NAROČILA z zavihkoma Naročila in Test.

Zaženite `testGudzieSetup`. Uporabi testni naslov stranke, v ločen testni zavihek zapiše naročilo za 31,50 EUR in obe sporočili označi z [TEST] ter pošlje na gudzie.store@gmail.com. Funkcija preveri tudi poštnino pri osmih voščilnicah (28,00 EUR + 2,50 EUR). Isti test ob ponovnem zagonu uporabi isto naročilo.

Za test blagajne objavite različico kot spletno aplikacijo z izvajanjem pod računom lastnika in z dostopom Anyone. V predogledu vpišite naslov /exec v element `gudzie-order-endpoint` v zakljucek.html. Nastavitev `STORE_ORIGIN` naj ustreza izvoru predogleda. Lastnik naj v istem zavihku po napolnitvi košarice odpre zakljucek.html s fragmentom `#gudzie-test=<TEST_KEY>` iz nastavitev projekta. Testni ključ naj ostane pri lastniku. V načinu TEST ga zaledje zahteva za vsako oddajo.

## Produkcija in upravljanje

Po testiranju nastavite `STORE_ORIGIN` na izvor produkcijske trgovine in `MODE` na `LIVE`. Uporabite statično gostovanje, ki dovoljuje e-trgovino. GitHub Pages obdržite za predogled. Naslova preglednice in vrednosti `SIGNING_KEY` ter `TEST_KEY` ne objavite. Produkcijska evidenca začne pri GDZ-001.

Filtrirajte naročila v zavihku Naročila in uporabite spustni seznam v stolpcu Status. Ločena stolpca za e-pošto prikazujeta stanje obvestila lastniku in potrditve stranki. Ob napaki samodejni sprožilec poskusi znova po najmanj 15 minutah, če je na voljo Gmailova kvota. Pri stanju Preveri preverite kopijo v Gmailu in nato po potrebi nastavite Napaka za ponovni poskus. Poslano pomeni, da je Gmail sprejel zahtevo za pošiljanje. Morebitne zavrnitve po dostavi spremljajte v prejetih sporočilih.

Cene se računajo v centih. Katalog v EmailAssets.gs se mora ujemati s šiframi v trgovini. Potrditev o sprejemu naročila sledi trajnemu zapisu v preglednico, pošiljanje pa ima lastno stanje. Zaščita pred zlorabo uporablja podpisan izziv, skrito polje in omejitev oddaj na uro. Brezplačni potrošniški račun Apps Script trenutno dovoljuje 100 e-poštnih prejemnikov na dan. Dve sporočili na naročilo zadoščata za približno 50 naročil na dan, če iste kvote ne porabijo še drugi skripti.
