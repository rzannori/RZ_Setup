# Storia delle modifiche

## V4.0 (31/12/2026)
- RZ Angle V5.5 diventa definitiva e torna al suo indirizzo (`RZ_Angle`): i collegamenti aprono quella. La copia di prova in `angle/` non c'è più e il vecchio indirizzo rimanda alla nuova.

## RZ Angle V5.5 PROVA (31/12/2026)
- `angle/`: in Escursioni il quadrante torna grande e in primo piano, con le due lancette (punte colorate) e le letture a destra. Pulsanti subito sotto, dati registrati in fondo. RZ Setup resta alla V3.9.

## V3.9 (30/12/2026)
- «‹ Indietro» in alto in ogni pagina: torna alla sezione vista prima, poi alla pagina iniziale. La barra «Modifiche da salvare» sta sotto e non lo copre più.
- RZ Angle si apre nella copia di prova; sull'iPhone direttamente in Bluefy (l'unico browser con il Bluetooth), con «Copia l'indirizzo» di riserva.
- `angle/` V5.4 PROVA: Indietro e Menu in ogni pagina e finestra. Indietro annulla l'ultima registrazione o torna al passo prima, anche con la freccia del browser; prima di perdere corse non salvate si chiede conferma. «Apri in Bluefy» e «Torna a RZ Setup». I messaggi si vedono anche nella schermata iniziale (restavano dietro).

## V3.8 (29/12/2026)
- Corse con il segno fisso: + in su e − in giù, in Progetto, Set Up e RZ Angle (`angle/` V5.3 PROVA). Non per direzionale e butterfly. Nei dati il numero resta senza segno.
- Misure con un decimale solo a schermo, nelle due app; nei file restano i centesimi.
- Set Up, Escursioni: «Azzera misure di RZ Angle» toglie dalla scheda tutte le misure fatte fino a quel momento, su tutti i dispositivi; il file sul Drive non cambia, ma le righe vecchie non rientrano più. Valori di progetto e scritti a mano restano.

## V3.7 (29/12/2026)
- `angle/` V5.2 PROVA: a misura finita si apre il Confronto (progetto, SX, DX, differenza); da lì si corregge SX, DX o tutte e due con la differenza dal vivo e si torna al Confronto prima di salvare.
- Le misure di RZ Angle possono avere l'offset registrato in ogni fase: offset, su e giù si confrontano direttamente con il progetto. Quelle senza offset continuano a usare «con offset».
- Le corse in giù si leggono senza segno meno.
- `angle/` V5.1 PROVA: una scelta sola (Escursioni con 2 sensori, Goniometro con quelli accesi); modello e superficie prima della misura; zero una volta in Normale, poi offset e corse per ogni fase con il progetto accanto.

## V3.6 (29/12/2026)
- Le misure di RZ Angle hanno la fase di volo. Quelle vecchie la prendono dal nome («Falco termica» → Falco, Termica), anche se erano già nella scheda.
- Escursioni: in ogni fase il confronto tiene conto dell'offset di progetto, perché lo zero si fa una volta sola in Normale.
- «Scambia ↑ e ↓» per una misura fatta con il verso al contrario, con avviso quando sembra il caso.
- Butterfly: il costruito si legge dalle misure «Butterfly alettoni / flap / elevatore».
- `angle/`: copia di prova di RZ Angle V5.0, separata da quella in uso.

## V3.5 (28/12/2026)
- Set Up si legge soltanto: progetto, misurato e scostamento, con la provenienza. In alto il riepilogo «da rivedere / da misurare / ok»; un numero giallo segna le fasi con valori da rivedere.
- «Scrivi a mano» resta come riserva in ogni parte. I valori già scritti sono conservati; se c'è una misura, vale la misura.
- Le misure della bilancia e di RZ Angle (`misure/bilancia.csv`, `misure/escursioni.csv`) si leggono da sole a ogni sincronizzazione. Se il nome non corrisponde con certezza a una scheda, l'app chiede il modello.
- Pagina iniziale: a sinistra le app che danno i dati, con i loro loghi, collegate a «RZ Dati» e alla scheda. Si aprono toccandole. Il logo c'è anche accanto ai link dentro la scheda.
- «Aggiorna dalla radio» nella sezione Radio e nelle Escursioni, con avviso se il file è di un altro modello.

## V3.4 (28/12/2026)
- Progetto → Miscelazioni: Alettoni → Flap, Flap → Alettoni, Elevatore → Flap, Alettoni → Direzionale, in mm e per fase di volo. Compaiono solo quelle possibili per il tipo di modello.
- D/R ed Expo (%) per ogni superficie e fase, facoltativi.
- Set Up → Escursioni: miscelazioni con progetto e costruito, e accanto la percentuale del file radio. D/R ed Expo si leggono dal file radio e si confrontano da soli con il progetto; senza file si scrivono a mano.

## V3.3 (28/12/2026)
- Manuali: dopo un aggiornamento l'app rilegge tutte le schede dal Drive, così arrivano anche quelli saltati da una versione precedente. Una versione vecchia non può più cancellarli.
- PDF: se il caricamento non riesce lo dice in una finestra con «Riprova»; dopo il collegamento a Google si riprende dal PDF. Se non ci sono altre modifiche in sospeso il manuale si salva da solo.
- Elenchi richiudibili in Progetto, Escursioni, Hardware e Radio, con riassunto ed esito nella riga. Si aprono da soli quelli da rivedere; «Apri tutto» e «Chiudi tutto».
- Comandi e interruttori sul disegno della radio: davanti, dietro ed elenco; sul PC i richiami accanto al disegno.
- Corretti i numeri degli stick: lo stick sinistro su/giù è P4, destra/sinistra è P3, come sul pannello della DS-24.
- Sul PC le pagine usano tutto lo schermo.
- Pulsanti per aprire Ballast Archive, RZ Angle e Flight Dashboard.

