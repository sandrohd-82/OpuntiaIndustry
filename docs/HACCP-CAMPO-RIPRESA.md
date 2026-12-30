# HACCP Campo — punto di ripresa

Data: 30/12/2026  
Branch: `main`  
Ultimo commit di questo lavoro: `e4e339e2b8d4`  
Produzione gestionale: https://www.opuntiaindustry.com/app  
I vecchi indirizzi `/haccp` di home, foglio e Chat reindirizzano al gestionale.

Questo file serve a riprendere il lavoro da un altro PC. Il codice è già su `origin/main`.

## Come ripartire domani

1. Apri il progetto `OpuntiaIndustry` sull’altro PC.
2. Esegui `git pull origin main`.
3. Apri una chat nuova e scrivi:  
   `Riprendi da docs/HACCP-CAMPO-RIPRESA.md. Modalità test ancora attiva, collaudo in corso. Telefono e desktop usano il gestionale `/app` con login e codice email. Non azzerare i dati di test.`
4. Non rifare le aree già chiuse. Non applicare di nuovo le migrazioni HACCP già presenti in produzione, salvo verifica.

Le funzioni SQL HACCP sono già attive sul database remoto `nyasasvodykownieypzl`, anche se `schema_migrations` remoto non elenca tutte le migrazioni `20261224*` / `20261227*` / `20261229*`. Per applicarne di nuove si è usato `npx supabase db query --remote --yes --file ...`.

## Metodo concordato

- Allineare HACCP Campo al gestionale ufficiale, area per area.
- Prima si propone in italiano, con opzioni A/B/C.
- Si implementa solo dopo una scelta esplicita (`A`, `B`, `sì`, `procedi`).
- Ogni area tocca qualità, dati, audit, soft delete, RLS.
- A fine area: verifica, commit e push su `main`.
- `HACCP_CAMPO_MODALITA_TEST = true`: i salvataggi restano di prova.
- Telefono e desktop usano lo stesso gestionale `/app`, con lo stesso login e il codice via email.
- Da smartphone e tablet il menu hamburger mostra solo Chat e Produzione (Foglio Ingresso MP e registri HACCP dell’app). Le altre aree e icone restano nascoste. Sul desktop il menu resta completo. I registri HACCP restanti possono ancora avere la grafica temporanea finché non vengono convertiti.
- Foglio Ingresso MP: `/app/produzione/foglio-ingresso-mp`. Chat: `/app/chat`, stesse cartelle del gestionale. Token in `chat_fcm_tokens`.
- APK e icona iPhone aprono il gestionale.
- Scarica l'app sta nel menu del gestionale, dopo il login. I vecchi link pubblici di installazione non scaricano piu. Se il login e gia fatto, l'app riprende quella sessione.
- Firebase progetto `opuntiaindustry`: app Android `com.opuntiaindustry.haccpcampo`, Cloud Messaging V1 abilitato. `google-services.json` resta locale (gitignored) e serve a ricompilare l’APK. Per inviare le notifiche Android ad app chiusa, Vercel deve avere `FIREBASE_SERVICE_ACCOUNT_JSON`. iPhone: icona Home + permesso notifiche (Web Push).

## Già completato

