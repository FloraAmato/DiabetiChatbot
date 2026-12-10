// Calcolatori clinici condivisi tra interfaccia (moduli) e assistente (strumenti).
// Ogni calcolatore dichiara i propri campi: da qui derivano sia il modulo nel
// browser sia lo schema dello strumento esposto al modello, sia la validazione.

const arr = (x, decimali = 1) => {
  const k = 10 ** decimali;
  return Math.round((x + Number.EPSILON) * k) / k;
};

const num = (id, etichetta, unita, min, max, extra = {}) => ({
  id,
  tipo: "numero",
  etichetta,
  unita,
  min,
  max,
  passo: "any",
  ...extra,
});

const scelta = (id, etichetta, opzioni, extra = {}) => ({
  id,
  tipo: "scelta",
  etichetta,
  opzioni: opzioni.map(([valore, testo, punti]) => ({ valore, testo, punti })),
  ...extra,
});

const MGDL_PER_MMOL = 18.016;

function classeImc(imc) {
  if (imc < 18.5) return ["Sottopeso", "attenzione"];
  if (imc < 25) return ["Normopeso", "ok"];
  if (imc < 30) return ["Sovrappeso", "attenzione"];
  if (imc < 35) return ["Obesità di classe I", "allerta"];
  if (imc < 40) return ["Obesità di classe II", "allerta"];
  return ["Obesità di classe III", "allerta"];
}

function stadioG(egfr) {
  if (egfr >= 90) return "G1";
  if (egfr >= 60) return "G2";
  if (egfr >= 45) return "G3a";
  if (egfr >= 30) return "G3b";
  if (egfr >= 15) return "G4";
  return "G5";
}

const DESCRIZIONE_G = {
  G1: "normale o elevato",
  G2: "lievemente ridotto",
  G3a: "riduzione lieve-moderata",
  G3b: "riduzione moderata-grave",
  G4: "gravemente ridotto",
  G5: "insufficienza renale",
};

function categoriaA(acr) {
  if (acr < 30) return "A1";
  if (acr <= 300) return "A2";
  return "A3";
}

// Mappa di rischio KDIGO (stadio G x categoria A).
const RISCHIO_KDIGO = {
  G1: { A1: 0, A2: 1, A3: 2 },
  G2: { A1: 0, A2: 1, A3: 2 },
  G3a: { A1: 1, A2: 2, A3: 3 },
  G3b: { A1: 2, A2: 3, A3: 3 },
  G4: { A1: 3, A2: 3, A3: 3 },
  G5: { A1: 3, A2: 3, A3: 3 },
};
const LIVELLI_KDIGO = [
  ["basso", "ok"],
  ["moderatamente aumentato", "attenzione"],
  ["alto", "allerta"],
  ["molto alto", "allerta"],
];

