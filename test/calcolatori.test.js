import assert from "node:assert/strict";
import { test } from "node:test";
import { CALCOLATORI, calcolatoriPerProfilo, esegui, schemaStrumento } from "../public/condiviso/calcolatori.js";
import { FONTI, dominiPerProfilo, fontiPerProfilo } from "../public/condiviso/fonti.js";

const valore = (esito, etichetta, unita) =>
  esito.risultato.righe.find((r) => r.etichetta === etichetta && (unita === undefined || r.unita === unita)).valore;

test("IMC", () => {
  const e = esegui("imc", { peso: 80, altezza: 175 });
  assert.equal(valore(e, "IMC"), 26.1);
  assert.equal(e.risultato.esito.testo, "Sovrappeso");
});

test("HbA1c: 7% = 53 mmol/mol, glicemia media 154 mg/dL", () => {
  const e = esegui("hba1c", { valore: 7, unita: "percento" });
  assert.equal(valore(e, "HbA1c", "mmol/mol"), 53);
  assert.equal(valore(e, "Glicemia media stimata", "mg/dL"), 154);
  const inverso = esegui("hba1c", { valore: 53, unita: "mmolmol" });
  assert.equal(valore(inverso, "HbA1c", "%"), 7);
});

test("HbA1c: unità sbagliata segnalata", () => {
  assert.equal(esegui("hba1c", { valore: 53, unita: "percento" }).ok, false);
});

test("glicemia: conversione e soglie di ipoglicemia", () => {
  const e = esegui("glicemia", { valore: 5.5, unita: "mmol" });
  assert.equal(valore(e, "Glicemia", "mg/dL"), 99);
  assert.equal(esegui("glicemia", { valore: 50, unita: "mgdl" }).risultato.esito.livello, "allerta");
  assert.equal(esegui("glicemia", { valore: 65, unita: "mgdl" }).risultato.esito.livello, "attenzione");
});

test("eGFR CKD-EPI 2021: valori di riferimento", () => {
  // Uomo, 50 anni, creatinina 1,0 mg/dL -> 92; donna, 60 anni, 1,0 mg/dL -> 64.
  assert.equal(valore(esegui("egfr", { creatinina: 1, eta: 50, sesso: "M" }), "eGFR"), 92);
  assert.equal(valore(esegui("egfr", { creatinina: 1, eta: 60, sesso: "F" }), "eGFR"), 64);
});

test("eGFR con ACR: categoria KDIGO", () => {
  const e = esegui("egfr", { creatinina: 1.3, eta: 68, sesso: "F", acr: 120 });
  assert.equal(valore(e, "eGFR"), 45);
  assert.match(e.risultato.esito.testo, /G3aA2: rischio di progressione alto/);
});

test("GMI e coefficiente di variazione", () => {
  const e = esegui("gmi", { media: 154, ds: 60 });
  assert.equal(valore(e, "GMI", "%"), 7);
  assert.equal(valore(e, "Coefficiente di variazione"), 39);
  assert.equal(e.risultato.esito.livello, "attenzione");
});

test("insulina: regole del 500 e del 1800 e bolo", () => {
  const e = esegui("insulina", { dtg: 50, carboidrati: 60, glicemia: 216, obiettivo: 108 });
  assert.equal(valore(e, "Bolo per il pasto"), 6);
  assert.equal(valore(e, "Correzione"), 3);
  assert.equal(valore(e, "Bolo totale stimato"), 9);
  assert.equal(esegui("insulina", { dtg: 50, glicemia: 200 }).ok, false);
  assert.equal(esegui("insulina", { dtg: 50, glicemia: 60, obiettivo: 110 }).risultato.esito.livello, "allerta");
});

test("LDL Friedewald e limite dei trigliceridi", () => {
  assert.equal(valore(esegui("ldl", { totale: 200, hdl: 50, trigliceridi: 150 }), "Colesterolo LDL calcolato"), 120);
  const alto = esegui("ldl", { totale: 240, hdl: 40, trigliceridi: 450 });
  assert.equal(alto.risultato.righe.length, 1);
  assert.equal(alto.risultato.esito.livello, "attenzione");
});

test("HOMA-IR e carboidrati", () => {
  assert.equal(valore(esegui("homa", { glicemia: 100, insulina: 10 }), "HOMA-IR"), 2.47);
  assert.equal(valore(esegui("carboidrati", { porzione: 80, per100: 72 }), "Carboidrati nella porzione"), 57.6);
});

test("FINDRISC: punteggio minimo, massimo e fasce", () => {
  const minimo = { eta: "meno45", imc: "meno25", vita: "bassa", attivita: "si", verdura: "ogni_giorno", antipertensivi: "no", glicemia_alta: "no", familiarita: "nessuno" };
  const massimo = { eta: "oltre64", imc: "oltre30", vita: "alta", attivita: "no", verdura: "non_ogni_giorno", antipertensivi: "si", glicemia_alta: "si", familiarita: "primo_grado" };
  assert.equal(valore(esegui("findrisc", minimo), "Punteggio FINDRISC"), 0);
  assert.equal(valore(esegui("findrisc", massimo), "Punteggio FINDRISC"), 26);
  assert.equal(esegui("findrisc", { ...minimo, glicemia_alta: "si", familiarita: "primo_grado", eta: "45_54" }).risultato.esito.testo, "Rischio moderato");
});

test("validazione: campi mancanti, fuori intervallo, sconosciuti, virgola decimale", () => {
  assert.equal(esegui("imc", { peso: 80 }).ok, false);
  assert.equal(esegui("imc", { peso: 8000, altezza: 175 }).ok, false);
  assert.equal(esegui("imc", { peso: 80, altezza: 175, altro: 1 }).ok, false);
  assert.equal(esegui("imc", { peso: "abc", altezza: 175 }).ok, false);
  assert.equal(esegui("inesistente", {}).ok, false);
  assert.equal(esegui("imc", null).ok, false);
  assert.equal(valore(esegui("egfr", { creatinina: "1,0", eta: "50", sesso: "M", acr: "" }), "eGFR"), 92);
});

test("profili: il calcolo del bolo non è esposto ai pazienti", () => {
  const pazienti = calcolatoriPerProfilo("pazienti").map((c) => c.id);
  assert.ok(!pazienti.includes("insulina"));
  assert.ok(pazienti.includes("findrisc"));
  assert.equal(calcolatoriPerProfilo("operatori").length, CALCOLATORI.length);
});

test("schemi degli strumenti coerenti con i campi", () => {
  for (const c of CALCOLATORI) {
    const s = schemaStrumento(c);
    assert.match(s.name, /^calcola_[a-z0-9]+$/);
    assert.deepEqual(Object.keys(s.input_schema.properties), c.campi.map((x) => x.id));
  }
});

test("fonti: indirizzi validi e separazione dei profili", () => {
  for (const f of FONTI) for (const l of f.link) assert.equal(new URL(l.url).protocol, "https:");
  assert.ok(fontiPerProfilo("pazienti").every((f) => f.gruppo === "B"));
  assert.ok(dominiPerProfilo("operatori").includes("pmc.ncbi.nlm.nih.gov"));
  assert.ok(!dominiPerProfilo("pazienti").includes("aifa.gov.it"));
});
