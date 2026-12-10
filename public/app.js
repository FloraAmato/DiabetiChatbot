import { calcolatoriPerProfilo, esegui, trovaCalcolatore } from "/condiviso/calcolatori.js";
import { DATA_VERIFICA_FONTI, FONTI, GRUPPI, fontiPerProfilo } from "/condiviso/fonti.js";
import { rendiMarkdown } from "/markdown.js";

// ---------- Utilità DOM ----------

function h(tag, attributi = {}, ...figli) {
  const nodo = document.createElement(tag);
  for (const [chiave, valore] of Object.entries(attributi)) {
    if (valore === false || valore === null || valore === undefined) continue;
    if (chiave.startsWith("on")) nodo.addEventListener(chiave.slice(2), valore);
    else if (chiave === "class") nodo.className = valore;
    else nodo.setAttribute(chiave, valore === true ? "" : valore);
  }
  nodo.append(...figli.flat().filter((f) => f !== null && f !== undefined && f !== false));
  return nodo;
}

// Icone: tracciati statici definiti qui, mai contenuto esterno.
const TRACCIATI = {
  chat: '<path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 4v-4A2.5 2.5 0 0 1 4 13.5v-7Z"/>',
  calcolo: '<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M8.5 7.5h7M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01"/>',
  libro: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5v-15Z"/><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20v3H6.5A2.5 2.5 0 0 1 4 20.5ZM8.5 7.5h7"/>',
  invia: '<path d="M5 12h13M12.5 6l6 6-6 6"/>',
  nuovo: '<path d="M12 5v14M5 12h14"/>',
  scambia: '<path d="M7 7h12l-3-3M17 17H5l3 3"/>',
  stetoscopio: '<path d="M6 3v6a4 4 0 0 0 8 0V3M10 13v2a5 5 0 0 0 10 0v-2"/><circle cx="20" cy="11" r="2"/><path d="M5 3h2M13 3h2"/>',
  persone: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.700 6 6"/><circle cx="17" cy="9" r="2.4"/><path d="M16 14.200c2.800.200 5 2.500 5 5.300"/>',
  bilancia: '<path d="M12 4v16M6 20h12M5 8h14M5 8l-2.500 6a3 3 0 0 0 5 0L5 8ZM19 8l-2.500 6a3 3 0 0 0 5 0L19 8Z"/>',
  goccia: '<path d="M12 3c3.500 4.500 6 7.700 6 11a6 6 0 0 1-12 0c0-3.300 2.500-6.500 6-11Z"/>',
  provetta: '<path d="M9 3h6M10 3v6.500L5.500 18a2 2 0 0 0 1.800 3h9.400a2 2 0 0 0 1.800-3L14 9.500V3M8 15h8"/>',
  piatto: '<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="4"/>',
  scudo: '<path d="M12 3l7 3v5.500c0 4.300-2.900 7.700-7 9.500-4.100-1.800-7-5.200-7-9.500V6l7-3Z"/><path d="M9 12l2.200 2.200L15 10.400"/>',
  rene: '<path d="M9 4c-3 0-5 2.700-5 6.500S6 20 9.500 20c2 0 3-1.300 3-3 0-1.500-.800-2-.800-3.500S13 11 13 8.500 11.500 4 9 4Z"/><path d="M15.500 7c2.500.500 4.500 3 4.500 6.500 0 3-1.500 5.500-4 6.300"/>',
  onda: '<path d="M3 12c2.500-6 4.500-6 6 0s3.500 6 6 0 3.500-6 6 0"/>',
  siringa: '<path d="M17 3l4 4M19 5l-3 3M6 18l-3 3M14.500 5.500l4 4-9 9H5.500v-4l9-9ZM9 11l2 2M11.500 8.500l2 2"/>',
  cuore: '<path d="M12 20s-7.500-4.500-7.500-10A4.300 4.300 0 0 1 12 7.300 4.300 4.300 0 0 1 19.500 10c0 5.500-7.500 10-7.500 10Z"/>',
  grafico: '<path d="M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-6"/>',
  esterno: '<path d="M14 4h6v6M20 4l-9 9M18 14v4.500a1.500 1.500 0 0 1-1.500 1.500h-11A1.500 1.500 0 0 1 4 18.500v-11A1.500 1.500 0 0 1 5.500 6H10"/>',
  avviso: '<path d="M12 4l9 16H3l9-16ZM12 10v4.500M12 17.500h.01"/>',
  scintilla: '<path d="M12 3l1.800 5.200L19 10l-5.200 1.800L12 17l-1.800-5.200L5 10l5.200-1.800L12 3ZM19 16l.700 2.300L22 19l-2.300.700L19 22l-.700-2.300L16 19l2.300-.700L19 16Z"/>',
};

