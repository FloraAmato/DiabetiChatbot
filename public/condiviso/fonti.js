// Catalogo delle fonti usate dai due assistenti.
// Elenco controllato il 1 dicembre 2026. Modulo condiviso tra server e browser.

export const DATA_VERIFICA_FONTI = "1 dicembre 2026";

export const GRUPPI = {
  A1: { titolo: "Linee guida e documenti italiani", pubblico: "operatori" },
  A2: { titolo: "Linee guida internazionali", pubblico: "operatori" },
  B: { titolo: "Informazioni per pazienti e familiari", pubblico: "pazienti" },
  C1: { titolo: "Norme e documenti di indirizzo sull'IA in sanità", pubblico: "norme" },
  C2: { titolo: "Reporting e valutazione dei chatbot sanitari", pubblico: "norme" },
  C3: { titolo: "Studi su chatbot e LLM nel diabete", pubblico: "norme" },
};

const f = (gruppo, titolo, descrizione, link, extra = {}) => ({
  gruppo,
  titolo,
  descrizione,
  link: (Array.isArray(link) ? link : [link]).map((l) =>
    typeof l === "string" ? { etichetta: "Apri la fonte", url: l } : l,
  ),
  lingua: "it",
  ...extra,
});

export const FONTI = [
  // ---------- A1. Italia ----------
  f(
    "A1",
    "LG SID-AMD «La terapia del diabete mellito di tipo 2» (SNLG-ISS), versione dicembre 2022",
    "Obiettivi terapeutici, terapia nutrizionale, esercizio fisico, educazione, terapia farmacologica, monitoraggio glicemico. Ultima versione disponibile sul sito ISS.",
    "https://www.iss.it/documents/20126/8331678/LG_379_diabete_tipo2_ed2022",
    { anno: 2022 },
  ),
  f(
    "A1",
    "LG SID-AMD tipo 2, aggiornamento 2023 in inglese (Acta Diabetologica, PMC)",
    "Le stesse raccomandazioni in inglese, utili per allineare la terminologia con le fonti internazionali.",
    "https://pmc.ncbi.nlm.nih.gov/articles/PMC10290044",
    { anno: 2023, lingua: "en" },
  ),
  f(
    "A1",
    "LG AMD-SID-SIEDP «La terapia del diabete mellito di tipo 1» (SNLG-ISS), edizione giugno 2024",
    "17 raccomandazioni: terapia insulinica e microinfusori, monitoraggio del glucosio, attività fisica, nutrizione, obiettivi, trapianto di isole, educazione e transizione pediatria-adulto.",
    "https://www.iss.it/-/snlg-diabete-mellito-tipo1",
    { anno: 2024 },
  ),
  f(
    "A1",
    "Editoriale di sintesi sull'aggiornamento 2024 della LG tipo 1 (Il Diabete, vol. 37 n. 2, 2025)",
    "Riassume le novità, soprattutto sul monitoraggio del glucosio, con tabella delle raccomandazioni.",
    "https://www.ildiabeteonline.it/wp-content/uploads/2025/07/d-2-635-Il-Diabete-2025-Vol-37-N2-02-Linea-Guida-La-terapia-del-diabete-mellito-di-tipo-1.pdf",
    { anno: 2025 },
  ),
  f(
    "A1",
    "LG multisocietaria «La gestione del paziente adulto con diabete o con iperglicemia ricoverato in setting clinico non critico» (SNLG-ISS, febbraio 2023)",
    "Gestione in reparto anche da parte di non specialisti: utile per infermieri e medici di altre discipline.",
    "https://www.iss.it/documents/20126/8331678/LG-222_SIMI-et-al_Diabete-in-setting-non-critico",
    { anno: 2023 },
  ),
  f(
    "A1",
    "Standard italiani per la cura del diabete mellito 2018 (AMD-SID)",
    "Diagnosi, screening, prevenzione, complicanze, popolazioni specifiche.",
    "https://aemmedi.it/wp-content/uploads/2009/06/AMD-Standard-unico1.pdf",
    {
      anno: 2018,
      avviso:
        "Superato per la terapia farmacologica. Tutti i diritti riservati: la riproduzione richiede l'autorizzazione di AMD e SID.",
    },
  ),
  f(
    "A1",
    "«La terapia medica nutrizionale nel diabete mellito», Raccomandazioni ADI-AMD-SID 2013-2014",
    "Documento italiano di riferimento sulla nutrizione.",
    "https://www.aemmedi.it/files/Linee-guida_Raccomandazioni/2013/RAC_NUTRIZIONE_DEF_2013-2014.pdf",
    { anno: 2014, avviso: "Datato: da affiancare alle raccomandazioni europee EASD-DNSG 2023." },
  ),
  f(
    "A1",
    "LG italiana «La terapia del piede diabetico» (SID-AMD), scheda ISS",
    "Scheda della linea guida in valutazione presso l'ISS.",
    "https://www.iss.it/en/-/terapia-del-piede-diabetico_in-val",
    {
      anno: 2026,
      avviso:
        "Non ancora pubblicata: valutazione ISS conclusa con richiesta di emendamenti (stato a maggio 2026). Da ricontrollare.",
    },
  ),
  f(
    "A1",
    "Linee guida IWGDF 2019 sul piede diabetico, traduzione italiana del gruppo AMD-SID",
    "Prevenzione, scarico, arteriopatia, infezione, guarigione, classificazione.",
    "https://aemmedi.it/wp-content/uploads/2023/01/IWGDF_GL_Piede_2019_ld.pdf",
    { anno: 2019 },
  ),
  f(
    "A1",
    "Linee guida SIGO sulla gravidanza ad alto rischio, capitolo diabete gestazionale (Gyneco AOGOI n. 3/2026)",
    "Screening, fattori di rischio, stile di vita, sorveglianza, timing del parto, OGTT post-partum.",
    "https://www.aogoi.it/wp-content/uploads/2026/05/diabete-gestazionale-mellito.pdf",
    { anno: 2026, avviso: "Estratto parziale." },
  ),
  f(
    "A1",
    "Nota AIFA 100, aggiornamento in vigore dal 19 luglio 2025",
    "Prescrizione di SGLT2i, GLP-1 RA, DPP4i e doppi agonisti GIP/GLP-1 nel diabete tipo 2. Scheda obbligatoria solo per GLP-1 RA e GIP/GLP-1.",
    [
      { etichetta: "Aggiornamento", url: "https://www.aifa.gov.it/-/diabete-mellito-tipo2-aggiornamento-nota-aifa-100" },
      { etichetta: "Nota 100", url: "https://www.aifa.gov.it/nota-100" },
    ],
    { anno: 2025 },
  ),
  f(
    "A1",
    "Piano sulla malattia diabetica (Accordo Stato-Regioni, 6 dicembre 2012)",
    "Quadro organizzativo nazionale dell'assistenza diabetologica e della gestione integrata.",
    "https://www.epicentro.iss.it/igea/strumenti/documentiPNDiabete",
    { anno: 2012 },
  ),
  f(
    "A1",
    "Relazione al Parlamento sul diabete mellito, anno 2024 (Ministero della Salute, trasmessa il 3 ottobre 2025)",
    "Dati epidemiologici italiani, uso dei farmaci, prevenzione, iniziative nazionali.",
    "https://documenti.camera.it/_dati/leg19/lavori/documentiparlamentari/indiceetesti/063/003_RS/INTERO_COM.pdf",
    { anno: 2025 },
  ),
  f(
    "A1",
    "Regione Emilia-Romagna, Linee di indirizzo sull'appropriato utilizzo dei dispositivi medici per automonitoraggio e autogestione del diabete (dicembre 2024)",
    "Esempio regionale recente su sensori, microinfusori e criteri d'uso.",
    "https://salute.regione.emilia-romagna.it/farmaci/dispositivi-medici/linea-di-indirizzo-dm-diabete.pdf/@@download/file/Linea%20di%20Indirizzo%20DM%20Diabete.pdf",
    { anno: 2024, avviso: "Documento regionale: non è valido per le altre Regioni." },
  ),
  f(
    "A1",
    "Linee guida ESC 2023 sulle malattie cardiovascolari nei pazienti diabetici, traduzione italiana (G Ital Cardiol 2024;25(1 Suppl 1):e1-e103)",
    "DOI 10.1714/4162.41558. Scheda PubMed.",
    "https://www.pubmed.gov/38140986/",
    { anno: 2024 },
  ),

  // ---------- A2. Internazionali ----------
  f(
    "A2",
    "ADA «Standards of Care in Diabetes - 2026» (Diabetes Care 2026;49 Suppl 1)",
    "Riferimento internazionale aggiornato ogni anno: l'edizione 2026 è uscita l'8 dicembre 2025, la 2027 è attesa.",
    [
      { etichetta: "Introduzione e metodologia", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12690168" },
      { etichetta: "Sintesi delle revisioni", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12690167" },
      { etichetta: "Sez. 1 - Qualità dell'assistenza", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12690171" },
      { etichetta: "Sez. 3 - Prevenzione", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12690170" },
      { etichetta: "Sez. 4 - Valutazione medica e comorbilità", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12690184" },
      { etichetta: "Sez. 5 - Comportamenti, nutrizione, benessere", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12690188" },
      { etichetta: "Sez. 9 - Terapia farmacologica", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12690185" },
      { etichetta: "Sez. 10 - Malattia cardiovascolare", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12690187" },
      { etichetta: "Sez. 13 - Anziani", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12690186" },
    ],
    { anno: 2026, lingua: "en" },
  ),
  f(
    "A2",
    "Consensus ADA/EASD 2022, gestione dell'iperglicemia nel diabete tipo 2",
    "Approccio centrato sulla persona, peso, protezione cardiorenale, implementazione.",
    "https://pmc.ncbi.nlm.nih.gov/articles/PMC9510507/",
    { anno: 2022, lingua: "en" },
  ),
  f(
    "A2",
    "Consensus ADA/EASD 2021, gestione del diabete tipo 1 nell'adulto",
    "Diagnosi, obiettivi, educazione, monitoraggio, terapia insulinica, ipoglicemia, nutrizione, tecnologie.",
    "https://pmc.ncbi.nlm.nih.gov/articles/PMC8481000",
    { anno: 2021, lingua: "en" },
  ),
  f(
    "A2",
    "EASD-DNSG 2023, Evidence-based European recommendations for the dietary management of diabetes (Diabetologia 2023;66:965-985)",
    "Raccomandazioni nutrizionali europee: pattern alimentari, carboidrati, grassi, alimenti processati, peso, remissione del tipo 2.",
    "https://link.springer.com/doi/10.1007/s00125-023-05894-8",
    { anno: 2023, lingua: "en" },
  ),
  f(
    "A2",
    "EASD 2026, Clinical practice guideline sul diabetes distress negli adulti con tipo 1 o tipo 2 (Diabetologia, settembre 2026)",
    "Valutazione di routine e interventi psicologici, tecnologici e di supporto tra pari.",
    [
      { etichetta: "Linea guida", url: "https://link.springer.com/article/10.1007/s00125-026-06840-0" },
      { etichetta: "Comunicato", url: "https://www.eurekalert.org/news-releases/1144186" },
    ],
    { anno: 2026, lingua: "en" },
  ),
  f(
    "A2",
    "ESC 2023, Guidelines for the management of cardiovascular disease in patients with diabetes",
    "Stratificazione del rischio (SCORE2-Diabetes), scompenso, malattia renale.",
    "https://www.escardio.org/guidelines/clinical-practice-guidelines/all-esc-practice-guidelines/cvd-and-diabetes/",
    { anno: 2023, lingua: "en", avviso: "Riuso soggetto a permesso dell'editore." },
  ),
  f(
    "A2",
    "KDIGO 2022, Clinical Practice Guideline for Diabetes Management in Chronic Kidney Disease",
    "13 raccomandazioni e 52 practice point su diabete e malattia renale cronica.",
    [
      { etichetta: "Linea guida KDIGO", url: "https://kdigo.org/wp-content/uploads/2023/12/KDIGO-2022-Diabetes-Guideline.pdf" },
      { etichetta: "Consensus ADA-KDIGO 2022", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9870667" },
    ],
    { anno: 2022, lingua: "en" },
  ),
  f(
    "A2",
    "ISPAD Clinical Practice Consensus Guidelines 2024 (bambini, adolescenti, giovani adulti)",
    "Linee guida pediatriche internazionali: monitoraggio, tecnologie, tipo 2 nei giovani, screening e stadiazione del tipo 1.",
    [
      { etichetta: "Editoriale", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11854966" },
      { etichetta: "Monitoraggio del glucosio", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11854985/" },
      { etichetta: "Microinfusori e sistemi AID", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11854989" },
      { etichetta: "Diabete tipo 2 nei giovani", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11854986" },
      { etichetta: "Screening e stadiazione del tipo 1", url: "https://pmc.ncbi.nlm.nih.gov/articles/11854978/" },
    ],
    { anno: 2024, lingua: "en" },
  ),
  f(
    "A2",
    "IDF 2025, Global Clinical Practice Recommendations for Managing Type 2 Diabetes",
    "Distingue cura ottimale e cura di base.",
    "https://idf.org/what-we-do/education/idf-clinical-practice-recommendations-for-type-2-diabetes-2025",
    { anno: 2025, lingua: "en", avviso: "Download con modulo di registrazione." },
  ),
  f(
    "A2",
    "IWGDF 2023, Practical guidelines on the prevention and management of diabetes-related foot disease",
    "Aggiornamento 2023 di tutte le linee guida sul piede, in attesa della LG italiana.",
    "https://hal.univ-lille.fr/hal-04542124/document",
    { anno: 2023, lingua: "en" },
  ),

  // ---------- B. Pazienti ----------
  f(
    "B",
    "Ministero della Salute, Diabete mellito tipo 2 (pagina aggiornata il 24 aprile 2026)",
    "Cos'è, fattori di rischio, prevenzione, terapia, in linguaggio semplice.",
    "https://www.salute.gov.it/new/it/tema/diabete/diabete-mellito-tipo-2/",
    { anno: 2026, avviso: "Il sito blocca gli accessi automatici: la pagina va consultata direttamente." },
  ),
  f(
    "B",
    "ISS EpiCentro, Diabete: informazioni generali",
    "Tipi di diabete, sintomi, diagnosi, complicanze, terapia.",
    "https://www.epicentro.iss.it/diabete/",
  ),
  f(
    "B",
    "ISS Progetto IGEA, Che cos'è il diabete",
    "Scheda divulgativa su tipi, diagnosi e complicanze.",
    "https://www.epicentro.iss.it/igea/diabete",
    { avviso: "Contenuti non recenti." },
  ),
  f(
    "B",
    "IDF Europe, «Convivere con il diabete: si può! Guida per la responsabilizzazione delle persone con diabete» (2016)",
    "Nutrizione, attività fisica, automonitoraggio, iniezioni, ipoglicemia, pressione arteriosa, cura dei piedi, reti sociali.",
    "https://idf.org/europe/media/uploads/sites/2/2023/05/Updated_Web_correct.pdf",
    { anno: 2016 },
  ),
  f(
    "B",
    "AGD Italia, «A scuola col diabete: chi deve fare cosa, come e quando»",
    "Sintesi del Documento strategico preparato con Ministero della Salute e Ministero dell'Istruzione per l'inserimento a scuola di bambini e ragazzi con diabete.",
    "https://www.diabete.com/wp-content/uploads/2023/04/OK_AGDI-SINTESI-DOCUMENTO-STRATEGICO-min.pdf",
    { anno: 2023 },
  ),
  f(
    "B",
    "Manifesto dei diritti e dei doveri della persona con diabete (revisione aprile 2020)",
    "Diritti, doveri e ambiti sociali, condiviso da società scientifiche e associazioni di persone con diabete.",
    "https://aemmedi.it/wp-content/uploads/2020/04/manifesto-diritti-e-doveri-aprile-2020.pdf",
    { anno: 2020 },
  ),
  f(
    "B",
    "Manuale MSD, versione per i pazienti: Diabete mellito di tipo 2",
    "Cause, sintomi, diagnosi, trattamento in linguaggio divulgativo.",
    "https://www.msdmanuals.com/it/casa/disturbi-ormonali-e-metabolici/diabete-mellito-e-bassi-livelli-di-zucchero-nel-sangue-ipoglicemia/diabete-mellito-di-tipo-2",
    { avviso: "Testo protetto da copyright." },
  ),
  f(
    "B",
    "Manuale MSD, versione per i pazienti: Diabete mellito di tipo 1",
    "Cause, sintomi, diagnosi, trattamento in linguaggio divulgativo.",
    "https://www.msdmanuals.com/it/casa/disturbi-ormonali-e-metabolici/diabete-mellito-dm-e-disturbi-del-metabolismo-degli-zuccheri-nel-sangue/diabete-mellito-dm",
    { avviso: "Testo protetto da copyright." },
  ),
  f(
    "B",
    "Regione Lombardia, Diabete: informazioni e prevenzione (scheda informativa, novembre 2025)",
    "Scheda sintetica con mini guida scaricabile sull'iperglicemia.",
    "https://www.regione.lombardia.it/sanita/prevenzione-e-stili-di-vita/diabete--informazioni-e-prevenzione-a-tutela-della-salute",
    { anno: 2025 },
  ),
  f(
    "B",
    "NIDDK (NIH), Diabetes: informazioni per pazienti",
    "Schede su gestione, alimentazione, farmaci, complicanze. Contenuti in gran parte liberi da copyright, con obbligo di citare la fonte.",
    [
      { etichetta: "Schede NIDDK", url: "https://www.niddk.nih.gov/health-information/diabetes" },
      { etichetta: "Condizioni d'uso", url: "https://www.niddk.nih.gov/copyright" },
    ],
    { lingua: "en" },
  ),
  f(
    "B",
    "ISS EpiCentro, link utili sul diabete",
    "Elenco ragionato di associazioni e siti (anche NHS e Diabetes UK) da cui ricavare altro materiale divulgativo.",
    "https://www.epicentro.iss.it/igea/strumenti/link",
  ),

  // ---------- C. Norme e metodi ----------
  f(
    "C1",
    "AI Act (Reg. UE 2024/1689) dopo il Digital Omnibus, sintesi delle scadenze",
    "Obbligo di trasparenza dell'art. 50 (dichiarare che si parla con un'IA) dal 2 agosto 2026; obblighi per l'alto rischio rinviati.",
    "https://cdp.cooley.com/digital-ai-omnibus-delays-key-deadlines-introduces-new-rules/",
    { lingua: "en" },
  ),
  f(
    "C1",
    "MDCG 2019-11 rev.1 (giugno 2025), qualificazione e classificazione del software come dispositivo medico",
    "Serve a stabilire se un chatbot è un dispositivo medico e di quale classe, in base alla destinazione d'uso.",
    "https://health.ec.europa.eu/latest-updates/update-mdcg-2019-11-rev1-qualification-and-classification-software-regulation-eu-2017745-and-2025-06-17_en",
    { anno: 2025, lingua: "en" },
  ),
  f(
    "C1",
    "MDCG 2025-6 / AIB 2025-1 (giugno 2025), FAQ sul rapporto tra MDR/IVDR e AI Act",
    "Chiarisce quando un dispositivo medico basato su IA è anche sistema ad alto rischio per l'AI Act.",
    "https://health.ec.europa.eu/latest-updates/mdcg-2025-6-faq-interplay-between-medical-devices-regulation-vitro-diagnostic-medical-devices-2025-06-19_en",
    { anno: 2025, lingua: "en" },
  ),
  f(
    "C1",
    "Legge 23 settembre 2025, n. 132, disposizioni e deleghe al Governo in materia di intelligenza artificiale",
    "Articoli 7-10 sull'uso dell'IA in sanità.",
    [
      { etichetta: "Testo su Normattiva", url: "https://www.normattiva.it/eli/id/2025/09/25/25G00143" },
      { etichetta: "Sintesi FNOMCeO", url: "https://portale.fnomceo.it/wp-content/uploads/2025/09/COM-92-2025.pdf" },
    ],
    { anno: 2025 },
  ),
  f(
    "C1",
    "Garante privacy, Decalogo per la realizzazione di servizi sanitari nazionali attraverso sistemi di IA (ottobre 2023)",
    "Trasparenza, supervisione umana, non discriminazione algoritmica, basi giuridiche, valutazione d'impatto.",
    "https://www.garanteprivacy.it/web/guest/home/docweb/-/docweb-display/docweb/9938038",
    { anno: 2023 },
  ),
  f(
    "C1",
    "OMS, Ethics and governance of artificial intelligence for health: guidance on large multi-modal models (2024)",
    "Oltre 40 raccomandazioni su sviluppo e uso di modelli generativi in sanità, compreso l'uso diretto da parte dei pazienti.",
    "https://www.who.int/publications-detail-redirect/9789240084759",
    { anno: 2024, lingua: "en" },
  ),
  f(
    "C2",
    "CHART statement (BMC Medicine 2025)",
    "Linea guida di reporting per gli studi sui chatbot che danno consigli di salute: checklist di 12 voci e 39 sottovoci.",
    "https://link.springer.com/article/10.1186/s12916-025-04274-w",
    { anno: 2025, lingua: "en" },
  ),
  f(
    "C2",
    "TRIPOD-LLM (Nature Medicine 2025)",
    "Linea guida di reporting per studi con LLM in sanità: 19 voci principali e 50 sottovoci.",
    "https://pubmed.ncbi.nlm.nih.gov/39779929/",
    { anno: 2025, lingua: "en" },
  ),
  f(
    "C3",
    "Kelly et al., J Med Internet Res 2025: chatbot RAG per l'alfabetizzazione sanitaria sul diabete tipo 2",
    "Sviluppo con prompt fisso e documenti di riferimento validati, valutazione di credibilità clinica.",
    "https://www.jmir.org/2025/1/e70131",
    { anno: 2025, lingua: "en" },
  ),
  f(
    "C3",
    "J Med Internet Res 2024: framework RISE",
    "RAG per migliorare le risposte degli LLM nell'educazione sul diabete; accuratezza valutata dai clinici, comprensibilità dai pazienti.",
    "https://jmir.org/2024/1/e58041",
    { anno: 2024, lingua: "en" },
  ),
  f(
    "C3",
    "Diabetes Res Clin Pract 2025: «Diabetes Help GPT»",
    "Strumento per operatori sanitari costruito su 65 fonti e valutato con 420 domande.",
    "https://pubmed.ncbi.nlm.nih.gov/40850507/",
    { anno: 2025, lingua: "en" },
  ),
  f(
    "C3",
    "J Med Internet Res 2026: counseling sul monitoraggio in continuo del glucosio con LLM e RAG",
    "Confronto mascherato con risposte di clinici, valutate su sei dimensioni di qualità.",
    "https://www.jmir.org/2026/1/e98519",
    { anno: 2026, lingua: "en" },
  ),
  f(
    "C3",
    "DTalksBot (JMIR, 2025): studio qualitativo con pazienti e clinici",
    "Bisogni informativi dei pazienti e confini d'uso di un chatbot generativo per il diabete.",
    "https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12658402/",
    { anno: 2025, lingua: "en" },
  ),
];

/** Fonti consultabili da un profilo: gli operatori vedono anche quelle divulgative. */
export function fontiPerProfilo(profilo) {
  const gruppi = profilo === "operatori" ? ["A1", "A2", "B"] : ["B"];
  return FONTI.filter((x) => gruppi.includes(x.gruppo));
}

/** Domini (senza www) delle fonti di un profilo, per limitare la ricerca web. */
export function dominiPerProfilo(profilo) {
  const domini = new Set();
  for (const fonte of fontiPerProfilo(profilo)) {
    for (const { url } of fonte.link) {
      domini.add(new URL(url).hostname.replace(/^www\./, ""));
    }
  }
  return [...domini].sort();
}