| Area | Scelta | Cosa fa oggi | Commit |
|---|---|---|---|
| SOP-01 fornitore / materia prima | B | Legge fornitori e materie ufficiali | `58f1410ea9d4` |
| Numeri di lotto MP | B | Usa i lotti ufficiali, non inventa più `MAG-` | `0f7f8e713e30` |
| Ricevimento e crea lotto | B | Legge i documenti ufficiali; crea foglio ingresso MP e codice `GGMMAA`+5 hex | `7267459b39a1` |
| Crea lotto interattivo | — | Anteprima live; peso Approssimativo / Certo | `8711e471613d` |
| Data arrivo e ora salvataggio | A | Arrivo sul foglio; ogni salvataggio tiene data e ora Europe/Rome | `ee9c1114ff07` |
| Lavaggio, produzione, triturazione, unione | A | Lavaggio/produzione sui lotti ufficiali ricevuti; produzione genera `L-`; niente `FL-` e niente movimento magazzino | `8a32cdf60fcc` |
| Campionamento, referti, quarantena | A | Solo lotti `L-` già prodotti o uniti; controlli sul ponte; locali ancora ponte | `eaed1705bad7` |
| Spedizioni | A | Solo lotti `L-` già triturati e clienti ufficiali `C` + targa; DDT, mezzo, sigillo e CoA restano sul ponte; nessun lotto di uscita e nessun movimento magazzino | `024f8fde5012` |
| Sanificazioni, locali, attrezzature, PNC | A | Catalogo ponte da elenco; termoigro solo locali di stoccaggio; PNC solo `L-` o lotti ufficiali MP | `eee26953cc42` |
| Modalità test | A | Resta attiva: salvataggi di prova, azzeramento Super Admin disponibile, chiusura solo a collaudo finito | — |
| App ufficiale smartphone | A | HACCP Campo diventa Opuntia Industry; da telefono menu hamburger solo Produzione → Controlli e HACCP → registri; desktop `/app` invariato | `d6f71346fc2f` |
| Chat nell’app smartphone | A | Menu Chat come il gestionale (Per argomento / Fra utenti); notifiche anche ad app chiusa | `71307efba2a1` |
| APK Chat Firebase | A | APK 1.1.1 con FCM; reinstallare da `/haccp-campo/HaccpCampo.apk` | `08d66a1809f3` |
| Ricevimento unificato sul Foglio Ingresso MP | A | SOP-01 (temperatura, FIFO, esito) sta sul Foglio Ingresso MP. Il registro HACCP Ricevimento esce dai menu di lavoro; lo storico RIC resta. App e desktop mostrano foglio + registri HACCP restanti | `121c968e8c6e` |
| Foglio di scarico: genera lotto, valutazione, firma | A | In apertura si genera il lotto. Voce 10: solo autisti. Niente FIFO. Valutazione fornitura e firma documento chiudono il foglio. Lavaggio solo se firmato e regolare | `02bdab541042` |
| Telefono e desktop sullo stesso gestionale | A | Login unico con codice email. Da telefono si usa `/app`. I vecchi `/haccp` di foglio, Chat e registri tornano sul gestionale. APK 1.1.2 e icona iPhone aprono `/app/dashboard` | `f3af7c824a78` |
| Scarica l'app dopo il login | A | Voce nel menu. Scarico interno. L'app riprende la sessione gia aperta. APK 1.1.3 | `5eec33fb1d0c` |
| Firma foglio: campi rossi e scroll | A | Se manca un dato, Firma documento cerchia in rosso i campi e porta in alto il primo in sequenza | `4ce101f03f69` |
| Menu hamburger smartphone | — | Un solo menu del gestionale. Niente errore all’apertura. Da telefono restano solo le voci attive | `a4e3cd808a88` |
| Menu hamburger aree pronte | — | Su smartphone e tablet restano solo Chat e Produzione (Foglio Ingresso MP e registri HACCP). Il resto, icone comprese, è nascosto | `e4e339e2b8d4` |
| Foglio ingresso: confezionamento, un foglio aperto, DDT in attesa | A | Confezionamento modificabile fino alla firma. Nuovo riapre il foglio non firmato. Firma possibile con DDT in attesa | da registrare dopo il push |

### Regole già in vigore

