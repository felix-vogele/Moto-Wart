/*
 * MotoWart – © 2026 Felix Vogele. All rights reserved.
 * https://github.com/felix-vogele/Moto-Wart
 */
// api/scan-receipt.js
// Läuft serverseitig (Vercel Serverless Function / Node runtime).
// Nimmt ein Beleg-Foto entgegen und gibt die erkannten Wartungsdaten als
// geprüftes Objekt zurück: { serviceDate, serviceKm, matchedParts }.
// Modell und Teile-Liste liest der Server selbst aus dem Bike des Nutzers.

import { loadUserBike, callGemini, normalizeLang } from "./_lib/server.js";
import { buildScanPrompt } from "./_lib/prompts.js";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  // Nutzer muss eingeloggt sein, damit nicht jeder anonym auf Kosten
  // deines API-Keys scannen kann.
  const { status, bike } = await loadUserBike(req, req.body?.bikeId);
  if (!bike) {
    return res.status(status).json({ error: "Could not load bike" });
  }

  const { base64, mediaType, lang } = req.body || {};
  if (typeof base64 !== "string" || !base64) {
    return res.status(400).json({ error: "Missing or invalid input" });
  }
  if (!ALLOWED_TYPES.includes(mediaType)) {
    return res.status(400).json({ error: "Unsupported image type" });
  }
  // Vercel begrenzt den Request-Body auf ~4.5 MB; das Frontend verkleinert
  // Fotos vorher, das hier ist nur die Absicherung.
  if (base64.length > 4_000_000) {
    return res.status(413).json({ error: "Image too large" });
  }
  // Ohne Wartungsintervalle gibt es nichts, dem man Arbeiten zuordnen könnte.
  if (bike.parts.length === 0) {
    return res.status(200).json({ serviceDate: null, serviceKm: null, matchedParts: [] });
  }

  try {
    const text = await callGemini(
      [
        { text: buildScanPrompt(bike, normalizeLang(lang)) },
        { inline_data: { mime_type: mediaType, data: base64 } },
      ],
      // Beleg ablesen braucht kaum "Nachdenken" — spart viel Wartezeit.
      { responseMimeType: "application/json", thinkingConfig: { thinkingLevel: "low" } }
    );

    const parsed = JSON.parse(text);
    const knownIds = new Set(bike.parts.map((p) => p.id));
    const serviceKm = Number.isFinite(parsed.serviceKm) ? Math.round(parsed.serviceKm) : null;
    const serviceDate =
      typeof parsed.serviceDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(parsed.serviceDate)
        ? parsed.serviceDate
        : null;
    const matchedParts = Array.isArray(parsed.matchedParts)
      ? parsed.matchedParts.filter((id) => knownIds.has(id))
      : [];

    return res.status(200).json({ serviceDate, serviceKm, matchedParts });
  } catch (err) {
    console.error("scan-receipt error", err);
    return res.status(err.status || 500).json({ error: "Gemini request failed" });
  }
}
