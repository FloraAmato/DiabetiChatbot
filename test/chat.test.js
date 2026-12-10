import assert from "node:assert/strict";
import { test } from "node:test";
import { creaChat } from "../server/chat.js";

// Client finto: restituisce in sequenza le risposte indicate e registra le richieste.
function clientFinto(risposte) {
  const richieste = [];
  return {
    richieste,
    beta: {
      messages: {
        stream(parametri) {
          richieste.push(structuredClone(parametri));
          const messaggio = risposte.shift();
          return {
            async *[Symbol.asyncIterator]() {
              for (const blocco of messaggio.content) {
                yield { type: "content_block_start", content_block: blocco };
                if (blocco.type === "text") yield { type: "content_block_delta", delta: { type: "text_delta", text: blocco.text } };
              }
            },
            finalMessage: async () => messaggio,
          };
        },
      },
    },
  };
}

const raccogli = () => {
  const eventi = [];
  return { eventi, invia: (e) => eventi.push(e) };
};

test("ciclo con strumento di calcolo e cronologia tra i turni", async () => {
  const client = clientFinto([
    { stop_reason: "tool_use", content: [{ type: "tool_use", id: "tu_1", name: "calcola_imc", input: { peso: 80, altezza: 175 } }] },
    { stop_reason: "end_turn", content: [{ type: "text", text: "Il tuo IMC è 26,1." }] },
    { stop_reason: "end_turn", content: [{ type: "text", text: "Prego." }] },
  ]);
  const chat = creaChat({ client });
  const { eventi, invia } = raccogli();

  await chat.rispondi({ idSessione: "sessione-1", profilo: "pazienti", testo: "Calcola il mio IMC", invia });
  assert.deepEqual(eventi.map((e) => e.tipo), ["stato", "calcolo", "testo", "fine"]);
  assert.equal(eventi[1].risultato.righe[0].valore, 26.1);

  const seconda = client.richieste[1];
  assert.equal(seconda.messages.length, 3);
  assert.equal(seconda.messages[2].content[0].tool_use_id, "tu_1");
  assert.equal(seconda.messages[2].content[0].is_error, false);
  assert.match(seconda.system, /persone con diabete/);
  assert.ok(!seconda.tools.some((t) => t.name === "calcola_insulina"));
  assert.ok(seconda.tools.some((t) => t.name === "web_search"));

  await chat.rispondi({ idSessione: "sessione-1", profilo: "pazienti", testo: "Grazie", invia });
  assert.equal(client.richieste[2].messages.length, 5);
});

test("strumento non consentito al profilo: errore restituito al modello", async () => {
  const client = clientFinto([
    { stop_reason: "tool_use", content: [{ type: "tool_use", id: "tu_1", name: "calcola_insulina", input: { dtg: 40 } }] },
    { stop_reason: "end_turn", content: [{ type: "text", text: "Non posso." }] },
  ]);
  const chat = creaChat({ client, ricercaWeb: false });
  const { eventi, invia } = raccogli();
  await chat.rispondi({ idSessione: "sessione-2", profilo: "pazienti", testo: "Quanta insulina?", invia });
  assert.equal(client.richieste[1].messages[2].content[0].is_error, true);
  assert.ok(!eventi.some((e) => e.tipo === "calcolo"));
  assert.ok(!client.richieste[0].tools.some((t) => t.name === "web_search"));
});

test("pause_turn prosegue; il rifiuto annulla il turno", async () => {
  const client = clientFinto([
    { stop_reason: "pause_turn", content: [{ type: "server_tool_use", id: "st_1", name: "web_search", input: {} }] },
    { stop_reason: "end_turn", content: [{ type: "text", text: "Ecco.", citations: [{ url: "https://www.iss.it/x", title: "ISS" }] }] },
    { stop_reason: "refusal", content: [] },
    { stop_reason: "end_turn", content: [{ type: "text", text: "Ok." }] },
  ]);
  const chat = creaChat({ client });
  const { eventi, invia } = raccogli();
  await chat.rispondi({ idSessione: "sessione-3", profilo: "operatori", testo: "Domanda", invia });
  assert.deepEqual(eventi.at(-2), { tipo: "fonti", elenco: [{ url: "https://www.iss.it/x", titolo: "ISS" }] });

  await chat.rispondi({ idSessione: "sessione-3", profilo: "operatori", testo: "Altra domanda", invia });
  assert.equal(eventi.at(-1).tipo, "errore");
  await chat.rispondi({ idSessione: "sessione-3", profilo: "operatori", testo: "Terza", invia });
  // Il turno rifiutato non resta in cronologia: utente, assistente (pausa), assistente, utente.
  assert.equal(client.richieste[3].messages.length, 4);
});

test("profilo non valido rifiutato", async () => {
  const chat = creaChat({ client: clientFinto([]) });
  await assert.rejects(chat.rispondi({ idSessione: "sessione-4", profilo: "altro", testo: "x", invia() {} }));
});