export const CALCOLATORI = [
  {
    id: "imc",
    icona: "bilancia",
    titolo: "Indice di massa corporea (IMC)",
    sottotitolo: "Peso in rapporto all'altezza",
    descrizione: "Calcola l'indice di massa corporea (IMC/BMI) da peso e altezza e lo classifica secondo l'OMS.",
    pubblico: ["operatori", "pazienti"],
    campi: [num("peso", "Peso", "kg", 20, 350), num("altezza", "Altezza", "cm", 100, 230)],
    calcola({ peso, altezza }) {
      const imc = peso / (altezza / 100) ** 2;
      const [classe, livello] = classeImc(imc);
      return {
        righe: [{ etichetta: "IMC", valore: arr(imc), unita: "kg/m²" }],
        esito: { livello, testo: classe },
        nota: "La classificazione vale per gli adulti e non distingue massa grassa e massa magra: va letta insieme alla circonferenza vita.",
        fonte: "Classificazione OMS dell'IMC negli adulti.",
      };
    },
  },
  {
    id: "glicemia",
    icona: "goccia",
    titolo: "Conversione della glicemia",
    sottotitolo: "mg/dL ↔ mmol/L",
    descrizione: "Converte un valore di glicemia tra mg/dL e mmol/L.",
    pubblico: ["operatori", "pazienti"],
    campi: [
      num("valore", "Valore di glicemia", "", 0.5, 1000),
      scelta("unita", "Unità del valore inserito", [
        ["mgdl", "mg/dL"],
        ["mmol", "mmol/L"],
      ]),
    ],
    calcola({ valore, unita }) {
      const mgdl = unita === "mgdl" ? valore : valore * MGDL_PER_MMOL;
      const mmol = mgdl / MGDL_PER_MMOL;
      let esito = { livello: "info", testo: "Conversione eseguita." };
      if (mgdl < 54) {
        esito = { livello: "allerta", testo: "Valore inferiore a 54 mg/dL: ipoglicemia clinicamente significativa (livello 2)." };
      } else if (mgdl < 70) {
        esito = { livello: "attenzione", testo: "Valore inferiore a 70 mg/dL: soglia di allerta per ipoglicemia (livello 1)." };
      }
      return {
        righe: [
          { etichetta: "Glicemia", valore: arr(mgdl, 0), unita: "mg/dL" },
          { etichetta: "Glicemia", valore: arr(mmol), unita: "mmol/L" },
        ],
        esito,
        nota: "1 mmol/L di glucosio corrisponde a circa 18 mg/dL.",
        fonte: "Fattore di conversione del glucosio (peso molecolare 180,16 g/mol).",
      };
    },
  },
  {
    id: "hba1c",
    icona: "provetta",
    titolo: "Emoglobina glicata (HbA1c)",
    sottotitolo: "% ↔ mmol/mol e glicemia media stimata",
    descrizione:
      "Converte l'HbA1c tra percentuale (NGSP/DCCT) e mmol/mol (IFCC) e stima la glicemia media corrispondente (eAG, studio ADAG).",
    pubblico: ["operatori", "pazienti"],
    campi: [
      num("valore", "Valore di HbA1c", "", 3, 200),
      scelta("unita", "Unità del valore inserito", [
        ["percento", "% (NGSP)"],
        ["mmolmol", "mmol/mol (IFCC)"],
      ]),
    ],
    calcola({ valore, unita }) {
      const percento = unita === "percento" ? valore : valore * 0.09148 + 2.152;
      if (percento < 3 || percento > 20) {
        throw new Error("Il valore di HbA1c è fuori dall'intervallo plausibile (3-20% oppure 9-195 mmol/mol): controlla l'unità scelta.");
      }
      const mmolmol = (percento - 2.152) / 0.09148;
      const eag = 28.7 * percento - 46.7;
      return {
        righe: [
          { etichetta: "HbA1c", valore: arr(percento), unita: "%" },
          { etichetta: "HbA1c", valore: arr(mmolmol, 0), unita: "mmol/mol" },
          { etichetta: "Glicemia media stimata", valore: arr(eag, 0), unita: "mg/dL" },
          { etichetta: "Glicemia media stimata", valore: arr(eag / MGDL_PER_MMOL), unita: "mmol/L" },
        ],
        esito: {
          livello: "info",
          testo: "L'obiettivo di HbA1c è individuale e va concordato con il team diabetologico.",
        },
        nota: "La stima della glicemia media è valida a livello di popolazione; anemie, emoglobinopatie, gravidanza e insufficienza renale possono alterare l'HbA1c.",
        fonte: "Equazione master IFCC-NGSP; studio ADAG (Nathan et al., Diabetes Care 2008): eAG = 28,7 × HbA1c − 46,7.",
      };
    },
  },
  {
    id: "carboidrati",
    icona: "piatto",
    titolo: "Carboidrati di una porzione",
    sottotitolo: "Dall'etichetta nutrizionale al piatto",
    descrizione:
      "Calcola i grammi di carboidrati contenuti in una porzione a partire dal peso della porzione e dai carboidrati per 100 g riportati in etichetta.",
    pubblico: ["pazienti", "operatori"],
    campi: [
      num("porzione", "Peso della porzione", "g", 1, 2000),
      num("per100", "Carboidrati per 100 g (da etichetta)", "g", 0, 100),
    ],
    calcola({ porzione, per100 }) {
      const cho = (porzione * per100) / 100;
      return {
        righe: [
          { etichetta: "Carboidrati nella porzione", valore: arr(cho), unita: "g" },
          { etichetta: "Energia dai carboidrati", valore: arr(cho * 4, 0), unita: "kcal" },
        ],
        esito: { livello: "info", testo: "Usa il dato nel modo concordato con il tuo team diabetologico." },
        nota: "Pesa l'alimento nello stato indicato in etichetta (di solito a crudo). Il calcolo non sostituisce l'educazione al conteggio dei carboidrati.",
        fonte: "Proporzione aritmetica sui valori nutrizionali dichiarati in etichetta.",
      };
    },
  },
  {
    id: "findrisc",
    icona: "scudo",
    titolo: "Rischio di diabete tipo 2 (FINDRISC)",
    sottotitolo: "Questionario in 8 domande",
    descrizione:
      "Calcola il punteggio FINDRISC (Finnish Diabetes Risk Score) che stima il rischio di sviluppare diabete tipo 2 nei successivi 10 anni in adulti senza diabete noto.",
    pubblico: ["pazienti", "operatori"],
    campi: [
      scelta("eta", "Età", [
        ["meno45", "Meno di 45 anni", 0],
        ["45_54", "45-54 anni", 2],
        ["55_64", "55-64 anni", 3],
        ["oltre64", "Più di 64 anni", 4],
      ]),
      scelta("imc", "Indice di massa corporea", [
        ["meno25", "Meno di 25 kg/m²", 0],
        ["25_30", "25-30 kg/m²", 1],
        ["oltre30", "Più di 30 kg/m²", 3],
      ]),
      scelta("vita", "Circonferenza vita", [
        ["bassa", "Uomo: meno di 94 cm · Donna: meno di 80 cm", 0],
        ["media", "Uomo: 94-102 cm · Donna: 80-88 cm", 3],
        ["alta", "Uomo: più di 102 cm · Donna: più di 88 cm", 4],
      ]),
      scelta("attivita", "Almeno 30 minuti di attività fisica al giorno", [
        ["si", "Sì", 0],
        ["no", "No", 2],
      ]),
      scelta("verdura", "Consumo di frutta e verdura", [
        ["ogni_giorno", "Tutti i giorni", 0],
        ["non_ogni_giorno", "Non tutti i giorni", 1],
      ]),
      scelta("antipertensivi", "Farmaci per la pressione alta (ora o in passato)", [
        ["no", "No", 0],
        ["si", "Sì", 2],
      ]),
      scelta("glicemia_alta", "Glicemia alta riscontrata in passato (controlli, malattia, gravidanza)", [
        ["no", "No", 0],
        ["si", "Sì", 5],
      ]),
      scelta("familiarita", "Familiari con diabete", [
        ["nessuno", "Nessuno", 0],
        ["secondo_grado", "Nonni, zii o cugini", 3],
        ["primo_grado", "Genitori, fratelli, sorelle o figli", 5],
      ]),
    ],
    calcola(valori) {
      let punti = 0;
      for (const campo of this.campi) {
        punti += campo.opzioni.find((o) => o.valore === valori[campo.id]).punti;
      }
      const fasce = [
        [7, "Rischio basso", "circa 1 persona su 100", "ok"],
        [12, "Rischio lievemente aumentato", "circa 1 persona su 25", "ok"],
        [15, "Rischio moderato", "circa 1 persona su 6", "attenzione"],
        [21, "Rischio alto", "circa 1 persona su 3", "allerta"],
        [Infinity, "Rischio molto alto", "circa 1 persona su 2", "allerta"],
      ];
      const [, classe, stima, livello] = fasce.find(([limite]) => punti < limite);
      return {
        righe: [
          { etichetta: "Punteggio FINDRISC", valore: punti, unita: "su 26" },
          { etichetta: "Diabete tipo 2 entro 10 anni", valore: stima, unita: "" },
        ],
        esito: { livello, testo: classe },
        nota:
          punti >= 12
            ? "Con un punteggio pari o superiore a 12 è consigliabile parlarne con il medico di famiglia, che valuterà se misurare la glicemia."
            : "Il questionario non fa diagnosi: stima un rischio e aiuta a decidere se parlarne con il medico.",
        fonte: "Lindström J, Tuomilehto J. Diabetes Care 2003;26:725-731 (Finnish Diabetes Risk Score).",
      };
    },
  },
  {
    id: "egfr",
    icona: "rene",
    titolo: "eGFR (CKD-EPI 2021) e rischio KDIGO",
    sottotitolo: "Funzione renale e categoria di albuminuria",
    descrizione:
      "Stima il filtrato glomerulare con l'equazione CKD-EPI 2021 basata sulla creatinina (senza coefficiente di etnia) e, se è indicato il rapporto albumina/creatinina urinario, classifica il rischio secondo la mappa KDIGO.",
    pubblico: ["operatori"],
    campi: [
      num("creatinina", "Creatinina sierica", "mg/dL", 0.2, 20),
      num("eta", "Età", "anni", 18, 110),
      scelta("sesso", "Sesso", [
        ["F", "Femmina"],
        ["M", "Maschio"],
      ]),
      num("acr", "Rapporto albumina/creatinina urinario (ACR)", "mg/g", 0, 10000, { facoltativo: true }),
    ],
    calcola({ creatinina, eta, sesso, acr }) {
      const k = sesso === "F" ? 0.7 : 0.9;
      const alfa = sesso === "F" ? -0.241 : -0.302;
      const rapporto = creatinina / k;
      // Arrotondato all'intero, come nei referti: lo stadio si basa sul valore mostrato.
      const egfr = Math.round(
        142 *
          Math.min(rapporto, 1) ** alfa *
          Math.max(rapporto, 1) ** -1.2 *
          0.9938 ** eta *
          (sesso === "F" ? 1.012 : 1),
      );
      const g = stadioG(egfr);
      const righe = [
        { etichetta: "eGFR", valore: egfr, unita: "mL/min/1,73 m²" },
        { etichetta: "Stadio del filtrato", valore: `${g} (${DESCRIZIONE_G[g]})`, unita: "" },
      ];
      let esito = {
        livello: egfr >= 60 ? "info" : egfr >= 30 ? "attenzione" : "allerta",
        testo: `Stadio ${g}. Inserisci l'ACR per ottenere la categoria di rischio KDIGO.`,
      };
      if (acr !== undefined) {
        const a = categoriaA(acr);
        const [rischio, livello] = LIVELLI_KDIGO[RISCHIO_KDIGO[g][a]];
        righe.push({ etichetta: "Categoria di albuminuria", valore: a, unita: "" });
        esito = { livello, testo: `Categoria ${g}${a}: rischio di progressione ${rischio}.` };
      }
      return {
        righe,
        esito,
        nota: "La diagnosi di malattia renale cronica richiede la persistenza delle alterazioni per almeno 3 mesi. Verificare negli RCP le soglie di eGFR per l'uso e l'aggiustamento dei farmaci.",
        fonte: "Inker LA et al., N Engl J Med 2021;385:1737-1749 (CKD-EPI 2021); KDIGO 2022 Diabetes in CKD.",
      };
    },
  },
  {
    id: "gmi",
    icona: "onda",
    titolo: "GMI e variabilità glicemica (CGM)",
    sottotitolo: "Glucose Management Indicator e coefficiente di variazione",
    descrizione:
      "Calcola il Glucose Management Indicator (GMI) dalla glicemia media del sensore e, se è indicata la deviazione standard, il coefficiente di variazione (CV).",
    pubblico: ["operatori"],
    campi: [
      num("media", "Glicemia media del sensore", "mg/dL", 40, 400),
      num("ds", "Deviazione standard", "mg/dL", 1, 200, { facoltativo: true }),
    ],
    calcola({ media, ds }) {
      const gmi = 3.31 + 0.02392 * media;
      const righe = [
        { etichetta: "GMI", valore: arr(gmi), unita: "%" },
        { etichetta: "GMI", valore: arr((gmi - 2.152) / 0.09148, 0), unita: "mmol/mol" },
      ];
      let esito = { livello: "info", testo: "GMI calcolato: può differire dall'HbA1c di laboratorio." };
      if (ds !== undefined) {
        const cv = (ds / media) * 100;
        righe.push({ etichetta: "Coefficiente di variazione", valore: arr(cv), unita: "%" });
        esito =
          cv <= 36
            ? { livello: "ok", testo: "CV ≤ 36%: variabilità glicemica nell'obiettivo." }
            : { livello: "attenzione", testo: "CV > 36%: variabilità glicemica elevata, maggiore rischio di ipoglicemia." };
      }
      return {
        righe,
        esito,
        nota: "Obiettivi CGM per la maggior parte degli adulti con diabete tipo 1 o 2: TIR 70-180 mg/dL > 70%, < 70 mg/dL < 4%, < 54 mg/dL < 1%, > 180 mg/dL < 25%, > 250 mg/dL < 5%. Servono almeno 14 giorni di dati con sensore attivo ≥ 70%.",
        fonte: "Bergenstal RM et al., Diabetes Care 2018;41:2275-2280 (GMI); Battelino T et al., Diabetes Care 2019;42:1593-1603 (consensus sul Time in Range).",
      };
    },
  },
  {
    id: "insulina",
    icona: "siringa",
    titolo: "Rapporto insulina/carboidrati e fattore di correzione",
    sottotitolo: "Regole del 500 e del 1800, stima del bolo",
    descrizione:
      "Stima iniziale del rapporto insulina/carboidrati (regola del 500) e del fattore di sensibilità insulinica (regola del 1800) dalla dose totale giornaliera; se sono indicati carboidrati del pasto e glicemia, stima il bolo prandiale e di correzione. Solo per operatori sanitari.",
    pubblico: ["operatori"],
    campi: [
      num("dtg", "Dose totale giornaliera di insulina", "U/die", 5, 300),
      num("carboidrati", "Carboidrati del pasto", "g", 0, 300, { facoltativo: true }),
      num("glicemia", "Glicemia attuale", "mg/dL", 20, 600, { facoltativo: true }),
      num("obiettivo", "Glicemia obiettivo", "mg/dL", 80, 200, { facoltativo: true }),
    ],
    calcola({ dtg, carboidrati, glicemia, obiettivo }) {
      const ic = 500 / dtg;
      const fsi = 1800 / dtg;
      const righe = [
        { etichetta: "Rapporto insulina/carboidrati", valore: `1 U ogni ${arr(ic)} g`, unita: "" },
        { etichetta: "Fattore di sensibilità", valore: `1 U riduce di ${arr(fsi, 0)} mg/dL`, unita: "" },
      ];
      let esito = { livello: "info", testo: "Stime di partenza, da titolare sul profilo glicemico individuale." };
      const pasto = carboidrati !== undefined ? carboidrati / ic : undefined;
      let correzione;
      if (glicemia !== undefined) {
        if (obiettivo === undefined) throw new Error("Per calcolare la correzione indica anche la glicemia obiettivo.");
        correzione = (glicemia - obiettivo) / fsi;
      }
      if (pasto !== undefined) righe.push({ etichetta: "Bolo per il pasto", valore: arr(pasto), unita: "U" });
      if (correzione !== undefined) {
        righe.push({ etichetta: "Correzione", valore: arr(correzione), unita: "U" });
      }
      if (pasto !== undefined || correzione !== undefined) {
        const totale = Math.max(0, (pasto ?? 0) + (correzione ?? 0));
        righe.push({ etichetta: "Bolo totale stimato", valore: arr(totale), unita: "U" });
      }
      if (glicemia !== undefined && glicemia < 70) {
        esito = { livello: "allerta", testo: "Glicemia < 70 mg/dL: trattare prima l'ipoglicemia; non somministrare boli di correzione." };
      }
      return {
        righe,
        esito,
        nota: "Regole empiriche: non considerano insulina attiva residua, attività fisica, composizione del pasto, funzione renale né il tipo di insulina. Non usare per prescrivere senza valutazione clinica.",
        fonte: "Regole empiriche del 500 e del 1800 (Walsh J et al., J Diabetes Sci Technol 2010;4:1174-1181).",
      };
    },
  },
  {
    id: "ldl",
    icona: "cuore",
    titolo: "Colesterolo LDL (Friedewald)",
    sottotitolo: "LDL calcolato e colesterolo non-HDL",
    descrizione: "Calcola il colesterolo LDL con la formula di Friedewald e il colesterolo non-HDL.",
    pubblico: ["operatori"],
    campi: [
      num("totale", "Colesterolo totale", "mg/dL", 50, 600),
      num("hdl", "Colesterolo HDL", "mg/dL", 5, 200),
      num("trigliceridi", "Trigliceridi", "mg/dL", 20, 2000),
    ],
    calcola({ totale, hdl, trigliceridi }) {
      if (hdl >= totale) throw new Error("Il colesterolo HDL deve essere inferiore al colesterolo totale.");
      const nonHdl = totale - hdl;
      const righe = [{ etichetta: "Colesterolo non-HDL", valore: arr(nonHdl, 0), unita: "mg/dL" }];
      if (trigliceridi >= 400) {
        return {
          righe,
          esito: { livello: "attenzione", testo: "Trigliceridi ≥ 400 mg/dL: la formula di Friedewald non è applicabile. Usare LDL diretto o non-HDL." },
          nota: "Gli obiettivi lipidici dipendono dalla categoria di rischio cardiovascolare.",
          fonte: "Friedewald WT et al., Clin Chem 1972;18:499-502.",
        };
      }
      const ldl = nonHdl - trigliceridi / 5;
      righe.unshift({ etichetta: "Colesterolo LDL calcolato", valore: arr(ldl, 0), unita: "mg/dL" });
      return {
        righe,
        esito: { livello: "info", testo: "L'obiettivo di LDL dipende dalla categoria di rischio cardiovascolare (ESC 2023: < 100, < 70 o < 55 mg/dL)." },
        nota: "La formula perde accuratezza con trigliceridi > 200 mg/dL e LDL molto basso.",
        fonte: "Friedewald WT et al., Clin Chem 1972;18:499-502; ESC 2023 (malattie cardiovascolari nel diabete).",
      };
    },
  },
  {
    id: "homa",
    icona: "grafico",
    titolo: "HOMA-IR",
    sottotitolo: "Indice di insulino-resistenza",
    descrizione: "Calcola l'indice HOMA-IR da glicemia e insulinemia a digiuno.",
    pubblico: ["operatori"],
    campi: [
      num("glicemia", "Glicemia a digiuno", "mg/dL", 40, 400),
      num("insulina", "Insulinemia a digiuno", "µU/mL", 0.5, 300),
    ],
    calcola({ glicemia, insulina }) {
      const homa = (glicemia * insulina) / 405;
      return {
        righe: [{ etichetta: "HOMA-IR", valore: arr(homa, 2), unita: "" }],
        esito: { livello: "info", testo: "Non esiste un valore soglia universale: dipende dal dosaggio e dalla popolazione di riferimento." },
        nota: "Indice per uso epidemiologico e di ricerca; non è valido nei pazienti in terapia insulinica.",
        fonte: "Matthews DR et al., Diabetologia 1985;28:412-419.",
      };
    },
  },
];