## V3.2 (27/12/2026)
- Manuali in Dati generali: link, oppure PDF caricati in «RZ Dati/manuali» (serve il Drive collegato).
- La foto del modello si aggiunge in Dati generali e compare in piccolo nelle altre pagine. Si cambia o si toglie toccandola.
- Salva e Annulla in alto, al posto della testata, solo quando ci sono modifiche. Sul PC il browser avvisa se si chiude senza salvare. Avviso se la memoria è piena.
- Invio passa alla casella successiva, Maiusc+Invio alla precedente.
- Il modello scelto resta selezionato nella pagina iniziale, con il pulsante «Apri».
- «mm» su tutte le escursioni, frecce al posto di su/giù e sinistra/destra, segno + sugli offset, titoli centrati sulle caselle.
- Elettronica diventa Hardware. Azioni solo in Dati generali.

## V3.1 (27/12/2026)
- Progetto: apertura, superficie, peso, baricentro e ballast in alto; escursioni in una matrice per fase di volo, con l'offset (posizione fissa della superficie); note di progetto e foto.
- Le fasi proposte sono quelle del file radio; «Scegli le fasi» le cambia o ne aggiunge altre.
- Set Up → Escursioni: il costruito si scrive per ogni fase. Le misure di RZ Angle e dell'hub valgono per Normale.
- Direzionale in due voci. Pesi in grammi. Tolleranza delle escursioni fissa a ± 1 mm. I dati già scritti si convertono da soli.

## V3.0 (27/12/2026)
- Collegamento a Google Drive (Set up → Google Drive): le schede sono uguali su tutti i dispositivi, una per file in «RZ Dati/setup».
- Se la stessa scheda è stata cambiata su due dispositivi vince la modifica più recente e il resto si completa con l'altra. Le eliminazioni valgono ovunque.
- I modelli nuovi si aggiungono a `modelli.json` solo dopo la conferma; le voci esistenti non vengono toccate.
- «Leggi i file della radio dal Drive»: importa i `.jsn` nuovi o cambiati della cartella «RZ Dati/jeti».

## V2.4 (26/12/2026)
- Tolta la Manutenzione: resta «Note». I lavori già scritti passano nelle Note, con data e stato.

## V2.3 (26/12/2026)
- Modello → Progetto (era Riferimento): tutti i valori del costruttore in una pagina, compreso il peso e la tolleranza delle escursioni.
- Set Up è il «come costruito»: baricentro e peso, escursioni e butterfly mostrano progetto, costruito e differenza con un codice colori. Il costruito viene dalle misure o si scrive a mano.
- Elettronica spostata in Set Up.

## V2.2 (26/12/2026)
- «Salva» e «Annulla» in tutte le sezioni da compilare a mano. Uscendo senza salvare l'app chiede cosa fare; se si chiude, le modifiche si possono recuperare alla riapertura.
- Le righe aggiunte hanno il nome sopra il campo, come le altre voci. Toccando il nome si cambia o si toglie la riga.
- Il tipo di modello scelto in Riferimento aggiorna Elettronica e Set Up; avviso se è diverso dal file radio e pulsante per tornare al tipo della radio.

## V2.1 (26/12/2026)
- Dati generali: azioni raccolte in un menu, sito del costruttore, peso in kg (i valori in grammi vengono convertiti).
- Riferimento: i campi seguono il tipo di ala e di coda, letto dal file radio o scelto a mano. Butterfly con alettoni, flap e compensazione dell'elevatore.
- Elettronica: un servo per ogni superficie, con copia rapida. Il vecchio campo «Servi» passa in «Altro».
- «+ Aggiungi riga» in Dati generali, Riferimento ed Elettronica. Il contatore si aggiorna mentre si scrive.

## V2.0 (26/12/2026)
- Pagina di benvenuto nello stile di RZ Flight Dashboard: modello dalla tendina, Importa file, Salva backup, Apri backup, Set up.
- Scheda a sezioni invece dell'elenco: Modello (dati generali, riferimento, elettronica, manutenzione, note), Set Up (baricentro e peso, escursioni), Radio.
- Set up generale con l'aspetto Blu, Chiaro o Scuro.
- Tolti i controlli a terra (i testi già scritti restano nei dati e nel backup).

## V1.2 (26/12/2026)
- Un solo pulsante «Importa file» per tutti i tipi di file; l'elenco mostra solo i modelli con una scheda.

## V1.1 (26/12/2026)
- La scheda nasce da qualunque fonte (radio, bilancia, escursioni, a mano) con un template uguale per tutti.
- Nuove sezioni: dati generali e foto, baricentro, escursioni, valori di riferimento, elettronica, manutenzione. Ultima misura più storico, con possibilità di escluderne una.
- Nomi diversi: l'app li chiede una volta e li ricorda.

## V1.0 (26/12/2026)
- Prima versione: scheda del modello, importazione dei file Jeti con elenco dei valori cambiati, nomi e note a mano conservati, controlli a terra, backup.
