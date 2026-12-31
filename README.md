# RZ Setup

App web per iPhone con la scheda setup dei modelli RC, letta dal file modello della radio Jeti (`.jsn`). Funziona senza internet. Progetto hobbistico, senza garanzie: controllare sempre i valori sulla radio e a terra, con l'elica smontata.

> Dopo ogni modifica a `index.html` eseguire `python3 tools/csp.py`, aumentare `VERSION` in `sw.js` e `VER` in `index.html`, poi `npm test`.

## Come nasce una scheda
Il template è uguale per tutti: dati generali, baricentro, escursioni, valori di progetto, radio, elettronica, note. La scheda si crea dal primo dato che arriva, da qualunque app, e gli altri dati la completano:

| Fonte | File | Riempie |
|---|---|---|
| Radio Jeti | `.jsn` | sezioni della radio |
| Bilancia (RZ Hub) | `misure/bilancia.csv` | baricentro e peso |
| RZ Angle, RZ Hub | `misure/escursioni.csv`, `misure/escursioni_fasi.csv` (con la colonna `fase`) | escursioni |
| A mano | nell'app | dati generali, foto, manuali, riferimenti, hardware, note |

RZ Ballast Archive non è necessario: serve solo ai modelli con zavorra. Se il nome non è riconosciuto l'app chiede una volta a quale modello appartiene e lo ricorda (`alias`).

## Stato
- Fase 1: scheda completa e importazione dei file scelti a mano, con backup.
- **Fase 2 (V3.0)**: collegamento a «RZ Dati» e aggiunta dei modelli nuovi a `modelli.json`. Restano i tag NFC (il link `?m=<id modello>` funziona già, anche con un id vecchio dopo un collegamento).
- Fase 3: misure lette da sole (fatta, V3.5); restano i voli.
- Da fare: link ai log dei voli. Per ogni modello l'elenco dei suoi voli («RZ Dati/voli»), con il collegamento che li apre in Flight Dashboard.

## RZ Angle
Dalla V5.5 è una sola, nel suo repository `RZ_Angle` (https://rzannori.github.io/RZ_Angle/). La cartella `angle/`, dove stava la copia di prova, rimanda lì. Nel file `escursioni_fasi.csv` `max_*` e `min_*` sono sempre contati dallo zero di Normale; `offset_sx_mm` e `offset_dx_mm` (vuote in Normale) si tolgono per avere le corse. Le prove insieme a RZ Setup sono in `tests/angle.spec.js`: serve la cartella `RZ_Angle` accanto a questa (o la variabile `RZ_ANGLE`).

## Più avanti
- RZ Hub: alzare il limite di 12 modelli (prima va controllata la memoria) e lista a scorrere per sceglierli.
- Allegare un PDF a un modello (con il collegamento al Drive).
- RZ Angle: creare un modello nuovo direttamente dall'app.

## Dati di una scheda (`setup/<id>.json`)
`{app:"rz-setup", schema:2, id, name, alias, nata, updatedAt, importedAt, jeti:{…}, misure:{cdg:[…], esc:[…]}, manuale:{nomi, note, controlli, testo, gen, ele, rif, tipo, fasi, servi, righe, cos, doc}, foto, fotop?}`
- `jeti`: dati del file radio. Ogni importazione lo sostituisce per intero. I numeri di serie non vengono salvati.
- `misure`: ogni riga una volta sola (`uid`), dalla più recente. `no:true` = esclusa dall'utente, `inv:true` = su e giù scambiati dall'utente, `fase` = nome della fase (vuota = Normale), `ofS`/`ofD` = offset registrati. `misure.az` = momento (ms) dell'ultimo azzeramento: le righe con uid `angle-<ms>` precedenti si ignorano. Lo zero è fatto in Normale: nelle altre fasi si confronta con progetto + offset.
- `manuale.rif` sono i valori di progetto del costruttore, `manuale.cos` i valori costruiti scritti a mano (S/D = sinistra/destra). Se c'è una misura, vale la misura.
- Fasi di volo: Normale usa le chiavi semplici (`su0`, `giu0`, `po0` = offset, + su), le altre aggiungono la fase (`su0__vel`, `cos.su0S__vel`). `manuale.fasi` = `{id: nome}` scelte dall'utente; se è vuoto valgono quelle del file radio.
- `schema` 2 (V3.1): pesi in grammi (`peso`), apertura e superficie in `rif`, direzionale in due voci (`su3`/`giu3`, coda a V `vd`/`vdg`). `converti()` aggiorna le schede più vecchie. `fotop` = foto della pagina Progetto.
- `manuale`: solo ciò che scrive l'utente. L'importazione non lo tocca mai. Le chiavi seguono la funzione (`servo:257` = Alettone 1), non la posizione.
- I nomi di comandi e interruttori sono in `radio.nomi` e valgono per tutti i modelli.
- Un modello nuovo riceve subito il suo id definitivo (`rzs…`). In `modelli.json` va scritto anche `types:[]`, altrimenti RZ Ballast Archive e lo sportello del hub lo scartano; il hub tiene al massimo 12 modelli.

## Google Drive
Stesso progetto Google Cloud «RZ Dati» (client OAuth) di RZ Ballast Archive e RZ Angle. Nel progetto va aggiunto l'**URI di reindirizzamento autorizzato** `https://rzannori.github.io/RZ_Setup/`. Il token vale circa un'ora e resta in `localStorage` (`rzSetupDrive`), mai nel backup.

| File in «RZ Dati» | Uso |
|---|---|
| `setup/<id>.json` | legge e scrive una scheda (foto compresa). Eliminata o spostata: `{id, deleted:true, updatedAt, a?: nuovo id}` |
| `manuali/*.pdf` | carica i manuali scelti dalla pagina Dati generali; la scheda tiene solo nome e indirizzo (`manuale.doc:[{n,u}]`). L'app non li cancella mai. I campi della scheda che questa versione non conosce si conservano |
| `setup/_comune.json` | nomi dei comandi, uguali per tutti i modelli |
| `modelli.json` | legge; aggiunge in fondo i modelli confermati, non cambia le altre voci |
| `jeti/*.jsn` | legge soltanto |

Se la cartella «RZ Dati» non c'è l'app si ferma: non la crea, perché di solito vuol dire che l'account è sbagliato. I test (`tests/drive.spec.js`) usano un Drive finto.

## Valori del file Jeti ancora da verificare
Divisione del butterfly (`BrakeMix`) in alettoni / flap / elevatore, campo `Direction` delle miscele, condizioni degli ingressi proporzionali dei logici, nomi dei comandi segnati «presunto».

## Repository pubblico
Non aggiungere file `.jsn`, `modelli.json`, backup, chiavi o indirizzi email. I test usano dati inventati (`tests/finto.js`).
