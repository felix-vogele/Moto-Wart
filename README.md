# MotoWart – Multi-User-Version

Diese Version läuft **nicht** in der Claude-Artefakt-Umgebung, sondern als
eigenständige Web-App mit echten Nutzerkonten. Architektur:

- **Frontend**: React + Vite, spricht per `@supabase/supabase-js` direkt mit
  Supabase (Login, Lesen/Schreiben der eigenen Daten — abgesichert per
  Row Level Security, siehe `supabase/schema.sql`).
- **Backend**: zwei kleine Vercel Serverless Functions (`api/scan-receipt.js`,
  `api/symptom-check.js`), die als Proxy zur Google Gemini API dienen (kostenlose
  Free-Tier-Stufe). Nur hier liegt der geheime `GEMINI_API_KEY`. Die Prompts
  werden ausschließlich serverseitig gebaut (`api/_lib/prompts.js`) — der
  Client schickt nur Foto bzw. Symptomtext; Modell, Wartungsintervalle und
  km-Stand liest der Server mit dem Token des Nutzers selbst aus Supabase.
  So lässt sich die API nicht als allgemeiner Gemini-Zugang missbrauchen.
- **Datenbank/Auth**: Supabase (Postgres + Auth in einem, kostenloser Tarif
  reicht für den Start).

## Setup