export function calcolatoriPerProfilo(profilo) {
  return CALCOLATORI.filter((c) => c.pubblico.includes(profilo));
}

export function trovaCalcolatore(id) {
  return CALCOLATORI.find((c) => c.id === id);
}

/**
 * Valida e normalizza i dati in ingresso di un calcolatore.
 * Restituisce { valori } oppure { errori: [...] }.
 */
export function valida(calcolatore, dati) {
  const errori = [];
  const valori = {};
  if (dati === null || typeof dati !== "object" || Array.isArray(dati)) {
    return { errori: ["I dati devono essere un oggetto con i campi del calcolatore."] };
  }
  const noti = new Set(calcolatore.campi.map((c) => c.id));
  for (const chiave of Object.keys(dati)) {
    if (!noti.has(chiave)) errori.push(`Campo non previsto: «${chiave}».`);
  }
  for (const campo of calcolatore.campi) {
    const grezzo = dati[campo.id];
    const vuoto = grezzo === undefined || grezzo === null || grezzo === "";
    if (vuoto) {
      if (!campo.facoltativo) errori.push(`Manca il campo «${campo.etichetta}».`);
      continue;
    }
    if (campo.tipo === "numero") {
      const n = typeof grezzo === "string" ? Number(grezzo.replace(",", ".")) : grezzo;
      if (typeof n !== "number" || !Number.isFinite(n)) {
        errori.push(`«${campo.etichetta}» deve essere un numero.`);
      } else if (n < campo.min || n > campo.max) {
        errori.push(`«${campo.etichetta}» deve essere compreso tra ${campo.min} e ${campo.max} ${campo.unita}`.trim() + ".");
      } else {
        valori[campo.id] = n;
      }
    } else if (!campo.opzioni.some((o) => o.valore === grezzo)) {
      errori.push(`«${campo.etichetta}»: scegli una delle opzioni previste.`);
    } else {
      valori[campo.id] = grezzo;
    }
  }
  return errori.length ? { errori } : { valori };
}