function icona(nome, dimensione = 20) {
  const modello = document.createElement("template");
  modello.innerHTML = `<svg class="ic" viewBox="0 0 24 24" width="${dimensione}" height="${dimensione}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TRACCIATI[nome] || ""}</svg>`;
  return modello.content.firstChild;
}

const formatoNumero = new Intl.NumberFormat("it-IT", { maximumFractionDigits: 2 });
const formatta = (v) => (typeof v === "number" ? formatoNumero.format(v) : v);

// ---------- Contenuti delle due sezioni ----------

const PROFILI = {
  operatori: {
    nome: "Operatori sanitari",
    breve: "Area professionale",
    icona: "stetoscopio",
    saluto: "Buon lavoro. Su cosa posso aiutarti?",
    descrizione:
      "Linee guida italiane e internazionali, criteri prescrittivi, obiettivi terapeutici e calcolo dei parametri clinici, con le fonti citate.",
    segnaposto: "Scrivi un quesito clinico…",
    suggerimenti: [
      ["Terapia", "Quale farmaco aggiungere alla metformina in un paziente con diabete tipo 2 e scompenso cardiaco secondo le linee guida SID-AMD?"],
      ["Nota AIFA 100", "Che cosa prevede l'aggiornamento 2025 della Nota AIFA 100 per la prescrizione di GLP-1 RA e doppi agonisti?"],
      ["Tecnologie", "Quali sono le raccomandazioni 2024 sul monitoraggio in continuo del glucosio nel diabete tipo 1?"],
      ["Calcolo", "Calcola eGFR e rischio KDIGO: donna di 68 anni, creatinina 1,3 mg/dL, ACR 120 mg/g."],
      ["Reparto", "Come gestire l'iperglicemia in un paziente ricoverato in area non critica che non si alimenta?"],
      ["Rene", "Che cosa raccomanda KDIGO 2022 per la terapia del diabete con eGFR tra 30 e 44?"],
    ],
    piede:
      "Supporto informativo per professionisti: non sostituisce il giudizio clinico. Non inserire dati che identifichino un paziente.",
  },
  pazienti: {
    nome: "Pazienti e familiari",
    breve: "Area per tutti",
    icona: "persone",
    saluto: "Ciao! Che cosa vorresti sapere sul diabete?",
    descrizione:
      "Risposte chiare su alimentazione, attività fisica, controlli, ipoglicemia, scuola e diritti, da fonti istituzionali.",
    segnaposto: "Scrivi la tua domanda…",
    suggerimenti: [
      ["Capire", "Che differenza c'è tra diabete di tipo 1 e di tipo 2?"],
      ["A tavola", "Posso mangiare la pasta e la frutta se ho il diabete?"],
      ["Ipoglicemia", "Come riconosco un'ipoglicemia e che cosa devo fare?"],
      ["Esami", "Che cos'è l'emoglobina glicata e ogni quanto va controllata?"],
      ["Scuola", "Mio figlio ha il diabete tipo 1: come viene seguito a scuola?"],
      ["Prevenzione", "Ho un genitore con il diabete: come posso ridurre il mio rischio?"],
    ],
    piede:
      "Le risposte sono informazioni generali e non sostituiscono il medico. In caso di emergenza chiama il 112.",
  },
};

const AUTORI = ["Dott. Maria Masulli", "Dott. Ludgarda Bozzetto", "Dott. Flora Amato"];

// ---------- Stato ----------

const stato = {};
for (const profilo of Object.keys(PROFILI)) {
  stato[profilo] = { sessione: crypto.randomUUID(), scheda: "chat", vista: null, inCorso: null };
}

