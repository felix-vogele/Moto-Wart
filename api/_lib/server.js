/*
 * MotoWart – © 2026 Felix Vogele. All rights reserved.
 * https://github.com/felix-vogele/Moto-Wart
 */
// api/_lib/server.js
// Gemeinsame Helfer für die Serverless Functions. Dateien in Ordnern mit
// "_"-Prefix werden von Vercel nicht als eigene Route ausgeliefert.

import { toParts } from "../../shared/catalog.js";

// Modelle in Reihenfolge: Ist eines überlastet, zu langsam oder abgeschaltet,
// wird das nächste versucht. Per GEMINI_MODELS (kommagetrennt) überschreibbar.
// Die Lite-Modelle sind im Free-Tier meist auch dann erreichbar, wenn die
// großen Flash-Modelle überlastet sind.
const GEMINI_MODELS = (
  process.env.GEMINI_MODELS || "gemini-3.5-flash,gemini-3.5-flash-lite,gemini-3.1-flash-lite"
)
  .split(",")
  .map((m) => m.trim())
  .filter(Boolean);
// Drei Versuche müssen ins Vercel-Limit (maxDuration 60 s in vercel.json) passen.
const ATTEMPT_TIMEOUT_MS = 15_000;

// Modell, Intervalle und km-Stand des Nutzers in einer Abfrage.
const BIKE_SELECT =
  "km,custom_label," +
  "bike_models(label,bike_model_parts(part_id,every_km,every_months))," +
  "custom_intervals(part_id,every_km,every_months)";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Lädt ein Motorrad des eingeloggten Nutzers mit dessen eigenem Token —
// Row Level Security sorgt dafür, dass nur eigene Bikes zurückkommen.
// Ohne gültige bikeId wird das älteste Bike genommen.
// Ein ungültiges Token lehnt Supabase mit 401 ab, damit ist das zugleich
// die Login-Prüfung. Ergebnis: { status, bike? } mit
// bike = { label, parts, km }.
export async function loadUserBike(req, bikeId) {
  const token = (req.headers.authorization || "").replace(/^Bearer /, "");
  if (!token) return { status: 401 };

  const res = await fetch(
    `${process.env.SUPABASE_URL}/rest/v1/bikes?select=${encodeURIComponent(BIKE_SELECT)}` +
      (typeof bikeId === "string" && UUID_RE.test(bikeId) ? `&id=eq.${bikeId}` : "") +
      "&order=created_at.asc&limit=1",
    {
      headers: {
        Authorization: `Bearer ${token}`,
        apikey: process.env.SUPABASE_ANON_KEY,
      },
    }
  );
  if (res.status === 401 || res.status === 403) return { status: 401 };
  if (!res.ok) return { status: 502 };

  const [row] = await res.json();
  // Kein Bike sichtbar = nicht eingeloggt (z.B. anon-Key als Token) oder noch nicht angelegt.
  if (!row) return { status: 401 };

  const model = row.bike_models;
  return {
    status: 200,
    bike: {
      label: model?.label ?? row.custom_label ?? null,
      parts: toParts(model ? model.bike_model_parts : row.custom_intervals),
      km: row.km,
    },
  };
}

// Schickt eine Anfrage an Gemini und gibt nur den Antworttext zurück.
// Der GEMINI_API_KEY steht NUR hier als Server-Env-Variable.
// Fehler tragen `status`: 503 = KI gerade nicht verfügbar, 502 = sonstiger Fehler.
export async function callGemini(parts, generationConfig) {
  let lastErr;
  for (const model of GEMINI_MODELS) {
    try {
      return await requestGemini(model, parts, generationConfig);
    } catch (err) {
      lastErr = err;
      if (!err.retryable) break;
      console.warn(`Gemini ${model} not usable (${err.message}), trying next model`);
    }
  }
  throw lastErr;
}

async function requestGemini(model, parts, generationConfig) {
  let response;
  try {
    response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": process.env.GEMINI_API_KEY,
      },
      body: JSON.stringify({ contents: [{ parts }], ...(generationConfig && { generationConfig }) }),
      signal: AbortSignal.timeout(ATTEMPT_TIMEOUT_MS),
    });
  } catch (cause) {
    // Timeout oder Verbindungsabbruch
    throw Object.assign(new Error(`${model}: ${cause.message}`), { status: 503, retryable: true });
  }

  const data = await response.json().catch(() => ({}));
  const text = data?.candidates?.[0]?.content?.parts?.find((p) => typeof p.text === "string" && !p.thought)?.text;
  if (!response.ok || !text) {
    // 429/503 = überlastet, 404 = Modell abgeschaltet → nächstes Modell probieren
    const busy = response.status === 429 || response.status === 503;
    throw Object.assign(new Error(`${model}: ${data?.error?.message || "Empty Gemini response"}`), {
      status: busy ? 503 : 502,
      retryable: busy || response.status === 404,
    });
  }
  return text;
}

export function normalizeLang(lang) {
  return lang === "en" ? "en" : "de";
}
