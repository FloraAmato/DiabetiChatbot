# DiabetiChat

Assistente in italiano sul diabete, basato su intelligenza artificiale, con due sezioni distinte:

- **Operatori sanitari**: linee guida italiane e internazionali, criteri prescrittivi (Nota AIFA 100), obiettivi terapeutici, calcolo dei parametri clinici.
- **Pazienti e familiari**: informazioni chiare da fonti istituzionali su alimentazione, controlli, ipoglicemia, scuola e diritti.

Ogni sezione offre tre strumenti: l'**assistente** (chat), i **calcolatori** e l'elenco delle **fonti**.

![Pagina iniziale](docs/home.png)
![Assistente per operatori sanitari](docs/chat.png)

Realizzato da Dott. Maria Masulli, Dott. Ludgarda Bozzetto, Dott. Flora Amato.

## Avvio

Serve Node.js 20.12 o successivo.

```bash
npm install
```

```bash
cp .env.example .env
```

Inserire in `.env` la chiave `ANTHROPIC_API_KEY` (in alternativa, accedere con `ant auth login`), poi:

```bash
npm start
```

L'applicazione risponde su <http://localhost:3000>. Senza credenziali restano utilizzabili calcolatori e fonti; la chat segnala che il servizio non è configurato.

## Come funziona

| Parte | File | Contenuto |
|---|---|---|
| Interfaccia | `public/` | HTML, CSS e JavaScript senza dipendenze né passaggi di compilazione; tema chiaro e scuro, adattata al telefono |
| Fonti | `public/condiviso/fonti.js` | Catalogo dei documenti (gruppi A, B, C), verificato il 1 dicembre 2026 |
| Calcolatori | `public/condiviso/calcolatori.js` | Formule, validazione e schema degli strumenti: lo stesso modulo serve i moduli nel browser e l'assistente |
| Istruzioni | `server/prompt.js` | Istruzioni di sistema per i due profili, con il catalogo delle fonti |
| Chat | `server/chat.js` | Dialogo con Claude in streaming, esecuzione dei calcoli, ricerca sulle fonti |
| Server | `server/index.js` | Server HTTP, file statici, limiti di richieste, intestazioni di sicurezza |

L'assistente usa il modello `claude-opus-5-5` e dispone di:

- **strumenti di calcolo** (`calcola_…`): i conti li esegue il codice, non il modello, e il risultato compare in una scheda dentro la risposta;
- **ricerca e lettura sul web** limitate ai domini delle fonti del profilo, per verificare soglie, gradi di raccomandazione e novità. Si disattiva con `RICERCA_WEB=off`;
- **modello di riserva** lato server se un filtro di sicurezza rifiuta la richiesta (`FALLBACK=off` per disattivarlo).

La conversazione è conservata solo nella memoria del server, per al massimo due ore dall'ultimo messaggio, e viene cancellata con «Nuova conversazione».

### Calcolatori

| Calcolatore | Operatori | Pazienti |
|---|:-:|:-:|
| Indice di massa corporea | ✓ | ✓ |
| Conversione della glicemia (mg/dL ↔ mmol/L) | ✓ | ✓ |
| HbA1c (% ↔ mmol/mol) e glicemia media stimata | ✓ | ✓ |
| Carboidrati di una porzione | ✓ | ✓ |
| Rischio di diabete tipo 2 (FINDRISC) | ✓ | ✓ |
| eGFR CKD-EPI 2021 e rischio KDIGO | ✓ | |
| GMI e coefficiente di variazione (CGM) | ✓ | |
| Rapporto insulina/carboidrati, fattore di correzione, bolo | ✓ | |
| Colesterolo LDL (Friedewald) | ✓ | |
| HOMA-IR | ✓ | |

Per aggiungere un calcolatore basta una nuova voce in `CALCOLATORI`: modulo, validazione e strumento per l'assistente ne derivano automaticamente.

## Test

```bash
npm test
```

I test coprono le formule (con valori di riferimento), la validazione, la separazione dei profili e il ciclo di conversazione con un client simulato.

## Limiti e uso responsabile

- DiabetiChat è un prototipo informativo: **non è un dispositivo medico**, non formula diagnosi né prescrizioni e non sostituisce i professionisti sanitari. L'interfaccia lo dichiara, insieme al fatto che si sta parlando con un'IA (art. 50 dell'AI Act).
- Le risposte del modello possono contenere errori. Prima di un uso con persone reali servono una **validazione clinica** dei contenuti e dei calcolatori, una valutazione della qualificazione come dispositivo medico (MDCG 2019-11 rev.1) e una valutazione d'impatto sulla protezione dei dati.
- I messaggi sono inviati all'API di Anthropic: non vanno inseriti dati che identifichino una persona.
- Alcune fonti sono protette da diritto d'autore: l'applicazione le cita e vi rimanda, senza riprodurle.
- Le regole del 500 e del 1800 per l'insulina sono stime empiriche di partenza, riservate alla sezione per operatori.
