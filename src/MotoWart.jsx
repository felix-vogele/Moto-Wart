import React, { useState, useMemo, useRef, useEffect } from "react";
import { supabase } from "./supabaseClient";
import { PART_NAMES, PART_IDS, DEFAULT_CUSTOM_INTERVALS, toParts } from "../shared/catalog.js";

// ---- Übersetzungen ----
const T = {
  de: {
    cardNo: "Werkstattkarte Nr. 0003",
    tagline: "Servicebeleg fotografieren statt abtippen — der Rest passiert automatisch.",
    modelLabel: "Modell",
    kmLabel: "Aktueller Kilometerstand",
    kmPlaceholder: "z.B. 14200",
    scanTitle: "Servicebeleg scannen",
    scanDesc: "Foto der Werkstattrechnung oder des Serviceheft-Eintrags hochladen — Datum, km-Stand und durchgeführte Arbeiten werden automatisch erkannt und eingetragen.",
    scanDropIdle: "Foto aufnehmen oder auswählen",
    scanDropBusy: "Wird ausgelesen…",
    scanPreviewAlt: "Beleg-Vorschau",
    scanErrorNoMatch: "Konnte keine bekannten Arbeiten auf dem Beleg erkennen. Bitte manuell eintragen.",
    scanErrorGeneric: "Der Beleg konnte nicht ausgelesen werden. Versuch's mit einem schärferen Foto oder trag die Daten manuell ein.",
    scanFoundPrefix: "Erkannt",
    scanDatePrefix: "Datum",
    scanNoDate: "kein Datum",
    scanAutoNote: "Automatisch eingetragen — bitte kurz prüfen.",
    scheduleTitle: "Wartungsplan & Verlauf",
    lastKmLabel: "Letzter Wechsel bei (km)",
    lastDateLabel: "Letzter Wechsel am",
    symptomTitle: "Symptom-Check",
    symptomDesc: "Beschreib, was du am Motorrad bemerkst — in eigenen Worten.",
    symptomPlaceholder: "z.B. 'Motor ruckelt beim Gasgeben im 2. Gang' oder 'komisches Klackern beim Bremsen'",
    analyzeBtn: "Analysieren",
    analyzingBtn: "Wird analysiert…",
    symptomErrorGeneric: "Die Analyse konnte nicht geladen werden. Versuch's nochmal.",
    aiBusy: "Die KI ist gerade überlastet. Bitte in einer Minute nochmal versuchen.",
    footerNote: "Prototyp — die Katalog-Intervalle sind Beispielwerte. Kein Ersatz für eine Werkstattdiagnose.",
    customModelOption: "Anderes Modell (eigene Intervalle) …",
    customLabelLabel: "Modellbezeichnung",
    customLabelPlaceholder: "z.B. Ducati Monster 821",
    intervalsTitle: "Eigene Wartungsintervalle",
    intervalsHint: "Mit Richtwerten vorbelegt — bitte mit dem Fahrerhandbuch abgleichen. Beide Felder leer = Teil wird nicht verfolgt.",
    everyKmLabel: "Alle … km",
    everyMonthsLabel: "Alle … Monate",
    noParts: "Noch keine Wartungsintervalle festgelegt.",
    saved: "Gespeichert",
    saving: "Speichert…",
    saveError: "Speichern fehlgeschlagen",
    loading: "Lade gespeicherte Daten…",
    loadError: "Daten konnten nicht geladen werden. Bitte Seite neu laden.",
    confirmEmail: "Bitte E-Mail bestätigen und dann anmelden.",
    symptomDisclaimer: "KI-Einschätzung — kein Ersatz für eine Werkstattdiagnose. Im Zweifel nicht weiterfahren.",
    resetLabel: "Daten zurücksetzen",
    resetConfirm: "Wirklich alle gespeicherten Eingaben löschen?",
    overdue: "überfällig",
    remaining: "noch",
    monthsShort: "Mt.",
    missingData: "Angaben fehlen",
    locale: "de-CH",
    loginTitle: "Anmelden",
    emailLabel: "E-Mail",
    passwordLabel: "Passwort",
    loginBtn: "Anmelden",
    signupBtn: "Konto erstellen",
    logoutBtn: "Abmelden",
    authError: "Anmeldung fehlgeschlagen. Bitte prüfen.",
    authSwitchToSignup: "Noch kein Konto? Registrieren",
    authSwitchToLogin: "Schon ein Konto? Anmelden",
  },
  en: {
    cardNo: "Workshop Card No. 0003",
    tagline: "Snap a photo of the service receipt instead of typing it in — the rest happens automatically.",
    modelLabel: "Model",
    kmLabel: "Current mileage",
    kmPlaceholder: "e.g. 14200",
    scanTitle: "Scan service receipt",
    scanDesc: "Upload a photo of the workshop invoice or service book entry — date, mileage and completed work are recognized and filled in automatically.",
    scanDropIdle: "Take or choose a photo",
    scanDropBusy: "Reading…",
    scanPreviewAlt: "Receipt preview",
    scanErrorNoMatch: "Couldn't recognize any known work on the receipt. Please enter it manually.",
    scanErrorGeneric: "The receipt could not be read. Try a sharper photo or enter the data manually.",
    scanFoundPrefix: "Recognized",
    scanDatePrefix: "Date",
    scanNoDate: "no date",
    scanAutoNote: "Filled in automatically — please double-check.",
    scheduleTitle: "Service schedule & history",
    lastKmLabel: "Last done at (km)",
    lastDateLabel: "Last done on",
    symptomTitle: "Symptom check",
    symptomDesc: "Describe what you're noticing on the bike — in your own words.",
    symptomPlaceholder: "e.g. 'Engine judders under throttle in 2nd gear' or 'weird clicking noise when braking'",
    analyzeBtn: "Analyze",
    analyzingBtn: "Analyzing…",
    symptomErrorGeneric: "The analysis couldn't be loaded. Please try again.",
    aiBusy: "The AI is overloaded right now. Please try again in a minute.",
    footerNote: "Prototype — catalog intervals are sample values. Not a substitute for a workshop diagnosis.",
    customModelOption: "Other model (custom intervals) …",
    customLabelLabel: "Model name",
    customLabelPlaceholder: "e.g. Ducati Monster 821",
    intervalsTitle: "Custom service intervals",
    intervalsHint: "Pre-filled with typical values — please check your owner's manual. Leave both fields empty to stop tracking a part.",
    everyKmLabel: "Every … km",
    everyMonthsLabel: "Every … months",
    noParts: "No service intervals set yet.",
    saved: "Saved",
    saving: "Saving…",
    saveError: "Save failed",
    loading: "Loading saved data…",
    loadError: "Your data couldn't be loaded. Please reload the page.",
    confirmEmail: "Please confirm your email, then sign in.",
    symptomDisclaimer: "AI assessment — not a substitute for a workshop diagnosis. If in doubt, don't ride.",
    resetLabel: "Reset data",
    resetConfirm: "Really delete all saved entries?",
    overdue: "overdue",
    remaining: "in",
    monthsShort: "mo",
    missingData: "No data",
    locale: "en-US",
    loginTitle: "Sign in",
    emailLabel: "Email",
    passwordLabel: "Password",
    loginBtn: "Sign in",
    signupBtn: "Create account",
    logoutBtn: "Sign out",
    authError: "Sign-in failed. Please check your details.",
    authSwitchToSignup: "No account yet? Sign up",
    authSwitchToLogin: "Already have an account? Sign in",
  },
};