const app = document.getElementById("app");

// ---------- Pagina iniziale ----------

function vistaHome() {
  const scheda = (profilo, punti) => {
    const p = PROFILI[profilo];
    return h(
      "a",
      { class: `ingresso ingresso-${profilo}`, href: `#/${profilo}` },
      h("span", { class: "ingresso-icona" }, icona(p.icona, 30)),
      h("span", { class: "ingresso-sopra" }, p.breve),
      h("h2", {}, p.nome),
      h("p", {}, p.descrizione),
      h("ul", {}, punti.map((t) => h("li", {}, t))),
      h("span", { class: "ingresso-vai" }, "Entra", icona("invia", 18)),
    );
  };

  return h(
    "div",
    { class: "home" },
    h("div", { class: "sfondo", "aria-hidden": "true" }, h("span", {}), h("span", {}), h("span", {})),
    h(
      "section",
      { class: "eroe" },
      h("p", { class: "sovratitolo" }, icona("scintilla", 16), "Assistente basato su intelligenza artificiale"),
      h("h1", {}, "Chiedi informazioni sul diabete"),
      h(
        "p",
        { class: "sottotitolo" },
        "Linee guida aggiornate, informazioni affidabili e calcolo dei parametri. Scegli la sezione adatta a te.",
      ),
    ),
    h(
      "section",
      { class: "ingressi", "aria-label": "Scegli la sezione" },
      scheda("operatori", ["Linee guida SID-AMD, ADA 2026, ESC, KDIGO, ISPAD", "Nota AIFA 100 e documenti di indirizzo", "eGFR, GMI, bolo, LDL, HOMA-IR"]),
      scheda("pazienti", ["Linguaggio semplice, senza tecnicismi", "Alimentazione, controlli, ipoglicemia, scuola", "IMC, glicata, carboidrati, rischio FINDRISC"]),
    ),
    h(
      "section",
      { class: "pregi" },
      h("div", {}, icona("libro", 22), h("h3", {}, "Fonti dichiarate"), h("p", {}, `${FONTI.filter((x) => !x.gruppo.startsWith("C")).length} documenti selezionati, elenco verificato il ${DATA_VERIFICA_FONTI}.`)),
      h("div", {}, icona("calcolo", 22), h("h3", {}, "Calcoli trasparenti"), h("p", {}, "Ogni risultato riporta formula, riferimento bibliografico e limiti d'uso.")),
      h("div", {}, icona("scudo", 22), h("h3", {}, "Uso responsabile"), h("p", {}, "Un supporto informativo: non è un dispositivo medico e non sostituisce i professionisti.")),
    ),
    h("footer", { class: "autori" }, h("span", {}, "Realizzato da"), AUTORI.map((nome) => h("strong", {}, nome))),
  );
}

// ---------- Sezione (operatori o pazienti) ----------

function vistaSezione(profilo) {
  const p = PROFILI[profilo];
  const s = stato[profilo];
  if (s.vista) return s.vista;

  const pannelli = { chat: pannelloChat(profilo), calcolatori: pannelloCalcolatori(profilo), fonti: pannelloFonti(profilo) };
  const voci = [
    ["chat", "Assistente", "chat"],
    ["calcolatori", "Calcolatori", "calcolo"],
    ["fonti", "Fonti", "libro"],
  ];
  const bottoni = {};

  const mostra = (scheda) => {
    s.scheda = scheda;
    for (const [id, pannello] of Object.entries(pannelli)) {
      pannello.hidden = id !== scheda;
      bottoni[id].setAttribute("aria-selected", String(id === scheda));
    }
  };
  s.mostra = mostra;

  s.vista = h(
    "div",
    { class: "sezione" },
    h(
      "aside",
      { class: "laterale" },
      h("div", { class: "profilo" }, h("span", { class: "profilo-icona" }, icona(p.icona, 22)), h("div", {}, h("small", {}, p.breve), h("strong", {}, p.nome))),
      h(
        "nav",
        { class: "schede", role: "tablist", "aria-label": "Strumenti della sezione" },
        voci.map(([id, testo, ic]) => (bottoni[id] = h("button", { type: "button", role: "tab", onclick: () => mostra(id) }, icona(ic), h("span", {}, testo)))),
      ),
      h(
        "div",
        { class: "laterale-fondo" },
        h("button", { class: "bottone pieno", type: "button", onclick: () => nuovaConversazione(profilo) }, icona("nuovo", 18), "Nuova conversazione"),
        h("a", { class: "bottone tenue", href: `#/${profilo === "operatori" ? "pazienti" : "operatori"}` }, icona("scambia", 18), `Vai a ${PROFILI[profilo === "operatori" ? "pazienti" : "operatori"].nome.toLowerCase()}`),
      ),
    ),
    h("div", { class: "contenuto" }, Object.values(pannelli)),
  );
  mostra(s.scheda);
  return s.vista;
}

