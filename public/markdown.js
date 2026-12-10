// Piccolo interprete Markdown che costruisce nodi DOM (mai innerHTML):
// il testo del modello non può quindi iniettare codice nella pagina.

const el = (tag, figli = [], attributi = {}) => {
  const nodo = document.createElement(tag);
  for (const [k, v] of Object.entries(attributi)) nodo.setAttribute(k, v);
  for (const figlio of [].concat(figli)) nodo.append(figlio);
  return nodo;
};

const collegamento = (url, contenuto) =>
  el("a", contenuto, { href: url, target: "_blank", rel: "noopener noreferrer" });

const REGOLE = [
  [/^`([^`]+)`/, (m) => el("code", m[1])],
  [/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/, (m) => collegamento(m[2], inLinea(m[1]))],
  [/^\*\*([^*]+(?:\*(?!\*)[^*]*)*)\*\*/, (m) => el("strong", inLinea(m[1]))],
  [/^\*([^*\s][^*]*)\*/, (m) => el("em", inLinea(m[1]))],
  [/^_([^_\s][^_]*)_(?![\p{L}\p{N}])/u, (m) => el("em", inLinea(m[1]))],
  [/^https?:\/\/[^\s<>()]+[^\s<>().,;:!?]/, (m) => collegamento(m[0], m[0])],
];

function inLinea(testo) {
  const nodi = [];
  let buffer = "";
  let i = 0;
  while (i < testo.length) {
    const resto = testo.slice(i);
    let trovato = false;
    if ("`[*_h".includes(resto[0])) {
      for (const [regola, crea] of REGOLE) {
        const m = regola.exec(resto);
        if (!m) continue;
        if (resto[0] === "_" && /[\p{L}\p{N}]$/u.test(buffer)) continue;
        if (buffer) nodi.push(buffer);
        buffer = "";
        nodi.push(crea(m));
        i += m[0].length;
        trovato = true;
        break;
      }
    }
    if (!trovato) {
      buffer += testo[i];
      i++;
    }
  }
  if (buffer) nodi.push(buffer);
  return nodi;
}

const celle = (riga) =>
  riga
    .trim()
    .replace(/^\||\|$/g, "")
    .split("|")
    .map((c) => c.trim());

const SEPARATORE_TABELLA = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/;
const VOCE = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;

export function rendiMarkdown(testo) {
  const frammento = document.createDocumentFragment();
  const righe = testo.replace(/\r/g, "").split("\n");
  let i = 0;

  while (i < righe.length) {
    const riga = righe[i];

    if (!riga.trim()) {
      i++;
      continue;
    }

    const titolo = /^(#{1,6})\s+(.*)$/.exec(riga);
    if (titolo) {
      const livello = Math.min(titolo[1].length + 2, 6);
      frammento.append(el(`h${livello}`, inLinea(titolo[2].replace(/\s+#+\s*$/, ""))));
      i++;
      continue;
    }

    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(riga)) {
      frammento.append(el("hr"));
      i++;
      continue;
    }

    if (riga.includes("|") && i + 1 < righe.length && SEPARATORE_TABELLA.test(righe[i + 1])) {
      const testata = el("tr", celle(riga).map((c) => el("th", inLinea(c))));
      const corpo = el("tbody");
      i += 2;
      while (i < righe.length && righe[i].includes("|") && righe[i].trim()) {
        corpo.append(el("tr", celle(righe[i]).map((c) => el("td", inLinea(c)))));
        i++;
      }
      frammento.append(el("div", el("table", [el("thead", testata), corpo]), { class: "tabella" }));
      continue;
    }

    if (/^\s*>/.test(riga)) {
      const contenuto = [];
      while (i < righe.length && /^\s*>/.test(righe[i])) {
        contenuto.push(righe[i].replace(/^\s*>\s?/, ""));
        i++;
      }
      frammento.append(el("blockquote", rendiMarkdown(contenuto.join("\n"))));
      continue;
    }

    if (VOCE.test(riga)) {
      // Pila di liste annidate in base al rientro.
      const pila = [];
      while (i < righe.length) {
        const m = VOCE.exec(righe[i]);
        if (!m) {
          // Riga di continuazione di una voce (rientrata e non vuota).
          if (righe[i].trim() && /^\s+/.test(righe[i]) && pila.length) {
            pila.at(-1).ultima.append(" ", ...inLinea(righe[i].trim()));
            i++;
            continue;
          }
          // Una riga vuota seguita da un'altra voce non interrompe la lista.
          if (!righe[i].trim() && i + 1 < righe.length && VOCE.test(righe[i + 1])) {
            i++;
            continue;
          }
          break;
        }
        const rientro = m[1].length;
        const ordinata = /\d/.test(m[2]);
        while (pila.length && rientro < pila.at(-1).rientro) pila.pop();
        if (!pila.length || rientro > pila.at(-1).rientro) {
          const lista = el(ordinata ? "ol" : "ul");
          if (pila.length) pila.at(-1).ultima.append(lista);
          else frammento.append(lista);
          pila.push({ rientro, lista, ultima: null });
        }
        const voce = el("li", inLinea(m[3]));
        pila.at(-1).lista.append(voce);
        pila.at(-1).ultima = voce;
        i++;
      }
      continue;
    }

    const paragrafo = [];
    while (
      i < righe.length &&
      righe[i].trim() &&
      !/^(#{1,6})\s/.test(righe[i]) &&
      !/^\s*>/.test(righe[i]) &&
      !VOCE.test(righe[i]) &&
      !(righe[i].includes("|") && i + 1 < righe.length && SEPARATORE_TABELLA.test(righe[i + 1]))
    ) {
      paragrafo.push(righe[i].trim());
      i++;
    }
    const p = el("p");
    paragrafo.forEach((r, n) => {
      if (n) p.append(el("br"));
      p.append(...inLinea(r));
    });
    frammento.append(p);
  }
  return frammento;
}
