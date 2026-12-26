# RZ Setup

App web per iPhone con la scheda setup dei modelli RC, letta dal file modello della radio Jeti (`.jsn`). Funziona senza internet. Progetto hobbistico, senza garanzie: controllare sempre i valori sulla radio e a terra, con l'elica smontata.

> Dopo ogni modifica a `index.html` eseguire `python3 tools/csp.py`, aumentare `VERSION` in `sw.js` e `VER` in `index.html`, poi `npm test`.

## Come nasce una scheda
Il template è uguale per tutti: dati generali, baricentro, escursioni, valori di progetto, radio, elettronica, manutenzione, note. La scheda si crea dal primo dato che arriva, da qualunque app, e gli altri dati la completano:

| Fonte | File | Riempie |
|---|---|---|
| Radio Jeti | `.jsn` | sezioni della radio |
| Bilancia (RZ Hub) | `misure/bilancia.csv` | baricentro e peso |
| RZ Angle, RZ Hub | `misure/escursioni.csv` | escursioni |
| A mano | nell'app | dati generali, foto, riferimenti, elettronica, manutenzione, note |

RZ Ballast Archive non è necessario: serve solo ai modelli con zavorra. Se il nome non è riconosciuto l'app chiede una volta a quale modello appartiene e lo ricorda (`alias`).

## Stato
- **Fase 1 (V2.3)**: scheda completa e importazione dei file scelti a mano. I dati restano sul dispositivo (con backup). Le app che leggono `modelli.json` non vedono ancora i modelli nati qui.
- Fase 2: collegamento a «RZ Dati», aggiunta dei modelli nuovi a `modelli.json`, tag NFC (il link `?m=<id modello>` funziona già).
- Fase 3: voli e misure letti da soli.

## Più avanti
- RZ Hub: alzare il limite di 12 modelli (prima va controllata la memoria) e lista a scorrere per sceglierli.
- Allegare un PDF a un modello (con il collegamento al Drive).
- RZ Angle: creare un modello nuovo direttamente dall'app.

## Dati di una scheda (sarà `setup/<id>.json`)
`{app:"rz-setup", schema:1, id, name, alias, nata, updatedAt, importedAt, jeti:{…}, misure:{cdg:[…], esc:[…]}, manuale:{nomi, note, controlli, testo, gen, ele, rif, lavori, tipo, servi, righe, cos}, foto}`
- `jeti`: dati del file radio. Ogni importazione lo sostituisce per intero. I numeri di serie non vengono salvati.
- `misure`: ogni riga una volta sola (`uid`), dalla più recente. `no:true` = esclusa dall'utente.
- `manuale.rif` sono i valori di progetto del costruttore, `manuale.cos` i valori costruiti scritti a mano (S/D = sinistra/destra). Se c'è una misura, vale la misura.
- `manuale`: solo ciò che scrive l'utente. L'importazione non lo tocca mai. Le chiavi seguono la funzione (`servo:257` = Alettone 1), non la posizione.
- I nomi di comandi e interruttori sono in `radio.nomi` e valgono per tutti i modelli.
- Un modello nuovo riceve subito il suo id definitivo (`rzs…`). Per la fase 2: in `modelli.json` va scritto anche `types:[]`, altrimenti RZ Ballast Archive e lo sportello del hub lo scartano; il hub tiene al massimo 12 modelli.

## Valori del file Jeti ancora da verificare
Divisione del butterfly (`BrakeMix`) in alettoni / flap / elevatore, campo `Direction` delle miscele, condizioni degli ingressi proporzionali dei logici, nomi dei comandi segnati «presunto».

## Repository pubblico
Non aggiungere file `.jsn`, `modelli.json`, backup, chiavi o indirizzi email. I test usano dati inventati (`tests/finto.js`).