// ---------- Chat ----------

function pannelloChat(profilo) {
  const p = PROFILI[profilo];
  const s = stato[profilo];

  const benvenuto = h(
    "div",
    { class: "benvenuto" },
    h("span", { class: "benvenuto-icona" }, icona(p.icona, 30)),
    h("h1", {}, p.saluto),
    h("p", {}, p.descrizione),
    h(
      "div",
      { class: "suggerimenti" },
      p.suggerimenti.map(([tema, domanda]) =>
        h("button", { type: "button", class: "suggerimento", onclick: () => invia(profilo, domanda) }, h("small", {}, tema), h("span", {}, domanda)),
      ),
    ),
  );

  const messaggi = h("div", { class: "messaggi", role: "log", "aria-live": "polite", "aria-label": "Conversazione" }, benvenuto);
  const campo = h("textarea", { rows: "1", placeholder: p.segnaposto, maxlength: "4000", "aria-label": "Il tuo messaggio" });
  const bottone = h("button", { class: "invia", type: "submit", "aria-label": "Invia" }, icona("invia", 20));

  const adatta = () => {
    campo.style.height = "auto";
    campo.style.height = `${Math.min(campo.scrollHeight, 180)}px`;
  };
  campo.addEventListener("input", adatta);
  campo.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      modulo.requestSubmit();
    }
  });

  const modulo = h(
    "form",
    {
      class: "scrivi",
      onsubmit: (e) => {
        e.preventDefault();
        if (s.inCorso) {
          s.inCorso.abort();
          return;
        }
        const testo = campo.value.trim();
        if (!testo) return;
        campo.value = "";
        adatta();
        invia(profilo, testo);
      },
    },
    campo,
    bottone,
  );

  Object.assign(s, { messaggi, benvenuto, campo, bottone });

  return h(
    "section",
    { class: "pannello pannello-chat", role: "tabpanel" },
    messaggi,
    h("div", { class: "piede-chat" }, modulo, h("p", { class: "avvertenza" }, icona("avviso", 14), p.piede)),
  );
}

function scorriInFondo(s, forzato = false) {
  const m = s.messaggi;
  if (forzato || m.scrollHeight - m.scrollTop - m.clientHeight < 160) m.scrollTop = m.scrollHeight;
}

function schedaCalcolo(evento) {
  const calcolatore = trovaCalcolatore(evento.id);
  return h(
    "div",
    { class: "calcolo-in-chat" },
    h("div", { class: "calcolo-testa" }, icona(calcolatore?.icona || "calcolo", 18), h("strong", {}, calcolatore?.titolo || "Calcolo")),
    vistaRisultato(evento.risultato, true),
  );
}

function impostaInCorso(s, controllo) {
  s.inCorso = controllo;
  s.bottone.classList.toggle("ferma", Boolean(controllo));
  s.bottone.setAttribute("aria-label", controllo ? "Interrompi la risposta" : "Invia");
  s.bottone.replaceChildren(controllo ? h("span", { class: "quadrato" }) : icona("invia", 20));
}

