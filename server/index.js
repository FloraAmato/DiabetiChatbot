import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ErroreChat, PROFILI, creaChat } from "./chat.js";

const RADICE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "public");
const PORTA = Number(process.env.PORT) || 3000;
const MAX_CORPO = 16 * 1024;
const MAX_MESSAGGIO = 4000;
const FINESTRA_MS = 5 * 60 * 1000;
const MAX_RICHIESTE = Number(process.env.MAX_RICHIESTE) || 30;

const spento = (v) => ["off", "0", "false", "no"].includes(String(v ?? "").toLowerCase());

const chat = creaChat({
  modello: process.env.MODELLO || "claude-opus-5-5",
  sforzo: process.env.SFORZO || "high",
  ricercaWeb: !spento(process.env.RICERCA_WEB),
  fallback: !spento(process.env.FALLBACK),
});

const TIPI = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json",
};

const INTESTAZIONI_SICUREZZA = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "X-Frame-Options": "DENY",
  "Content-Security-Policy":
    "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
};

// Limite di richieste per indirizzo, in memoria.
const contatori = new Map();
function entroIlLimite(indirizzo) {
  const ora = Date.now();
  const recenti = (contatori.get(indirizzo) || []).filter((t) => ora - t < FINESTRA_MS);
  if (recenti.length >= MAX_RICHIESTE) {
    contatori.set(indirizzo, recenti);
    return false;
  }
  recenti.push(ora);
  contatori.set(indirizzo, recenti);
  return true;
}
setInterval(() => {
  const ora = Date.now();
  for (const [k, v] of contatori) if (v.every((t) => ora - t >= FINESTRA_MS)) contatori.delete(k);
}, FINESTRA_MS).unref();

function json(res, stato, corpo) {
  res.writeHead(stato, { "Content-Type": "application/json; charset=utf-8", ...INTESTAZIONI_SICUREZZA });
  res.end(JSON.stringify(corpo));
}

async function leggiJson(req) {
  const pezzi = [];
  let dimensione = 0;
  for await (const pezzo of req) {
    dimensione += pezzo.length;
    if (dimensione > MAX_CORPO) throw new ErroreChat("Messaggio troppo lungo.", 413);
    pezzi.push(pezzo);
  }
  try {
    return JSON.parse(Buffer.concat(pezzi).toString("utf8"));
  } catch {
    throw new ErroreChat("Richiesta non valida.");
  }
}

function leggiRichiestaChat(corpo) {
  const { sessione, profilo, messaggio } = corpo ?? {};
  if (typeof sessione !== "string" || !/^[\w-]{8,64}$/.test(sessione)) throw new ErroreChat("Sessione non valida.");
  if (!PROFILI.includes(profilo)) throw new ErroreChat("Profilo non valido.");
  if (typeof messaggio !== "string" || !messaggio.trim()) throw new ErroreChat("Scrivi una domanda.");
  if (messaggio.length > MAX_MESSAGGIO) {
    throw new ErroreChat(`Il messaggio supera i ${MAX_MESSAGGIO} caratteri: prova ad accorciarlo.`, 413);
  }
  return { idSessione: sessione, profilo, testo: messaggio.trim() };
}

async function gestisciChat(req, res) {
  const richiesta = leggiRichiestaChat(await leggiJson(req));
  const controllo = new AbortController();
  res.on("close", () => {
    if (!res.writableEnded) controllo.abort();
  });

  let avviato = false;
  const invia = (evento) => {
    if (!avviato) {
      avviato = true;
      res.writeHead(200, {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        "X-Accel-Buffering": "no",
        ...INTESTAZIONI_SICUREZZA,
      });
    }
    if (!res.writableEnded) res.write(`data: ${JSON.stringify(evento)}\n\n`);
  };

  invia({ tipo: "stato", testo: "Sto pensando…" });
  await chat.rispondi({ ...richiesta, invia, segnale: controllo.signal });
  res.end();
}

async function serviFile(req, res, percorsoUrl) {
  let relativo;
  try {
    relativo = decodeURIComponent(percorsoUrl);
  } catch {
    return json(res, 400, { errore: "Richiesta non valida." });
  }
  if (relativo.endsWith("/")) relativo += "index.html";
  const file = path.resolve(RADICE, "." + relativo);
  if (file !== RADICE && !file.startsWith(RADICE + path.sep)) return json(res, 403, { errore: "Accesso negato." });
  const info = await stat(file).catch(() => null);
  if (!info?.isFile()) return json(res, 404, { errore: "Pagina non trovata." });
  res.writeHead(200, {
    "Content-Type": TIPI[path.extname(file)] || "application/octet-stream",
    "Content-Length": info.size,
    "Cache-Control": "no-cache",
    ...INTESTAZIONI_SICUREZZA,
  });
  if (req.method === "HEAD") return res.end();
  createReadStream(file).pipe(res);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  try {
    if (url.pathname === "/api/chat" && req.method === "POST") {
      const indirizzo = req.socket.remoteAddress || "sconosciuto";
      if (!entroIlLimite(indirizzo)) {
        return json(res, 429, { errore: "Hai inviato molte domande in poco tempo. Riprova tra qualche minuto." });
      }
      return await gestisciChat(req, res);
    }
    if (url.pathname === "/api/sessione" && req.method === "DELETE") {
      const id = url.searchParams.get("id") || "";
      if (/^[\w-]{8,64}$/.test(id)) chat.dimentica(id);
      return json(res, 200, { ok: true });
    }
    if (url.pathname.startsWith("/api/")) return json(res, 404, { errore: "Risorsa non trovata." });
    if (req.method !== "GET" && req.method !== "HEAD") return json(res, 405, { errore: "Metodo non consentito." });
    return await serviFile(req, res, url.pathname);
  } catch (errore) {
    if (!(errore instanceof ErroreChat)) console.error("[server]", errore);
    const stato = errore instanceof ErroreChat ? errore.stato : 500;
    const testo = errore instanceof ErroreChat ? errore.message : "Errore interno del server.";
    if (res.headersSent) {
      if (!res.writableEnded) res.end(`data: ${JSON.stringify({ tipo: "errore", testo })}\n\n`);
    } else {
      json(res, stato, { errore: testo });
    }
  }
});

server.listen(PORTA, () => {
  console.log(`DiabetiChat è in ascolto su http://localhost:${PORTA}`);
});
