/*
 * MotoWart – © 2026 Felix Vogele. All rights reserved.
 * https://github.com/felix-vogele/Moto-Wart
 */
// api/keepalive.js
// Wird einmal täglich vom Vercel-Cron aufgerufen (siehe vercel.json), damit
// das Supabase-Projekt im Gratis-Tarif nicht nach 7 Tagen ohne Anfrage pausiert.
// Vercel schickt dabei "Authorization: Bearer <CRON_SECRET>" mit — ohne
// passendes Secret wird nichts abgefragt.

export default async function handler(req, res) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.authorization !== `Bearer ${secret}`) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  // Kleinste echte Datenbankabfrage: ein Eintrag aus dem öffentlichen Katalog.
  const response = await fetch(`${process.env.SUPABASE_URL}/rest/v1/bike_models?select=key&limit=1`, {
    headers: { apikey: process.env.SUPABASE_ANON_KEY },
  });
  if (!response.ok) {
    console.error("keepalive error", response.status);
    return res.status(502).json({ error: "Supabase not reachable" });
  }
  return res.status(200).json({ ok: true });
}