async function invia(profilo, testo) {
  const s = stato[profilo];
  if (s.inCorso) return;
  s.benvenuto.hidden = true;

  s.messaggi.append(h("div", { class: "messaggio utente" }, h("div", { class: "fumetto" }, testo)));
  const corpo = h("div", { class: "testo" });
  const statoRiga = h("div", { class: "stato-riga" }, h("span", { class: "puntini" }, h("i"), h("i"), h("i")), h("span", {}, "Sto pensando…"));
  const fumetto = h("div", { class: "fumetto" }, statoRiga, corpo);
  s.messaggi.append(h("div", { class: "messaggio assistente" }, h("span", { class: "avatar" }, icona("goccia", 18)), fumetto));
  scorriInFondo(s, true);

  const controllo = new AbortController();
  impostaInCorso(s, controllo);

  let accumulato = "";
  let daDisegnare = false;
  const disegna = () => {
    daDisegnare = false;
    corpo.replaceChildren(rendiMarkdown(accumulato));
    scorriInFondo(s);
  };
  const errore = (messaggio) => {
    statoRiga.remove();
    fumetto.append(h("p", { class: "errore" }, icona("avviso", 16), messaggio));
    scorriInFondo(s);
  };

  const gestisci = (evento) => {
    if (evento.tipo === "stato") {
      statoRiga.hidden = false;
      statoRiga.lastChild.textContent = evento.testo;
    } else if (evento.tipo === "testo") {
      statoRiga.hidden = true;
      accumulato += evento.delta;
      if (!daDisegnare) {
        daDisegnare = true;
        requestAnimationFrame(disegna);
      }
    } else if (evento.tipo === "calcolo") {
      fumetto.insertBefore(schedaCalcolo(evento), corpo);
    } else if (evento.tipo === "fonti") {
      fumetto.append(
        h(
          "details",
          { class: "consultate" },
          h("summary", {}, `Pagine consultate (${evento.elenco.length})`),
          h("ul", {}, evento.elenco.map((f) => h("li", {}, h("a", { href: f.url, target: "_blank", rel: "noopener noreferrer" }, f.titolo)))),
        ),
      );
    } else if (evento.tipo === "errore") {
      errore(evento.testo);
    } else if (evento.tipo === "fine") {
      statoRiga.remove();
    }
  };

  try {
    const risposta = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessione: s.sessione, profilo, messaggio: testo }),
      signal: controllo.signal,
    });
    if (!risposta.ok || !risposta.body) {
      const dati = await risposta.json().catch(() => ({}));
      throw new Error(dati.errore || "Il servizio non è disponibile. Riprova tra poco.");
    }
    const lettore = risposta.body.pipeThrough(new TextDecoderStream()).getReader();
    let coda = "";
    for (;;) {
      const { value, done } = await lettore.read();
      if (done) break;
      coda += value;
      let fine;
      while ((fine = coda.indexOf("\n\n")) !== -1) {
        const blocco = coda.slice(0, fine);
        coda = coda.slice(fine + 2);
        if (blocco.startsWith("data: ")) gestisci(JSON.parse(blocco.slice(6)));
      }
    }
    statoRiga.remove();
  } catch (e) {
    if (controllo.signal.aborted) {
      statoRiga.remove();
      fumetto.append(h("p", { class: "nota-interrotta" }, "Risposta interrotta."));
    } else {
      errore(e instanceof TypeError ? "Connessione al server non riuscita. Controlla la rete e riprova." : e.message);
    }
  } finally {
    if (daDisegnare || accumulato) disegna();
    impostaInCorso(s, null);
    if (matchMedia("(pointer: fine)").matches) s.campo.focus();
  }
}

function nuovaConversazione(profilo) {
  const s = stato[profilo];
  s.inCorso?.abort();
  fetch(`/api/sessione?id=${encodeURIComponent(s.sessione)}`, { method: "DELETE" }).catch(() => {});
  s.sessione = crypto.randomUUID();
  s.messaggi.replaceChildren(s.benvenuto);
  s.benvenuto.hidden = false;
  s.mostra("chat");
  s.campo.focus();
}

// ---------- Calcolatori ----------

function vistaRisultato(risultato, compatto = false) {
  return h(
    "div",
    { class: `risultato livello-${risultato.esito.livello}` },
    h(
      "dl",
      {},
      risultato.righe.map((r) => h("div", {}, h("dt", {}, r.etichetta), h("dd", {}, h("strong", {}, formatta(r.valore)), r.unita ? ` ${r.unita}` : ""))),
    ),
    h("p", { class: "esito" }, risultato.esito.testo),
    !compatto && h("p", { class: "nota" }, risultato.nota),
    !compatto && h("p", { class: "riferimento" }, h("span", {}, "Riferimento: "), risultato.fonte),
  );
}

