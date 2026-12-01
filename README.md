# 🏍️ MotoWart – Motorcycle Maintenance Tracker

A web app that keeps track of when your motorcycle needs its next service. Take a photo of a service receipt and AI reads the work done, the date and the mileage, so you don't have to type anything.

**Live demo:** [moto-wart.vercel.app](https://moto-wart.vercel.app/)

Personal project by Felix Vogele (October 2026), built with **Claude Code**. I planned the features, reviewed and tested the AI's output and deployed the app myself.

---

## ✨ Features

- **Receipt scan:** photo of a service receipt → AI extracts the services, date and mileage
- **Service overview:** status and progress bars for oil, chain, brake fluid, valves and tyres
- **Symptom check:** describe a problem in your own words and get possible causes
- **User accounts:** sign-up, login and account deletion; every user only sees their own data
- **Several bikes per account**, each with its own mileage, intervals and history
- **Bike catalog** with service intervals, or your own intervals for other models
- **German / English** interface

## 🛠️ Tech stack

- **Frontend:** React 18, Vite
- **Backend:** Vercel Serverless Functions (Node.js)
- **Database & auth:** Supabase (PostgreSQL with Row Level Security)
- **AI:** Google Gemini API (vision for receipts, text for the symptom check)
- **Hosting:** Vercel, with a daily cron job

## 🔐 Architecture & security

- The frontend talks to Supabase directly with the public anon key. Data access is protected by **Row Level Security** (`supabase/schema.sql`).
- The secret `GEMINI_API_KEY` only exists in the serverless functions (`api/scan-receipt.js`, `api/symptom-check.js`), never in the browser.
- Prompts are built on the server only (`api/_lib/prompts.js`). The client just sends the photo or symptom text, so the API can't be misused as a general Gemini proxy.
- If a Gemini model is overloaded (429/503), times out or is gone (404), the server automatically falls back to the next model (`gemini-3.5-flash` → `gemini-3.5-flash-lite` → `gemini-3.1-flash-lite`). The list can be changed with the `GEMINI_MODELS` environment variable.
- Supabase pauses free projects after 7 days without traffic. A daily Vercel cron calls `/api/keepalive`, protected by `CRON_SECRET`.

---

## 🚀 Setup

### 1. Create a Supabase project
1. Create a new project on [supabase.com](https://supabase.com).
2. Run `supabase/schema.sql` in the SQL editor. It creates the catalog (`bike_models`, `bike_model_parts`), the user tables (`bikes`, `custom_intervals`, `service_history`), the RLS policies and the `delete_account()` function. The script can be run again safely to update an existing project.
3. Copy the `Project URL` and the `anon public` key from *Project Settings → API*.

### 2. Local setup
```bash
npm install
cp .env.example .env
```
Fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env`.

### 3. Deploy to Vercel
1. Import the repository on [vercel.com](https://vercel.com) (Vite is detected automatically).
2. Add these environment variables in *Project Settings → Environment Variables*:
   - `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`
   - `SUPABASE_URL`, `SUPABASE_ANON_KEY` (same values)
   - `GEMINI_API_KEY` – free key from [aistudio.google.com/apikey](https://aistudio.google.com/apikey) (**never** with a `VITE_` prefix, or it ends up in the browser bundle)
   - `CRON_SECRET` – any long random value
3. Deploy. The `/api/*` routes become serverless functions automatically.

### 4. Run locally with the backend
`vite` alone doesn't know the `/api` routes, so use the Vercel CLI:
```bash
npm install -g vercel
vercel dev
```

---

## ⚠️ Known limitations

- No rate limiting on the API routes yet
- Gemini free tier: low request limits, and Google may use the content to improve its products. A public launch would need the paid tier.
- Photos are resized to max. 1600 px before upload (Vercel request limit ~4.5 MB)
- The catalog contains 25 models; oil and valve intervals follow manufacturer data (partly via secondary sources), chain and tyre values are typical estimates

## 📂 Project structure
```
supabase/schema.sql     Schema, RLS policies and catalog data
api/scan-receipt.js     Serverless function: receipt photo → Gemini (vision)
api/symptom-check.js    Serverless function: symptom text → Gemini
api/keepalive.js        Daily cron ping so Supabase doesn't pause
api/_lib/server.js      Loads the user's bike and calls Gemini
api/_lib/prompts.js     Prompts (server only)
shared/catalog.js       Part names, default intervals, DB → app mapping
src/MotoWart.jsx        App shell: auth check, header, tabs
src/useBikeData.js      Loading/saving bike, history and intervals
src/lib.js              Due-date calculation, formatting, photo upload
src/i18n.js             German/English texts
src/components/         Overview, scan, diagnosis, bikes, login, icons
vercel.json             Region Frankfurt (fra1), 60 s timeout, daily cron
```

---

## © Copyright

© 2026 Felix Vogele. All rights reserved.
This code is public so it can be viewed as part of my portfolio. Copying, reusing or redistributing it, in whole or in part, is not allowed without my written permission. See [LICENSE](LICENSE).
