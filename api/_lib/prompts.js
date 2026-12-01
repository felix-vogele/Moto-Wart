/*
 * MotoWart – © 2026 Felix Vogele. All rights reserved.
 * https://github.com/felix-vogele/Moto-Wart
 */
// api/_lib/prompts.js
// Die Prompts werden ausschließlich hier gebaut. Der Client schickt nur
// Rohdaten (Modell, km, Foto, Symptomtext) — so lässt sich die API nicht als
// allgemeiner Gemini-Proxy missbrauchen.

import { PART_NAMES } from "../../shared/catalog.js";

// Eigene Modelle dürfen ohne Namen gespeichert sein.
function labelOf(bike, lang) {
  return bike.label || (lang === "de" ? "Motorrad, Modell unbekannt" : "motorcycle, model unknown");
}

export function buildScanPrompt(bike, lang) {
  const partList = bike.parts.map((p) => `- ${p.id}: ${PART_NAMES[p.id][lang]}`).join("\n");

  return lang === "de"
    ? `Das ist ein Servicebericht oder eine Werkstattrechnung für ein Motorrad (${labelOf(bike, lang)}).\n\nLies den Beleg und ordne die durchgeführten Arbeiten diesen bekannten Teilen zu:\n${partList}\n\nAntworte AUSSCHLIESSLICH mit einem JSON-Objekt im Format:\n{\n  "serviceDate": "YYYY-MM-DD oder null, falls nicht erkennbar",\n  "serviceKm": Zahl oder null, falls nicht erkennbar,\n  "matchedParts": ["id1", "id2", ...]\n}\n\nWenn der Beleg unleserlich ist oder kein Servicebericht zu sein scheint, setze matchedParts auf eine leere Liste.`
    : `This is a service report or workshop invoice for a motorcycle (${labelOf(bike, lang)}).\n\nRead the receipt and match the completed work to these known parts:\n${partList}\n\nRespond ONLY with a JSON object in this format:\n{\n  "serviceDate": "YYYY-MM-DD or null if not recognizable",\n  "serviceKm": number or null if not recognizable,\n  "matchedParts": ["id1", "id2", ...]\n}\n\nIf the receipt is illegible or doesn't appear to be a service report, set matchedParts to an empty list.`;
}

export function buildSymptomPrompt(bike, km, symptom, lang) {
  if (lang === "de") {
    const kmText = km != null ? `${km} km` : "unbekannt";
    return `Du bist ein erfahrener Motorrad-Mechaniker. Ein Fahrer eines ${labelOf(bike, lang)} (aktueller Kilometerstand: ${kmText}) beschreibt folgendes Problem: "${symptom}"\n\nAntworte in maximal 4 kurzen Absätzen auf Deutsch:\n1. Die wahrscheinlichste(n) Ursache(n)\n2. Ob es sicher ist, weiterzufahren\n3. Was der Fahrer selbst prüfen kann\n4. Ob und wann ein Werkstattbesuch nötig ist\n\nSei konkret und praxisnah, keine allgemeinen Floskeln. Beantworte nur Fragen zum Motorrad.`;
  }
  const kmText = km != null ? `${km} km` : "unknown";
  return `You are an experienced motorcycle mechanic. A rider of a ${labelOf(bike, lang)} (current mileage: ${kmText}) describes the following problem: "${symptom}"\n\nAnswer in at most 4 short paragraphs, in English:\n1. The most likely cause(s)\n2. Whether it's safe to keep riding\n3. What the rider can check themselves\n4. Whether and when a workshop visit is needed\n\nBe concrete and practical, no generic filler. Only answer questions about the motorcycle.`;
}
