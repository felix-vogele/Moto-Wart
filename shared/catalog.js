/*
 * MotoWart – © 2026 Felix Vogele. All rights reserved.
 * https://github.com/felix-vogele/Moto-Wart
 */
// Gemeinsame Definitionen für Frontend (src/) und Serverless Functions (api/).
// Die Motorrad-Modelle und ihre Intervalle liegen in Supabase (Tabellen
// bike_models und bike_model_parts, siehe supabase/schema.sql).

// ---- Teile-Namen (mehrsprachig) ----
// Neue Teile hier UND in den check-Constraints in supabase/schema.sql ergänzen.
export const PART_NAMES = {
  oil: { de: "Öl & Filter", en: "Oil & filter" },
  chain: { de: "Kette schmieren/spannen", en: "Chain lube/tension" },
  chain_replace: { de: "Kette & Ritzel", en: "Chain & sprockets" },
  brake_fluid: { de: "Bremsflüssigkeit", en: "Brake fluid" },
  valve: { de: "Ventilspiel", en: "Valve clearance" },
  tires: { de: "Reifen", en: "Tires" },
};

export const PART_IDS = Object.keys(PART_NAMES);

// Richtwerte zum Vorbelegen, wenn jemand ein nicht gelistetes Modell mit
// eigenen Intervallen anlegt. Sollten mit dem Fahrerhandbuch abgeglichen werden.
export const DEFAULT_CUSTOM_INTERVALS = {
  oil: { everyKm: 6000, everyMonths: 12 },
  chain: { everyKm: 500, everyMonths: null },
  chain_replace: { everyKm: 20000, everyMonths: null },
  brake_fluid: { everyKm: null, everyMonths: 24 },
  valve: { everyKm: 24000, everyMonths: null },
  tires: { everyKm: 8000, everyMonths: 60 },
};

// Wandelt Intervall-Zeilen aus der DB ({ part_id, every_km, every_months })
// in die Form um, mit der die App rechnet. Teile ohne Intervall fallen raus.
export function toParts(rows) {
  return (rows || [])
    .filter((r) => PART_NAMES[r.part_id] && (r.every_km || r.every_months))
    .map((r) => ({ id: r.part_id, everyKm: r.every_km || null, everyMonths: r.every_months || null }))
    .sort((a, b) => PART_IDS.indexOf(a.id) - PART_IDS.indexOf(b.id));
}