- Ricevimento: solo Produzione → Foglio Ingresso MP. Si genera prima il lotto, poi lo scarico. Temperatura area ventilata, valutazione fornitura e firma. Niente FIFO. Codice MP ufficiale, oppure `LM-` se il magazzino lo ha identificato.
- Un solo foglio ingresso resta da firmare: Nuovo lo riapre. Il confezionamento si corregge fino alla firma. Si può firmare anche se numero e foto del DDT mancano: il foglio resta in Aperti come DDT in attesa.
- Il registro HACCP SOP-01 e «Crea nuovo lotto» non sono più il documento di carico. Lo storico RIC resta leggibile.
- Lavaggio e produzione partono dal foglio di scarico firmato con valutazione regolare, non dal registro RIC.
- Produzione: articoli ufficiali `prodotti_propri`; anteprima e generazione `L-GG.MM.AA/targaProdotto/targaFornitore/CodiceMP-progressivo`.
- Triturazione e unione: usano quel `L-`. L’unione genera un nuovo `L-` dal primo lotto.
- Campionamento: 100 g ogni 50 kg sul lotto `L-`.
- Spedizione: solo `L-` già triturato e cliente ufficiale; i vecchi `LOT-` e i clienti ponte `C1`/`C2`/`C3` restano nello storico di test e non si selezionano più.
- Sanificazione: locale, attrezzatura e agente dal catalogo ponte. Termoigro: solo locali di stoccaggio `L1`–`L3`.
- PNC: solo lotti `L-` già prodotti o uniti, oppure lotti ufficiali di materia prima.
- I vecchi `MAG-` e `LOT-` restano nello storico di test e non si selezionano più nei registri allineati.

## Da fare, in quest’ordine

### 1. Chiusura modalità test — scelta A, in attesa del collaudo

Scelta del 29/12/2026: **A**. L’area resta in test. Non azzerare e non impostare `HACCP_CAMPO_MODALITA_TEST = false` finché l’utente non conferma che il collaudo è finito. Solo allora, se lo chiede, si azzera con `AZZERA TEST` e si chiude la modalità test.

## Collaudo utile

1. Foglio Ingresso MP: genera il lotto, compila temperatura e valutazione, firma il documento. Se manca un campo, Firma documento lo cerchia di rosso e porta in alto il primo.
2. Lavaggio e produzione su quel lotto; in produzione deve comparire l’anteprima `L-`.
3. Triturazione sul `L-`.
4. Campionamento, referto e quarantena sullo stesso `L-`.
5. Spedizione: solo `L-` triturato e cliente con targa `C`; DDT, targa mezzo, sigillo e CoA sul ponte.
6. Sanificazione: locale, attrezzatura e agente da elenco. PNC: solo `L-` o lotto ufficiale MP.

Oggi in archivio ci sono ancora registrazioni di prova `MAG-` / `LOT-` del 25-26/12/2026. Non bloccano il nuovo flusso.

## File principali

- `src/lib/haccp-campo/`
- `src/lib/app-mobile/`
- `src/app/actions/haccp-campo.ts`
- `src/components/haccp-campo/`
- `supabase/migrations/20261224100000_haccp_ponte.sql`
- `supabase/migrations/20261224110000_haccp_campo_sop01_catalogo.sql`
- `supabase/migrations/20261224120000_haccp_campo_lotti_ufficiali.sql`
- `supabase/migrations/20261224130000_haccp_campo_ricevimento_crea_lotto.sql`
- `supabase/migrations/20261224140000_haccp_campo_crea_lotto_anteprima.sql`
- `supabase/migrations/20261227150000_haccp_campo_lavorazione_lotti.sql`
- `supabase/migrations/20261229100000_haccp_campo_spedizioni.sql`
- `supabase/migrations/20261229110000_haccp_campo_sanificazioni_pnc.sql`
- `supabase/migrations/20261229120000_chat_fcm_tokens_iso.sql`
- `supabase/migrations/20261229130000_foglio_ingresso_sop01.sql`
- `supabase/migrations/20261229160000_foglio_ingresso_firma_valutazione.sql`
- `supabase/migrations/20261229180000_app_install_handoff.sql`
- `src/app/app/scarica-app/`
- `src/app/entra-app/route.ts`
- `src/app/app/chat/`
- `src/app/app/produzione/foglio-ingresso-mp`
- `src/middleware.ts`
- `src/components/layout/AppGestionaleFrame.tsx`
- `src/components/produzione/FoglioIngressoMpForm.tsx`