### 1. Supabase-Projekt anlegen
1. Auf [supabase.com](https://supabase.com) ein neues Projekt erstellen.
2. Im SQL Editor den Inhalt von `supabase/schema.sql` ausführen — legt
   Katalog (`bike_models`, `bike_model_parts`) und Nutzerdaten (`bikes`,
   `custom_intervals`, `service_history`) inkl. Row-Level-Security an.
   **Bestehendes Projekt?** Einfach dieselbe Datei erneut ausführen — sie ist
   wiederholbar und bringt ältere Installationen ohne Datenverlust auf den
   aktuellen Stand.
3. Unter *Project Settings → API* die `Project URL` und den `anon public`
   Key kopieren.
4. Unter *Authentication → Providers* ist E-Mail/Passwort standardmäßig
   aktiv; für den Start reicht das (ggf. "Confirm email" in den Settings
   deaktivieren, damit Testkonten sofort nutzbar sind).

### 2. Projekt lokal einrichten
```bash
npm install
cp .env.example .env
```
Trage in `.env` die `VITE_SUPABASE_URL` und `VITE_SUPABASE_ANON_KEY` ein.

### 3. Bei Vercel deployen
1. Repo zu GitHub pushen, dann auf [vercel.com](https://vercel.com) importieren
   (erkennt Vite automatisch).
2. In den Vercel *Project Settings → Environment Variables* eintragen:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `SUPABASE_URL` (gleicher Wert wie oben)
   - `SUPABASE_ANON_KEY` (gleicher Wert wie oben)
   - `GEMINI_API_KEY` — dein kostenloser Gemini API-Key von aistudio.google.com/apikey
     (**nur** hier, nie mit `VITE_`-Prefix, sonst landet er im Frontend-Bundle!)
   - `CRON_SECRET` — beliebiger langer Zufallswert, schützt `/api/keepalive`
3. Deploy anstoßen. Die `/api/*`-Routen werden automatisch als Serverless
   Functions erkannt.

### 4. Lokal mit Backend testen
`vite` allein kennt die `/api`-Routen nicht. Für lokale Tests mit Backend:
```bash
npm install -g vercel
vercel dev
```
Das startet Frontend und Serverless Functions zusammen (Standard Port 3000).

## Gemini-Modelle und Free-Tier

Der Server versucht die Modelle der Reihe nach: zuerst `gemini-3.5-flash`,
bei Überlastung (429/503), Zeitüberschreitung (15 s) oder abgeschaltetem
Modell (404) automatisch `gemini-3.5-flash-lite` und danach
`gemini-3.1-flash-lite`. Die Lite-Modelle sind im Free-Tier meist auch dann
erreichbar, wenn die großen Flash-Modelle überlastet sind. Die Liste lässt sich ohne
Code-Änderung per Umgebungsvariable `GEMINI_MODELS` (kommagetrennt) ändern —
z.B. wenn Google ein Modell abschaltet. Verfügbare Modelle zeigt
`https://generativelanguage.googleapis.com/v1beta/models` (mit API-Key).
Die Functions dürfen dafür bis zu 60 s laufen (`vercel.json`).

Der kostenlose Gemini-Tarif hat niedrige Limits (wenige Anfragen pro Minute,
ein paar hundert pro Tag) — für den Eigenbedarf locker ausreichend, aber nicht
für viele gleichzeitige Nutzer gedacht. API-Key kostenlos erstellen unter
[aistudio.google.com/apikey](https://aistudio.google.com/apikey), keine
Kreditkarte nötig.

## Supabase wach halten

Im Gratis-Tarif pausiert Supabase ein Projekt nach 7 Tagen ohne Anfrage.
Dagegen ruft ein Vercel-Cron (`crons` in `vercel.json`) jeden Tag um 06:00 UTC
`/api/keepalive` auf, das einen Eintrag aus `bike_models` liest. Vercel schickt
dabei `CRON_SECRET` als Bearer-Token mit; ohne passendes Secret antwortet die
Route mit 401. Läufe stehen im Vercel-Dashboard unter *Settings → Cron Jobs*.

## Motorrad-Katalog pflegen

Die Modelle liegen in Supabase:

- `bike_models` — ein Eintrag pro Modell (`key`, z.B. `bmw-r1250gs`, und `label`)
- `bike_model_parts` — je Modell und Teil das Intervall in km und/oder Monaten

Neue Modelle entweder im Supabase *Table Editor* eintragen oder im Abschnitt
„Katalog-Daten“ von `supabase/schema.sql` ergänzen und die Datei erneut
ausführen. Erlaubte Teile sind die Schlüssel von `PART_NAMES` in
`shared/catalog.js` (oil, chain, chain_replace, brake_fluid, valve, tires).
Über die API kann niemand den Katalog ändern — nur lesen.

Wer sein Modell nicht findet, wählt „Anderes Modell (eigene Intervalle)“ und
trägt Name und Intervalle selbst ein (Tabelle `custom_intervals`). Die Felder
sind mit Richtwerten aus `DEFAULT_CUSTOM_INTERVALS` vorbelegt.

## Was hier bewusst vereinfacht ist

- **Ein Bike pro Nutzer** (wie im Original-Prototyp). Für mehrere Motorräder
  pro Konto: `unique(user_id)` in `supabase/schema.sql` entfernen und eine
  kleine Bike-Auswahl im Frontend ergänzen.
- **Kein Rate-Limiting** auf den API-Routen. Für Produktivbetrieb: z.B.
  [Upstash Ratelimit](https://upstash.com/docs/redis/sdks/ratelimit-ts/overview)
  in `api/scan-receipt.js` / `api/symptom-check.js` ergänzen, damit ein
  einzelner Nutzer nicht unbegrenzt Gemini-Kosten verursachen kann.
- **Gemini Free-Tier und Datenschutz**: Im kostenlosen Tarif darf Google die
  Inhalte zur Produktverbesserung nutzen. Belege enthalten oft Name, Adresse
  und Kennzeichen — für öffentlichen Betrieb den bezahlten Tarif verwenden.
- **Bildgröße**: Vercel lässt nur ~4.5 MB pro Request zu. Das Frontend
  verkleinert Fotos deshalb vor dem Upload auf max. 1600 px (JPEG).
- **Passwort-Login** statt Magic-Link/Social-Login — Supabase Auth unterstützt
  beides zusätzlich, falls gewünscht (`supabase.auth.signInWithOtp`, OAuth-Provider).
- **Katalog-Daten** sind Beispielwerte für 3 Modelle — vor dem öffentlichen
  Start mit Herstellerangaben abgleichen und erweitern.

## Dateiübersicht
```
supabase/schema.sql     Schema, RLS + Katalog-Daten (wiederholt ausführbar)
api/scan-receipt.js     Serverless Function: Beleg-Foto → Gemini (Vision)
api/symptom-check.js    Serverless Function: Symptom-Text → Gemini
api/keepalive.js        Täglicher Cron-Ping, damit Supabase nicht pausiert
api/_lib/server.js      Bike des Nutzers laden + Gemini-Aufruf (keine eigene Route)
api/_lib/prompts.js     Prompt-Texte, nur serverseitig
shared/catalog.js       Teile-Namen, Richtwerte, Umwandlung DB → App (Frontend & API)
src/supabaseClient.js   Supabase-Client-Init fürs Frontend
src/MotoWart.jsx        App-Rahmen: Login-Prüfung, Kopfzeile, Tabs
src/useBikeData.js      Laden/Speichern von Bike, Verlauf und Intervallen
src/lib.js              Fälligkeit berechnen, Formatierung, Foto-Upload
src/i18n.js             Texte Deutsch/Englisch
src/styles.css          Design-Tokens (Farben, Abstände) und alle Styles
src/components/         Übersicht, Scan, Diagnose, Bike, Login, Icons
src/main.jsx            React-Einstiegspunkt
index.html              Vite-HTML-Grundgerüst
vite.config.js          Vite-Konfiguration
vercel.json             Region Frankfurt (fra1), Laufzeitlimit (60 s), täglicher Cron
package.json            Abhängigkeiten
.env.example            Vorlage für Umgebungsvariablen
```
