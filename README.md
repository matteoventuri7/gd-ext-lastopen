# Drive · Ultima apertura (gd-ext-lastopen)

Estensione per Chrome ed Edge (Manifest V3) che su **Google Drive** mostra:

- **quando hai aperto l'ultima volta** un file: un badge nell'elenco (es. `🕘 ieri 22:00 · p. 34/120`) e una sezione nel pannello **Dettagli**;
- **a che pagina eri arrivato** nei PDF e nei Word aperti in anteprima su Drive. Quando riapri il file compare l'avviso "Eri arrivato a pagina N — Vai".

**Lingue**: inglese (predefinita), italiano, francese, tedesco, spagnolo, portoghese (Portogallo e Brasile), olandese, polacco e svedese. La lingua segue quella dell'interfaccia di Chrome, e anche le date sono nel formato di quella lingua. Il contatore di pagina del viewer di Drive viene riconosciuto in tutte queste lingue.

I dati restano in `chrome.storage.sync`: si sincronizzano tra i tuoi PC con lo stesso account Chrome e non vengono inviati altrove. Il popup dell'estensione elenca gli ultimi file aperti, con una ricerca e il pulsante per cancellare tutti i dati.

## Installazione
1. Apri `chrome://extensions` (in Edge: `edge://extensions`).
2. Attiva la **Modalità sviluppatore**.
3. Fai clic su **Carica estensione non pacchettizzata** e scegli questa cartella.
4. Ricarica le schede di Google Drive già aperte.

## Limiti
- Vengono registrate solo le aperture fatte **dopo l'installazione** e da un browser con l'estensione.
- La pagina viene tracciata solo nell'**anteprima di Drive**, non nell'editor di Google Docs.
- Lo spazio di sync è di circa 100 KB: vengono conservati circa 400 file e i più vecchi si eliminano da soli.
- Il DOM di Drive non è un'API pubblica e può cambiare. Tutti i selettori sono in [src/content/selectors.js](src/content/selectors.js): se qualcosa smette di funzionare, apri la console di Drive, filtra per `[gd-lastopen]` e aggiorna quel file.

## Sviluppo
```powershell
node --test tests/parse.test.mjs tests/locales.test.mjs
node scripts/build-locales.mjs            # rigenera _locales/ dopo aver modificato le traduzioni
node scripts/check-manifest.mjs
powershell -File scripts/make-icons.ps1   # rigenera le icone
```

Struttura:
- `src/shared/parse.js`: funzioni pure (ID dagli URL, contatore pagine, date). Sono le funzioni coperte dai test.
- `scripts/build-locales.mjs`: **unica fonte delle traduzioni**. Genera `_locales/<lingua>/messages.json`; per aggiungere una lingua basta aggiungere una voce alla tabella e rigenerare.
- `src/shared/i18n.js`: `t(chiave, valori)` sopra `chrome.i18n`.
- `src/shared/storage.js`: lettura e scrittura su `chrome.storage.sync`, con pulizia automatica dei record più vecchi.
- `src/content/tracker.js`: rileva il file aperto e la pagina corrente.
- `src/content/decorator.js`: badge nell'elenco e sezione nel pannello Dettagli.
- `src/content/resume.js`: avviso "riprendi da pagina N".
- `src/content/main.js`: avvio e MutationObserver.
- `popup/`: elenco dei file recenti.
