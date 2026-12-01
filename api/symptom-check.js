/*
 * MotoWart – © 2026 Felix Vogele. All rights reserved.
 * https://github.com/felix-vogele/Moto-Wart
 */
// api/symptom-check.js
// Läuft serverseitig (Vercel Serverless Function / Node runtime).
// Nimmt eine Symptombeschreibung entgegen und gibt { text } zurück.
// Modell und km-Stand liest der Server selbst aus dem Bike des Nutzers.

import { loadUserBike, callGemini, normalizeLang } from "./_lib/server.js";
import { buildSymptomPrompt } from "./_lib/prompts.js";

const MAX_SYMPTOM_LENGTH = 1000;

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { status, bike } = await loadUserBike(req, req.body?.bikeId);
  if (!bike) {
    return res.status(status).json({ error: "Could not load bike" });
  }

  const { symptom, lang } = req.body || {};
  const cleanSymptom = typeof symptom === "string" ? symptom.trim() : "";
  if (!cleanSymptom || cleanSymptom.length > MAX_SYMPTOM_LENGTH) {
    return res.status(400).json({ error: "Missing or invalid input" });
  }

  try {
    const text = await callGemini([
      { text: buildSymptomPrompt(bike, bike.km, cleanSymptom, normalizeLang(lang)) },
    ]);
    return res.status(200).json({ text });
  } catch (err) {
    console.error("symptom-check error", err);
    return res.status(err.status || 500).json({ error: "Gemini request failed" });
  }
}
