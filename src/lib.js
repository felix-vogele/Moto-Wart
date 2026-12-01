/*
 * MotoWart – © 2026 Felix Vogele. All rights reserved.
 * https://github.com/felix-vogele/Moto-Wart
 */
// Reine Hilfsfunktionen ohne React: Zahlen, Fälligkeit, Formatierung, Upload.
import { supabase } from "./supabaseClient";
import { PART_NAMES } from "../shared/catalog.js";

const MS_PER_MONTH = 1000 * 60 * 60 * 24 * 30.44;
// Vercel lässt nur ~4.5 MB pro Request durch — Fotos daher vorher verkleinern.
const MAX_IMAGE_SIDE = 1600;

// Zahlen aus der DB als Text für Eingabefelder (null -> "")
export function toInputValue(n) {
  return n != null ? String(n) : "";
}

export function toIntOrNull(v) {
  const n = parseInt(v, 10);
  return Number.isFinite(n) ? n : null;
}

export function toPositiveIntOrNull(v) {
  const n = toIntOrNull(v);
  return n != null && n > 0 ? n : null;
}

// Heutiges Datum als YYYY-MM-DD in lokaler Zeit (für <input type="date">)
export function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function formatDate(iso, locale) {
  if (!iso) return "";
  return new Date(`${iso}T00:00:00`).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" });
}

function monthsBetween(fromDateStr, toDate) {
  if (!fromDateStr) return null;
  const from = new Date(fromDateStr);
  return (toDate.getTime() - from.getTime()) / MS_PER_MONTH;
}

function evaluatePart(part, currentKm, lastServiceKm, lastServiceDate, today) {
  let remainingKm = null;
  let remainingMonths = null;

  if (part.everyKm && lastServiceKm != null && currentKm != null) {
    const usedKm = currentKm - lastServiceKm;
    remainingKm = part.everyKm - usedKm;
  }
  if (part.everyMonths && lastServiceDate) {
    const usedMonths = monthsBetween(lastServiceDate, today);
    remainingMonths = part.everyMonths - usedMonths;
  }

  let ratio = null;
  if (remainingKm != null) ratio = remainingKm / part.everyKm;
  if (remainingMonths != null) {
    const r2 = remainingMonths / part.everyMonths;
    ratio = ratio == null ? r2 : Math.min(ratio, r2);
  }

  return { remainingKm, remainingMonths, ratio };
}

// Teile mit Fälligkeit, dringendste zuerst
export function buildSchedule(parts, history, currentKm, today, lang) {
  return parts
    .map((part) => {
      const h = history[part.id] || {};
      const lastKm = toIntOrNull(h.km);
      const evalResult = evaluatePart(part, currentKm, lastKm, h.date, today);
      return { ...part, name: PART_NAMES[part.id][lang], ...evalResult, lastKm, lastDate: h.date };
    })
    .sort((a, b) => (a.ratio ?? 99) - (b.ratio ?? 99));
}

// "due" | "soon" | "ok" | "missing" — steuert Farbe und Zählung
export function statusOf(ratio) {
  if (ratio == null) return "missing";
  if (ratio <= 0.05) return "due";
  if (ratio <= 0.2) return "soon";
  return "ok";
}

// Anteil des Intervalls, der schon verbraucht ist (0..1) — Länge des Balkens
export function usedFraction(ratio) {
  if (ratio == null) return 0;
  return Math.min(1, Math.max(0, 1 - ratio));
}

export function formatRemaining(remainingKm, remainingMonths, t) {
  const parts = [];
  if (remainingKm != null) {
    parts.push(
      remainingKm <= 0
        ? `${Math.abs(Math.round(remainingKm)).toLocaleString(t.locale)} km ${t.overdue}`
        : `${t.remaining} ${Math.round(remainingKm).toLocaleString(t.locale)} km`
    );
  }
  if (remainingMonths != null) {
    const m = Math.round(remainingMonths);
    parts.push(m <= 0 ? `${Math.abs(m)} ${t.monthsShort} ${t.overdue}` : `${t.remaining} ${m} ${t.monthsShort}`);
  }
  if (parts.length === 0) return t.missingData;
  return parts.join(" / ");
}

// Kurzform für die Karte: nur der dringendere Wert (km oder Monate)
export function formatRemainingShort(item, t) {
  const { remainingKm, remainingMonths } = item;
  if (remainingKm != null && remainingMonths != null) {
    return remainingKm / item.everyKm <= remainingMonths / item.everyMonths
      ? formatRemaining(remainingKm, null, t)
      : formatRemaining(null, remainingMonths, t);
  }
  return formatRemaining(remainingKm, remainingMonths, t);
}

export function formatInterval(part, t) {
  const parts = [];
  if (part.everyKm) parts.push(`${part.everyKm.toLocaleString(t.locale)} km`);
  if (part.everyMonths) parts.push(`${part.everyMonths} ${t.monthsShort}`);
  return `${t.every} ${parts.join(" · ")}`;
}

// Verkleinert ein Foto auf max. MAX_IMAGE_SIDE px und gibt JPEG als base64 zurück.
export function imageToJpegBase64(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.85).split(",")[1]);
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}

export async function postJson(path, body) {
  const { data } = await supabase.auth.getSession();
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token}` },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    throw Object.assign(new Error(`${path} failed: ${response.status}`), { status: response.status });
  }
  return response.json();
}
