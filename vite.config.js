import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Hinweis: Die /api/*-Endpunkte sind Vercel Serverless Functions.
// Lokal starten mit "vercel dev" (nutzt automatisch /api), damit sowohl
// Frontend als auch die Functions zusammen laufen. Reines "vite dev"
// kennt /api nicht — dafür müsstest du hier einen server.proxy auf
// "vercel dev" (meist Port 3000) eintragen, z.B.:
//
// server: { proxy: { "/api": "http://localhost:3000" } }

export default defineConfig({
  plugins: [react()],
});