const MS_PER_MONTH = 1000 * 60 * 60 * 24 * 30.44;
const SAVE_DELAY_MS = 500;
// Wert im Modell-Dropdown für ein nicht gelistetes Modell mit eigenen Intervallen
const CUSTOM_MODEL = "__custom";
// Vercel lässt nur ~4.5 MB pro Request durch — Fotos daher vorher verkleinern.
const MAX_IMAGE_SIDE = 1600;

// Zahlen aus der DB als Text für Eingabefelder (null -> "")
function toInputValue(n) {
  return n != null ? String(n) : "";
}

function toIntOrNull(v) {
  const n = parseInt(v, 10);
  return Number.isFinite(n) ? n : null;
}

function toPositiveIntOrNull(v) {
  const n = toIntOrNull(v);
  return n != null && n > 0 ? n : null;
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

function urgencyColor(ratio) {
  if (ratio == null) return "#6B6E75";
  if (ratio <= 0.05) return "#E85D3D";
  if (ratio <= 0.2) return "#F2A900";
  return "#4C8C6B";
}

function formatRemaining(remainingKm, remainingMonths, t) {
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

// Verkleinert ein Foto auf max. MAX_IMAGE_SIDE px und gibt JPEG als base64 zurück.
function imageToJpegBase64(file) {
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

async function postJson(path, body) {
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

// ---- Kleine Login-/Registrierungs-Maske ----
function AuthScreen({ t, onAuthed }) {
  const [mode, setMode] = useState("login"); // "login" | "signup"
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      // Direkt auf supabase.auth aufrufen — als losgelöste Funktion fehlt `this`.
      const { data, error: authErr } =
        mode === "login"
          ? await supabase.auth.signInWithPassword({ email, password })
          : await supabase.auth.signUp({ email, password });
      if (authErr) {
        setError(t.authError);
        return;
      }
      if (data.session) onAuthed(data.session);
      else if (mode === "signup") setError(t.confirmEmail);
    } catch {
      setError(t.authError);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ minHeight: "100vh", background: "#1C1E22", color: "#EDEAE3", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <form onSubmit={submit} style={{ width: "100%", maxWidth: 360, background: "#24272C", border: "2px solid #33363D", borderRadius: 4, padding: 28 }}>
        <h1 style={{ fontSize: 20, marginTop: 0, marginBottom: 20, color: "#F2A900" }}>{t.loginTitle}</h1>
        <label style={{ fontSize: 12, color: "#9A9DA4", display: "block", marginBottom: 6 }}>{t.emailLabel}</label>
        <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
          style={{ width: "100%", background: "#1C1E22", color: "#EDEAE3", border: "1px solid #40434B", borderRadius: 3, padding: 12, marginBottom: 14, boxSizing: "border-box" }} />
        <label style={{ fontSize: 12, color: "#9A9DA4", display: "block", marginBottom: 6 }}>{t.passwordLabel}</label>
        <input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)}
          style={{ width: "100%", background: "#1C1E22", color: "#EDEAE3", border: "1px solid #40434B", borderRadius: 3, padding: 12, marginBottom: 18, boxSizing: "border-box" }} />
        {error && <div style={{ color: "#E85D3D", fontSize: 13, marginBottom: 14 }}>{error}</div>}
        <button type="submit" disabled={busy}
          style={{ width: "100%", background: "#F2A900", color: "#1C1E22", border: "none", borderRadius: 3, padding: 12, fontWeight: 700, cursor: "pointer", marginBottom: 12 }}>
          {mode === "login" ? t.loginBtn : t.signupBtn}
        </button>
        <button type="button" onClick={() => setMode(mode === "login" ? "signup" : "login")}
          style={{ width: "100%", background: "transparent", border: "none", color: "#9A9DA4", fontSize: 12.5, cursor: "pointer", textDecoration: "underline" }}>
          {mode === "login" ? t.authSwitchToSignup : t.authSwitchToLogin}
        </button>
      </form>
    </div>
  );
}

export default function MotoWart() {
  const [lang, setLang] = useState("de");
  const t = T[lang];

  const [session, setSession] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);

  const [catalog, setCatalog] = useState({}); // { key: { label, parts } }
  const [bikeRow, setBikeRow] = useState(null); // { id, model_key, custom_label, km }
  const [history, setHistory] = useState({}); // { part_id: { km, date } }
  const [intervals, setIntervals] = useState({}); // eigenes Modell: { part_id: { km, months } }

  const [symptom, setSymptom] = useState("");
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState(null);
  const [scanSummary, setScanSummary] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const fileInputRef = useRef(null);

  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [saveStatus, setSaveStatus] = useState(null);
  // Immer aktuelle Werte (auch zwischen zwei Renders), damit mehrere
  // Änderungen direkt hintereinander sich nicht gegenseitig überschreiben.
  const bikeRef = useRef(null);
  const historyRef = useRef({});
  const intervalsRef = useRef({});
  // Entprellte Speichervorgänge: { key: { timer, run } }
  const pendingSaves = useRef({});

  const today = useMemo(() => new Date(), []);

  // ---- Session beobachten ----
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthChecked(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  // ---- Katalog, Bike, eigene Intervalle + Verlauf laden, sobald eingeloggt ----
  useEffect(() => {
    if (!session) return;
    let cancelled = false;
    const fetchBike = () =>
      supabase
        .from("bikes")
        .select("id, model_key, custom_label, km, custom_intervals(part_id, every_km, every_months)")
        .eq("user_id", session.user.id)
        .maybeSingle();

    (async () => {
      setLoaded(false);
      setLoadError(false);
      try {
        const { data: models, error: catalogErr } = await supabase
          .from("bike_models")
          .select("key, label, bike_model_parts(part_id, every_km, every_months)")
          .order("label");
        if (catalogErr) throw catalogErr;
        const c = {};
        for (const m of models) c[m.key] = { label: m.label, parts: toParts(m.bike_model_parts) };

        let { data: bike, error: selectErr } = await fetchBike();
        if (selectErr) throw selectErr;
        if (!bike) {
          const { error: insertErr } = await supabase
            .from("bikes")
            .insert({ user_id: session.user.id, model_key: models[0]?.key ?? null, km: null });
          // Bei parallelem Insert (z.B. StrictMode) existiert das Bike schon — einfach neu laden.
          if (insertErr) console.warn("bike insert", insertErr);
          ({ data: bike } = await fetchBike());
        }
        if (!bike) throw new Error("bike missing");

        const { data: rows, error: historyErr } = await supabase
          .from("service_history")
          .select("*")
          .eq("bike_id", bike.id);
        if (historyErr) throw historyErr;
        if (cancelled) return;

        const h = {};
        for (const row of rows || []) {
          h[row.part_id] = { km: toInputValue(row.km), date: row.service_date || "" };
        }
        const iv = {};
        for (const row of bike.custom_intervals || []) {
          iv[row.part_id] = { km: toInputValue(row.every_km), months: toInputValue(row.every_months) };
        }
        const { custom_intervals: _omit, ...bikeFields } = bike;

        setCatalog(c);
        bikeRef.current = bikeFields;
        setBikeRow(bikeFields);
        historyRef.current = h;
        setHistory(h);
        intervalsRef.current = iv;
        setIntervals(iv);
        setLoaded(true);
      } catch (err) {
        console.error("load error", err);
        if (!cancelled) setLoadError(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [session?.user?.id]);

  // ---- Speichern ----
  async function runSave(promise) {
    setSaveStatus("saving");
    const { error: err } = await promise;
    if (err) console.error("save error", err);
    setSaveStatus(err ? "error" : "saved");
  }

  // Speichert nach kurzer Tipp-Pause; ein neuer Aufruf mit gleichem key
  // ersetzt den vorherigen.
  function scheduleSave(key, run) {
    clearTimeout(pendingSaves.current[key]?.timer);
    const entry = {
      run,
      timer: setTimeout(() => {
        if (pendingSaves.current[key] === entry) delete pendingSaves.current[key];
        run();
      }, SAVE_DELAY_MS),
    };
    pendingSaves.current[key] = entry;
  }

  // Führt alle noch wartenden Speichervorgänge sofort aus — vor KI-Aufrufen,
  // weil der Server Modell und km-Stand aus der Datenbank liest.
  async function flushSaves() {
    const entries = Object.values(pendingSaves.current);
    pendingSaves.current = {};
    entries.forEach((e) => clearTimeout(e.timer));
    await Promise.all(entries.map((e) => e.run()));
  }

  function cancelSaves() {
    Object.values(pendingSaves.current).forEach((e) => clearTimeout(e.timer));
    pendingSaves.current = {};
  }

  function updateBike(patch) {
    const next = { ...bikeRef.current, ...patch };
    bikeRef.current = next;
    setBikeRow(next);
    scheduleSave("bike", () =>
      runSave(
        supabase
          .from("bikes")
          .update({ model_key: next.model_key, custom_label: next.custom_label, km: next.km })
          .eq("id", next.id)
      )
    );
  }

  // Ändert einen Verlaufseintrag. `patch` kann km und/oder date enthalten.
  // `immediate` speichert sofort (z.B. nach einem Scan).
  function updateHistory(partId, patch, { immediate = false } = {}) {
    const entry = { ...(historyRef.current[partId] || {}), ...patch };
    historyRef.current = { ...historyRef.current, [partId]: entry };
    setHistory(historyRef.current);
    const bikeId = bikeRef.current?.id;
    if (!bikeId) return;

    const save = () =>
      runSave(
        supabase.from("service_history").upsert(
          { bike_id: bikeId, part_id: partId, km: toIntOrNull(entry.km), service_date: entry.date || null },
          { onConflict: "bike_id,part_id" }
        )
      );
    if (immediate) {
      clearTimeout(pendingSaves.current[`history:${partId}`]?.timer);
      delete pendingSaves.current[`history:${partId}`];
      return save();
    }
    scheduleSave(`history:${partId}`, save);
  }

  // Ändert ein eigenes Intervall. Sind km und Monate leer, wird das Teil
  // nicht mehr verfolgt und der Eintrag gelöscht.
  function updateInterval(partId, patch) {
    const entry = { ...(intervalsRef.current[partId] || { km: "", months: "" }), ...patch };
    intervalsRef.current = { ...intervalsRef.current, [partId]: entry };
    setIntervals(intervalsRef.current);
    const bikeId = bikeRef.current?.id;
    if (!bikeId) return;

    const everyKm = toPositiveIntOrNull(entry.km);
    const everyMonths = toPositiveIntOrNull(entry.months);
    scheduleSave(`interval:${partId}`, () =>
      runSave(
        everyKm == null && everyMonths == null
          ? supabase.from("custom_intervals").delete().eq("bike_id", bikeId).eq("part_id", partId)
          : supabase
              .from("custom_intervals")
              .upsert(
                { bike_id: bikeId, part_id: partId, every_km: everyKm, every_months: everyMonths },
                { onConflict: "bike_id,part_id" }
              )
      )
    );
  }

  function selectModel(value) {
    if (value !== CUSTOM_MODEL) {
      updateBike({ model_key: value });
      return;
    }
    updateBike({ model_key: null });
    // Beim ersten Wechsel auf "eigenes Modell" mit Richtwerten vorbelegen.
    if (Object.keys(intervalsRef.current).length === 0) {
      for (const [partId, d] of Object.entries(DEFAULT_CUSTOM_INTERVALS)) {
        updateInterval(partId, { km: toInputValue(d.everyKm), months: toInputValue(d.everyMonths) });
      }
    }
  }

  async function handleReset() {
    if (!window.confirm(t.resetConfirm)) return;
    const bikeId = bikeRef.current?.id;
    if (!bikeId) return;
    cancelSaves();
    const reset = { model_key: Object.keys(catalog)[0] ?? null, custom_label: null, km: null };
    setSaveStatus("saving");
    const results = await Promise.all([
      supabase.from("service_history").delete().eq("bike_id", bikeId),
      supabase.from("custom_intervals").delete().eq("bike_id", bikeId),
      supabase.from("bikes").update(reset).eq("id", bikeId),
    ]);
    setSaveStatus(results.some((r) => r.error) ? "error" : "saved");
    bikeRef.current = { ...bikeRef.current, ...reset };
    setBikeRow(bikeRef.current);
    historyRef.current = {};
    setHistory({});
    intervalsRef.current = {};
    setIntervals({});
    setResult(null);
    setScanSummary(null);
  }

  const isCustom = loaded && !bikeRow?.model_key;
  const km = toInputValue(bikeRow?.km);
  const currentKm = bikeRow?.km ?? null;

  // Aktive Teile: aus dem Katalog oder aus den eigenen Intervallen
  const parts = useMemo(() => {
    if (!isCustom) return catalog[bikeRow?.model_key]?.parts ?? [];
    return toParts(
      Object.entries(intervals).map(([part_id, v]) => ({
        part_id,
        every_km: toPositiveIntOrNull(v.km),
        every_months: toPositiveIntOrNull(v.months),
      }))
    );
  }, [isCustom, catalog, bikeRow?.model_key, intervals]);

  const schedule = useMemo(() => {
    return parts
      .map((part) => {
        const h = history[part.id] || {};
        const lastKm = toIntOrNull(h.km);
        const evalResult = evaluatePart(part, currentKm, lastKm, h.date, today);
        return { ...part, name: PART_NAMES[part.id][lang], ...evalResult, lastKm, lastDate: h.date };
      })
      .sort((a, b) => (a.ratio ?? 99) - (b.ratio ?? 99));
  }, [parts, history, currentKm, today, lang]);

  async function handleFileSelected(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setScanning(true);
    setScanError(null);
    setScanSummary(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(URL.createObjectURL(file));

    try {
      const base64 = await imageToJpegBase64(file);
      await flushSaves();
      // Server liest Modell + Teile aus der DB, baut den Prompt und liefert
      // bereits geprüfte Felder zurück.
      const parsed = await postJson("/api/scan-receipt", { base64, mediaType: "image/jpeg", lang });

      if (parsed.matchedParts.length === 0) {
        setScanError(t.scanErrorNoMatch);
      } else {
        const patch = {};
        if (parsed.serviceKm != null) patch.km = String(parsed.serviceKm);
        if (parsed.serviceDate) patch.date = parsed.serviceDate;
        await Promise.all(parsed.matchedParts.map((partId) => updateHistory(partId, patch, { immediate: true })));
        const names = parsed.matchedParts.map((id) => PART_NAMES[id]?.[lang]).filter(Boolean).join(", ");
        setScanSummary(
          `${t.scanFoundPrefix}: ${names} — ${parsed.serviceDate ? `${t.scanDatePrefix} ${parsed.serviceDate}` : t.scanNoDate}${
            parsed.serviceKm != null ? `, ${parsed.serviceKm.toLocaleString(t.locale)} km` : ""
          }. ${t.scanAutoNote}`
        );
      }
    } catch (err) {
      setScanError(err.status === 503 ? t.aiBusy : t.scanErrorGeneric);
    } finally {
      setScanning(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function runSymptomCheck() {
    if (!symptom.trim()) return;
    setChecking(true);
    setError(null);
    setResult(null);
    try {
      await flushSaves();
      const { text } = await postJson("/api/symptom-check", { symptom: symptom.trim(), lang });
      setResult(text);
    } catch (e) {
      setError(e.status === 503 ? t.aiBusy : t.symptomErrorGeneric);
    } finally {
      setChecking(false);
    }
  }

  if (!authChecked) return null;
  if (!session) return <AuthScreen t={t} onAuthed={setSession} />;

  const saveLabel =
    saveStatus === "saving" ? t.saving : saveStatus === "saved" ? t.saved : saveStatus === "error" ? t.saveError : "";

  return (
    <div style={{ minHeight: "100vh", background: "#1C1E22", color: "#EDEAE3", fontFamily: "'Inter', 'Helvetica Neue', sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Oswald:wght@500;600;700&family=Inter:wght@400;500;600;700&display=swap');
        .owfont { font-family: 'Oswald', sans-serif; text-transform: uppercase; letter-spacing: 0.03em; }
        .stamp-border { border: 2px solid #33363D; }
        input, select, textarea, button { font-family: inherit; }
        ::placeholder { color: #6B6E75; }
        .glow-focus:focus { outline: none; box-shadow: 0 0 0 2px #F2A900; }
        .mini-input { background:#1C1E22; color:#EDEAE3; border:1px solid #40434B; border-radius:3px; padding:9px 10px; font-size:15px; width:100%; box-sizing:border-box; min-height:40px; }
        .dash { border: 2px dashed #40434B; border-radius: 4px; }
        .dash:hover { border-color: #F2A900; }
        .primary-btn { min-height: 46px; }
        .lang-btn { background: transparent; border: 1px solid #40434B; color: #9A9DA4; border-radius: 3px; padding: 5px 10px; font-size: 12px; cursor: pointer; }
        .lang-btn.active { background: #F2A900; border-color: #F2A900; color: #1C1E22; font-weight: 700; }
        .reset-link { background: transparent; border: none; color: #6B6E75; font-size: 12px; cursor: pointer; text-decoration: underline; padding: 0; }
        .reset-link:hover { color: #E85D3D; }
        @media (max-width: 520px) {
          .page-pad { padding-left: 14px !important; padding-right: 14px !important; }
          .header-pad { padding-left: 14px !important; padding-right: 14px !important; }
        }
      `}</style>

      <div className="header-pad" style={{ borderBottom: "3px solid #F2A900", padding: "24px 24px 20px" }}>
        <div style={{ maxWidth: 920, margin: "0 auto" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
              <span className="owfont" style={{ fontSize: 30, fontWeight: 700 }}>MotoWart</span>
              <span className="owfont" style={{ fontSize: 13, color: "#F2A900", letterSpacing: "0.12em" }}>{t.cardNo}</span>
            </div>
            <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
              <button className={`lang-btn owfont${lang === "de" ? " active" : ""}`} onClick={() => setLang("de")}>DE</button>
              <button className={`lang-btn owfont${lang === "en" ? " active" : ""}`} onClick={() => setLang("en")}>EN</button>
              <button className="reset-link" style={{ marginLeft: 10 }} onClick={() => supabase.auth.signOut()}>{t.logoutBtn}</button>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap", marginTop: 8 }}>
            <p style={{ margin: 0, color: "#9A9DA4", fontSize: 15 }}>{t.tagline}</p>
            {saveLabel && (
              <span style={{ fontSize: 11.5, color: saveStatus === "error" ? "#E85D3D" : "#6B6E75", whiteSpace: "nowrap" }}>{saveLabel}</span>
            )}
          </div>
        </div>
      </div>

      <div className="page-pad" style={{ maxWidth: 920, margin: "0 auto", padding: "24px 24px 56px" }}>
        {loadError ? (
          <div style={{ marginBottom: 16, fontSize: 13.5, color: "#E85D3D" }}>{t.loadError}</div>
        ) : (
          !loaded && <div style={{ marginBottom: 16, fontSize: 12.5, color: "#6B6E75" }}>{t.loading}</div>
        )}

        <div className="stamp-border" style={{ background: "#24272C", borderRadius: 4, padding: 22, marginBottom: 24 }}>
          <div className="responsive-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 16 }}>
            <div>
              <label className="owfont" style={{ fontSize: 12, color: "#9A9DA4", display: "block", marginBottom: 6 }}>{t.modelLabel}</label>
              <select
                className="glow-focus"
                value={isCustom ? CUSTOM_MODEL : bikeRow?.model_key ?? ""}
                disabled={!loaded}
                onChange={(e) => selectModel(e.target.value)}
                style={{ width: "100%", background: "#1C1E22", color: "#EDEAE3", border: "1px solid #40434B", borderRadius: 3, padding: "12px", fontSize: 16 }}
              >
                {Object.entries(catalog).map(([key, b]) => (
                  <option key={key} value={key}>{b.label}</option>
                ))}
                <option value={CUSTOM_MODEL}>{t.customModelOption}</option>
              </select>
            </div>
            <div>
              <label className="owfont" style={{ fontSize: 12, color: "#9A9DA4", display: "block", marginBottom: 6 }}>{t.kmLabel}</label>
              <input
                className="glow-focus"
                type="number"
                inputMode="numeric"
                value={km}
                disabled={!loaded}
                onChange={(e) => updateBike({ km: toIntOrNull(e.target.value) })}
                placeholder={t.kmPlaceholder}
                style={{ width: "100%", background: "#1C1E22", color: "#EDEAE3", border: "1px solid #40434B", borderRadius: 3, padding: "12px", fontSize: 16, boxSizing: "border-box" }}
              />
            </div>
            {isCustom && (
              <div>
                <label className="owfont" style={{ fontSize: 12, color: "#9A9DA4", display: "block", marginBottom: 6 }}>{t.customLabelLabel}</label>
                <input
                  className="glow-focus"
                  type="text"
                  maxLength={80}
                  value={bikeRow?.custom_label ?? ""}
                  onChange={(e) => updateBike({ custom_label: e.target.value || null })}
                  placeholder={t.customLabelPlaceholder}
                  style={{ width: "100%", background: "#1C1E22", color: "#EDEAE3", border: "1px solid #40434B", borderRadius: 3, padding: "12px", fontSize: 16, boxSizing: "border-box" }}
                />
              </div>
            )}
          </div>

          {isCustom && (
            <div style={{ marginTop: 22, paddingTop: 18, borderTop: "1px solid #33363D" }}>
              <h3 className="owfont" style={{ fontSize: 14, color: "#F2A900", margin: "0 0 6px" }}>{t.intervalsTitle}</h3>
              <p style={{ fontSize: 13, color: "#9A9DA4", marginTop: 0, marginBottom: 14 }}>{t.intervalsHint}</p>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {PART_IDS.map((partId) => (
                  <div key={partId} className="responsive-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: 10, alignItems: "end" }}>
                    <div style={{ fontWeight: 600, fontSize: 14, paddingBottom: 10 }}>{PART_NAMES[partId][lang]}</div>
                    <div>
                      <label style={{ fontSize: 11.5, color: "#9A9DA4", display: "block", marginBottom: 3 }}>{t.everyKmLabel}</label>
                      <input className="mini-input glow-focus" type="number" inputMode="numeric" min={1} value={intervals[partId]?.km ?? ""} onChange={(e) => updateInterval(partId, { km: e.target.value })} placeholder="km" />
                    </div>
                    <div>
                      <label style={{ fontSize: 11.5, color: "#9A9DA4", display: "block", marginBottom: 3 }}>{t.everyMonthsLabel}</label>
                      <input className="mini-input glow-focus" type="number" inputMode="numeric" min={1} value={intervals[partId]?.months ?? ""} onChange={(e) => updateInterval(partId, { months: e.target.value })} placeholder={t.monthsShort} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Photo scan */}
        <div className="stamp-border" style={{ background: "#24272C", borderRadius: 4, padding: 22, marginBottom: 24 }}>
          <h2 className="owfont" style={{ fontSize: 18, color: "#F2A900", marginBottom: 6 }}>{t.scanTitle}</h2>
          <p style={{ fontSize: 14, color: "#9A9DA4", marginTop: 0, marginBottom: 14 }}>{t.scanDesc}</p>
          <div
            className="dash"
            onClick={() => fileInputRef.current?.click()}
            style={{ padding: "24px 20px", textAlign: "center", cursor: "pointer", display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap", justifyContent: "center", minHeight: 44 }}
          >
            {previewUrl && (
              <img src={previewUrl} alt={t.scanPreviewAlt} style={{ height: 64, borderRadius: 3, border: "1px solid #40434B" }} />
            )}
            <span className="owfont" style={{ fontSize: 13, color: scanning ? "#F2A900" : "#9A9DA4" }}>
              {scanning ? t.scanDropBusy : t.scanDropIdle}
            </span>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFileSelected}
            style={{ display: "none" }}
          />
          {scanSummary && (
            <div style={{ marginTop: 14, padding: "10px 14px", background: "#1C2A22", border: "1px solid #4C8C6B", borderRadius: 3, fontSize: 13.5, color: "#B7D9C4" }}>
              {scanSummary}
            </div>
          )}
          {scanError && (
            <div style={{ marginTop: 14, padding: "10px 14px", background: "#2A211C", border: "1px solid #E85D3D", borderRadius: 3, fontSize: 13.5, color: "#F0B6A5" }}>
              {scanError}
            </div>
          )}
        </div>

        {/* Schedule */}
        <div style={{ marginBottom: 32 }}>
          <h2 className="owfont" style={{ fontSize: 18, color: "#F2A900", marginBottom: 14 }}>{t.scheduleTitle}</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {loaded && schedule.length === 0 && (
              <div style={{ fontSize: 13.5, color: "#9A9DA4" }}>{t.noParts}</div>
            )}
            {schedule.map((item) => {
              const color = urgencyColor(item.ratio);
              return (
                <div key={item.id} className="stamp-border" style={{ background: "#24272C", borderRadius: 4, padding: "14px 16px", borderLeft: `4px solid ${color}` }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                    <div style={{ fontWeight: 600, fontSize: 15 }}>{item.name}</div>
                    <div className="owfont" style={{ color, fontSize: 13.5, fontWeight: 700, textAlign: "right" }}>
                      {formatRemaining(item.remainingKm, item.remainingMonths, t)}
                    </div>
                  </div>
                  <div className="responsive-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: 10 }}>
                    {item.everyKm != null && (
                      <div>
                        <label style={{ fontSize: 11.5, color: "#9A9DA4", display: "block", marginBottom: 3 }}>{t.lastKmLabel}</label>
                        <input className="mini-input glow-focus" type="number" inputMode="numeric" value={history[item.id]?.km ?? ""} onChange={(e) => updateHistory(item.id, { km: e.target.value })} placeholder="km" />
                      </div>
                    )}
                    {item.everyMonths != null && (
                      <div>
                        <label style={{ fontSize: 11.5, color: "#9A9DA4", display: "block", marginBottom: 3 }}>{t.lastDateLabel}</label>
                        <input className="mini-input glow-focus" type="date" value={history[item.id]?.date ?? ""} onChange={(e) => updateHistory(item.id, { date: e.target.value })} />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Symptom check */}
        <div className="stamp-border" style={{ background: "#24272C", borderRadius: 4, padding: 22 }}>
          <h2 className="owfont" style={{ fontSize: 18, color: "#F2A900", marginBottom: 6 }}>{t.symptomTitle}</h2>
          <p style={{ fontSize: 14, color: "#9A9DA4", marginTop: 0, marginBottom: 14 }}>{t.symptomDesc}</p>
          <textarea
            className="glow-focus"
            value={symptom}
            onChange={(e) => setSymptom(e.target.value)}
            placeholder={t.symptomPlaceholder}
            rows={3}
            style={{ width: "100%", background: "#1C1E22", color: "#EDEAE3", border: "1px solid #40434B", borderRadius: 3, padding: "12px", fontSize: 14, resize: "vertical", boxSizing: "border-box", marginBottom: 12 }}
          />
          <button
            onClick={runSymptomCheck}
            disabled={checking || !symptom.trim()}
            className="owfont primary-btn"
            style={{ background: checking ? "#5C4E1F" : "#F2A900", color: "#1C1E22", border: "none", borderRadius: 3, padding: "12px 26px", fontSize: 14, fontWeight: 700, cursor: checking ? "default" : "pointer", opacity: !symptom.trim() ? 0.5 : 1, width: "100%" }}
          >
            {checking ? t.analyzingBtn : t.analyzeBtn}
          </button>
          {error && <div style={{ marginTop: 16, color: "#E85D3D", fontSize: 14 }}>{error}</div>}
          {result && (
            <div style={{ marginTop: 18, paddingTop: 18, borderTop: "1px solid #40434B", fontSize: 14.5, lineHeight: 1.6, whiteSpace: "pre-wrap", color: "#D8D5CD" }}>
              {result}
              <div style={{ marginTop: 14, fontSize: 12, color: "#9A9DA4", whiteSpace: "normal" }}>{t.symptomDisclaimer}</div>
            </div>
          )}
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 28, flexWrap: "wrap", gap: 10 }}>
          <p style={{ fontSize: 12, color: "#6B6E75", margin: 0 }}>{t.footerNote}</p>
          <button className="reset-link" onClick={handleReset}>{t.resetLabel}</button>
        </div>
      </div>
    </div>
  );
}
