import Anthropic from "@anthropic-ai/sdk";
import { calcolatoriPerProfilo, esegui, schemaStrumento } from "../public/condiviso/calcolatori.js";
import { dominiPerProfilo } from "../public/condiviso/fonti.js";
import { promptDiSistema } from "./prompt.js";

export const PROFILI = ["operatori", "pazienti"];

const DURATA_SESSIONE_MS = 2 * 60 * 60 * 1000;
const MAX_SCAMBI = 40;
const MAX_ITERAZIONI = 8;

export class ErroreChat extends Error {
  constructor(messaggio, stato = 400) {
    super(messaggio);
    this.stato = stato;
  }
}

function strumentiPerProfilo(profilo, ricercaWeb) {
  const strumenti = calcolatoriPerProfilo(profilo).map((c) => ({
    ...schemaStrumento(c),
    // Gli argomenti arrivano man mano: la validazione la fa esegui().
    eager_input_streaming: true,
  }));
  if (ricercaWeb) {
    const domini = dominiPerProfilo(profilo);
    strumenti.push(
      { type: "web_search_20260318", name: "web_search", max_uses: 4, allowed_domains: domini },
      { type: "web_fetch_20260318", name: "web_fetch", max_uses: 3, allowed_domains: domini, max_content_tokens: 20000 },
    );
  }
  return strumenti;
}

function citazioniWeb(contenuto) {
  const viste = new Map();
  for (const blocco of contenuto) {
    if (blocco.type !== "text" || !blocco.citations) continue;
    for (const c of blocco.citations) {
      if (c.url && !viste.has(c.url)) viste.set(c.url, { url: c.url, titolo: c.title || c.url });
    }
  }
  return [...viste.values()];
}

// L'SDK non trova né chiave né profilo di accesso: errore locale, non dell'API.
const senzaCredenziali = (errore) => errore?.name === "CredentialsError";

function messaggioPerErroreApi(errore) {
  if (
    senzaCredenziali(errore) ||
    errore instanceof Anthropic.AuthenticationError ||
    errore instanceof Anthropic.PermissionDeniedError
  ) {
    return "Il servizio non è configurato correttamente: credenziali dell'API mancanti o non valide.";
  }
  if (errore instanceof Anthropic.RateLimitError) {
    return "Il servizio è molto richiesto in questo momento. Riprova tra qualche istante.";
  }
  if (errore instanceof Anthropic.BadRequestError) {
    return "La richiesta non è stata accettata dal modello. Avvia una nuova conversazione e riprova.";
  }
  if (errore instanceof Anthropic.APIConnectionError) {
    return "Non riesco a raggiungere il servizio di intelligenza artificiale. Controlla la connessione e riprova.";
  }
  if (errore instanceof Anthropic.APIError) {
    return "Il servizio di intelligenza artificiale ha avuto un problema temporaneo. Riprova tra poco.";
  }
  return "Si è verificato un errore imprevisto. Riprova.";
}

/**
 * Crea il gestore della conversazione.
 * Le conversazioni restano in memoria sul server (mai su disco) e vengono
 * conservate integralmente: i blocchi restituiti dal modello vanno rinviati
 * senza modifiche, quindi il browser non ne tiene una copia propria.
 */