function moduloCalcolatore(calcolatore) {
  const uscita = h("div", { class: "uscita", "aria-live": "polite" });
  const campi = calcolatore.campi.map((campo) => {
    const id = `c-${calcolatore.id}-${campo.id}`;
    const etichetta = h("label", { for: id }, campo.etichetta, campo.facoltativo && h("small", {}, " (facoltativo)"));
    if (campo.tipo === "numero") {
      return h(
        "div",
        { class: "campo" },
        etichetta,
        h(
          "div",
          { class: "campo-numero" },
          h("input", { id, name: campo.id, type: "number", inputmode: "decimal", step: "any", min: campo.min, max: campo.max, required: !campo.facoltativo, placeholder: `${campo.min}-${campo.max}` }),
          campo.unita && h("span", {}, campo.unita),
        ),
      );
    }
    return h(
      "div",
      { class: "campo" },
      etichetta,
      h("select", { id, name: campo.id, required: true }, h("option", { value: "" }, "Scegli…"), campo.opzioni.map((o) => h("option", { value: o.valore }, o.testo))),
    );
  });

  return h(
    "form",
    {
      class: "modulo-calcolo",
      novalidate: true,
      onsubmit: (e) => {
        e.preventDefault();
        const dati = Object.fromEntries(new FormData(e.currentTarget));
        const esito = esegui(calcolatore.id, dati);
        uscita.replaceChildren(
          esito.ok ? vistaRisultato(esito.risultato) : h("div", { class: "errori" }, h("ul", {}, esito.errori.map((t) => h("li", {}, t)))),
        );
      },
    },
    h("div", { class: "campi" }, campi),
    h("div", { class: "azioni" }, h("button", { class: "bottone pieno", type: "submit" }, "Calcola"), h("button", { class: "bottone tenue", type: "reset", onclick: () => uscita.replaceChildren() }, "Azzera")),
    uscita,
  );
}

function pannelloCalcolatori(profilo) {
  const elenco = calcolatoriPerProfilo(profilo);
  return h(
    "section",
    { class: "pannello pannello-scorri", role: "tabpanel", hidden: true },
    h(
      "div",
      { class: "intestazione" },
      h("h1", {}, "Calcolatori"),
      h(
        "p",
        {},
        profilo === "operatori"
          ? "Strumenti di calcolo con formula e riferimento bibliografico. I risultati vanno sempre interpretati nel contesto clinico."
          : "Strumenti semplici per capire meglio i propri valori. Non danno diagnosi: parlane con il tuo medico.",
      ),
    ),
    h(
      "div",
      { class: "griglia-calcoli" },
      elenco.map((c) =>
        h(
          "details",
          { class: "calcolatore", name: `calcolatori-${profilo}` },
          h("summary", {}, h("span", { class: "calcolatore-icona" }, icona(c.icona, 22)), h("span", {}, h("strong", {}, c.titolo), h("small", {}, c.sottotitolo))),
          moduloCalcolatore(c),
        ),
      ),
    ),
  );
}

// ---------- Fonti ----------

function schedaFonte(fonte) {
  return h(
    "article",
    { class: "fonte" },
    h(
      "div",
      { class: "fonte-meta" },
      fonte.anno && h("span", { class: "pillola" }, String(fonte.anno)),
      h("span", { class: "pillola" }, fonte.lingua === "en" ? "Inglese" : "Italiano"),
    ),
    h("h3", {}, fonte.titolo),
    h("p", {}, fonte.descrizione),
    fonte.avviso && h("p", { class: "fonte-avviso" }, icona("avviso", 14), fonte.avviso),
    h("div", { class: "fonte-link" }, fonte.link.map((l) => h("a", { href: l.url, target: "_blank", rel: "noopener noreferrer" }, l.etichetta, icona("esterno", 14)))),
  );
}