/** Esegue un calcolatore: { ok: true, risultato } oppure { ok: false, errori }. */
export function esegui(id, dati) {
  const calcolatore = trovaCalcolatore(id);
  if (!calcolatore) return { ok: false, errori: [`Calcolatore sconosciuto: ${id}.`] };
  const { valori, errori } = valida(calcolatore, dati);
  if (errori) return { ok: false, errori };
  try {
    return { ok: true, risultato: calcolatore.calcola(valori) };
  } catch (errore) {
    return { ok: false, errori: [errore.message] };
  }
}

/** Definizione dello strumento da esporre al modello per un calcolatore. */
export function schemaStrumento(calcolatore) {
  const properties = {};
  for (const campo of calcolatore.campi) {
    properties[campo.id] =
      campo.tipo === "numero"
        ? {
            type: "number",
            description: `${campo.etichetta}${campo.unita ? ` in ${campo.unita}` : ""} (da ${campo.min} a ${campo.max})${campo.facoltativo ? ". Facoltativo." : ""}`,
          }
        : {
            type: "string",
            enum: campo.opzioni.map((o) => o.valore),
            description: `${campo.etichetta}. ${campo.opzioni.map((o) => `${o.valore} = ${o.testo}`).join("; ")}`,
          };
  }
  return {
    name: `calcola_${calcolatore.id}`,
    description: calcolatore.descrizione,
    input_schema: {
      type: "object",
      properties,
      required: calcolatore.campi.filter((c) => !c.facoltativo).map((c) => c.id),
      additionalProperties: false,
    },
  };
}