export function creaChat({
  client = new Anthropic(),
  modello = "claude-opus-5-5",
  sforzo = "high",
  ricercaWeb = true,
  fallback = true,
} = {}) {
  const sessioni = new Map();

  function pulisci() {
    const limite = Date.now() - DURATA_SESSIONE_MS;
    for (const [id, s] of sessioni) if (s.ultimoUso < limite) sessioni.delete(id);
  }

  function sessione(id, profilo) {
    pulisci();
    let s = sessioni.get(id);
    if (!s || s.profilo !== profilo) {
      s = { profilo, messaggi: [], scambi: 0, occupata: false, ultimoUso: Date.now() };
      sessioni.set(id, s);
    }
    s.ultimoUso = Date.now();
    return s;
  }

  function parametri(s) {
    const p = {
      model: modello,
      max_tokens: 16000,
      output_config: { effort: sforzo },
      cache_control: { type: "ephemeral" },
      system: promptDiSistema(s.profilo),
      tools: strumentiPerProfilo(s.profilo, ricercaWeb),
      messages: s.messaggi,
    };
    if (fallback) {
      // Se un filtro di sicurezza rifiuta la richiesta, l'API la ripete su un modello di riserva.
      p.betas = ["server-side-fallback-2026-07-01"];
      p.fallbacks = "default";
    }
    return p;
  }

  /**
   * Elabora un messaggio dell'utente e trasmette la risposta con `invia(evento)`.
   * Eventi: stato, testo, calcolo, fonti, fine, errore.
   */
  async function rispondi({ idSessione, profilo, testo, invia, segnale }) {
    if (!PROFILI.includes(profilo)) throw new ErroreChat("Profilo non valido.");
    const s = sessione(idSessione, profilo);
    if (s.occupata) throw new ErroreChat("Sto ancora rispondendo al messaggio precedente.", 409);
    if (s.scambi >= MAX_SCAMBI) {
      throw new ErroreChat("Questa conversazione è diventata molto lunga: avviane una nuova per continuare.", 409);
    }

    s.occupata = true;
    const inizio = s.messaggi.length;
    s.messaggi.push({ role: "user", content: testo });
    const fonti = new Map();

    try {
      let tentativi = 0;
      for (let giro = 0; giro < MAX_ITERAZIONI; giro++) {
        const flusso = client.beta.messages.stream(parametri(s), { signal: segnale });
        let messaggio;
        let testoInviato = false;
        try {
          for await (const evento of flusso) {
            if (evento.type === "content_block_start") {
              const blocco = evento.content_block;
              if (blocco.type === "server_tool_use") {
                invia({ tipo: "stato", testo: blocco.name === "web_fetch" ? "Sto leggendo il documento…" : "Sto consultando le fonti…" });
              } else if (blocco.type === "tool_use") {
                invia({ tipo: "stato", testo: "Sto eseguendo il calcolo…" });
              }
            } else if (evento.type === "content_block_delta" && evento.delta.type === "text_delta") {
              testoInviato = true;
              invia({ tipo: "testo", delta: evento.delta.text });
            }
          }
          messaggio = await flusso.finalMessage();
          tentativi = 0;
        } catch (errore) {
          // Argomenti di uno strumento non interpretabili o connessione caduta:
          // si ripete il turno, purché non sia già arrivato testo all'utente.
          if (errore instanceof Anthropic.APIError || senzaCredenziali(errore) || segnale?.aborted || testoInviato || tentativi++ >= 2) throw errore;
          giro--;
          continue;
        }

        for (const c of citazioniWeb(messaggio.content)) fonti.set(c.url, c);

        if (messaggio.stop_reason === "refusal") {
          s.messaggi.length = inizio;
          invia({
            tipo: "errore",
            testo: "Non posso rispondere a questa richiesta. Prova a riformularla restando sul tema del diabete.",
          });
          return;
        }

        s.messaggi.push({ role: "assistant", content: messaggio.content });

        // Uno strumento lato server ha raggiunto il limite di passi: si rinvia per proseguire.
        if (messaggio.stop_reason === "pause_turn") continue;

        const chiamate = messaggio.content.filter((b) => b.type === "tool_use");
        if (messaggio.stop_reason !== "tool_use" || chiamate.length === 0) {
          if (messaggio.stop_reason === "max_tokens") {
            invia({ tipo: "testo", delta: "\n\n*La risposta è stata interrotta perché troppo lunga: chiedimi di continuare.*" });
          }
          break;
        }

        const risultati = chiamate.map((chiamata) => {
          const id = chiamata.name.replace(/^calcola_/, "");
          const disponibile = calcolatoriPerProfilo(profilo).some((c) => c.id === id);
          const esito = disponibile ? esegui(id, chiamata.input) : { ok: false, errori: ["Strumento non disponibile."] };
          if (esito.ok) invia({ tipo: "calcolo", id, dati: chiamata.input, risultato: esito.risultato });
          return {
            type: "tool_result",
            tool_use_id: chiamata.id,
            is_error: !esito.ok,
            content: JSON.stringify(esito.ok ? esito.risultato : { errori: esito.errori }),
          };
        });
        s.messaggi.push({ role: "user", content: risultati });
      }

      // Se il ciclo si è fermato su una chiamata a strumento, la cronologia non è coerente: si annulla il turno.
      const ultimo = s.messaggi.at(-1);
      if (ultimo.role !== "assistant" || ultimo.content.some((b) => b.type === "tool_use")) {
        s.messaggi.length = inizio;
        invia({ tipo: "errore", testo: "Non sono riuscito a completare la risposta. Riprova con una domanda più circoscritta." });
        return;
      }

      s.scambi++;
      if (fonti.size) invia({ tipo: "fonti", elenco: [...fonti.values()] });
      invia({ tipo: "fine" });
    } catch (errore) {
      s.messaggi.length = inizio;
      if (segnale?.aborted) return;
      console.error("[chat]", errore);
      invia({ tipo: "errore", testo: messaggioPerErroreApi(errore) });
    } finally {
      s.occupata = false;
      s.ultimoUso = Date.now();
    }
  }

  function dimentica(idSessione) {
    sessioni.delete(idSessione);
  }

  return { rispondi, dimentica };
}