function pannelloFonti(profilo) {
  const tutte = fontiPerProfilo(profilo);
  const lista = h("div", { class: "fonti" });
  const vuoto = h("p", { class: "vuoto", hidden: true }, "Nessuna fonte corrisponde alla ricerca.");

  const disegna = (filtro = "") => {
    const ago = filtro.trim().toLowerCase();
    const visibili = tutte.filter((x) => !ago || `${x.titolo} ${x.descrizione}`.toLowerCase().includes(ago));
    lista.replaceChildren(
      ...[...new Set(visibili.map((x) => x.gruppo))].map((gruppo) =>
        h("section", {}, h("h2", {}, GRUPPI[gruppo].titolo), h("div", { class: "griglia-fonti" }, visibili.filter((x) => x.gruppo === gruppo).map(schedaFonte))),
      ),
    );
    vuoto.hidden = visibili.length > 0;
  };
  disegna();

  return h(
    "section",
    { class: "pannello pannello-scorri", role: "tabpanel", hidden: true },
    h(
      "div",
      { class: "intestazione" },
      h("h1", {}, "Fonti"),
      h("p", {}, `I documenti su cui si basa l'assistente di questa sezione. Elenco verificato il ${DATA_VERIFICA_FONTI}.`),
      h("input", { type: "search", class: "cerca", placeholder: "Cerca tra le fonti…", "aria-label": "Cerca tra le fonti", oninput: (e) => disegna(e.target.value) }),
    ),
    lista,
    vuoto,
  );
}

// ---------- Finestra «Trasparenza e limiti» ----------

function riempiInfo() {
  const norme = FONTI.filter((x) => x.gruppo.startsWith("C"));
  document.getElementById("info-corpo").append(
    h(
      "ul",
      { class: "punti-info" },
      h("li", {}, h("strong", {}, "Stai parlando con un'intelligenza artificiale. "), "Le risposte sono generate da un modello linguistico (Claude, di Anthropic) e possono contenere errori o omissioni: verifica sempre sulle fonti citate."),
      h("li", {}, h("strong", {}, "Non è un dispositivo medico. "), "DiabetiChat offre informazione e supporto: non formula diagnosi, non prescrive terapie e non sostituisce il medico né il team diabetologico."),
      h("li", {}, h("strong", {}, "La decisione resta alle persone. "), "Per gli operatori è un supporto che non vincola il giudizio clinico; per i pazienti ogni scelta di cura va condivisa con i curanti."),
      h("li", {}, h("strong", {}, "Emergenze. "), "In caso di malessere grave chiama subito il 112 (o il 118)."),
      h("li", {}, h("strong", {}, "Dati personali. "), "Non inserire nome, codice fiscale o altri dati che identifichino te o un paziente. I messaggi sono inviati al fornitore del modello per generare la risposta; il server conserva la conversazione solo in memoria e per il tempo della sessione."),
      h("li", {}, h("strong", {}, "Fonti. "), `Le risposte si basano su un elenco chiuso di documenti, verificato il ${DATA_VERIFICA_FONTI} e consultabile nella scheda «Fonti» di ogni sezione.`),
    ),
    h("h3", {}, "Quadro normativo e metodologico di riferimento"),
    h(
      "ul",
      { class: "norme" },
      norme.map((n) => h("li", {}, h("a", { href: n.link[0].url, target: "_blank", rel: "noopener noreferrer" }, n.titolo), h("span", {}, ` ${n.descrizione}`))),
    ),
  );
}

// ---------- Navigazione ----------

function naviga() {
  const profilo = location.hash.replace(/^#\/?/, "");
  const valido = Object.hasOwn(PROFILI, profilo);
  document.body.dataset.profilo = valido ? profilo : "home";
  document.title = valido ? `${PROFILI[profilo].nome} · DiabetiChat` : "DiabetiChat · L'assistente sul diabete";
  app.replaceChildren(valido ? vistaSezione(profilo) : vistaHome());
  if (valido) scorriInFondo(stato[profilo], true);
  else scrollTo(0, 0);
}

riempiInfo();
document.getElementById("apri-info").addEventListener("click", () => document.getElementById("info").showModal());
document.getElementById("info").addEventListener("click", (e) => {
  if (e.target === e.currentTarget) e.currentTarget.close();
});
addEventListener("hashchange", naviga);
naviga();
