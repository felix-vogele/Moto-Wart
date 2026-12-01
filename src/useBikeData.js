/*
 * MotoWart – © 2026 Felix Vogele. All rights reserved.
 * https://github.com/felix-vogele/Moto-Wart
 */
// Laden und Speichern von Katalog, Motorrädern, eigenen Intervallen und Verlauf.
// Die Ansichten bekommen nur Werte und Änderungsfunktionen — Supabase kennt nur dieser Hook.
import { useState, useMemo, useRef, useEffect } from "react";
import { supabase } from "./supabaseClient";
import { DEFAULT_CUSTOM_INTERVALS, toParts } from "../shared/catalog.js";
import { toInputValue, toIntOrNull, toPositiveIntOrNull } from "./lib.js";

const SAVE_DELAY_MS = 500;
const ACTIVE_BIKE_KEY = "motowart-active-bike";
const BIKE_FIELDS = "id, model_key, custom_label, km, created_at";

// Zuletzt gewähltes Bike pro Gerät merken (Speicher kann fehlen, z.B. privater Modus).
function loadActiveBikeId() {
  try {
    return localStorage.getItem(ACTIVE_BIKE_KEY);
  } catch {
    return null;
  }
}
function storeActiveBikeId(id) {
  try {
    if (id) localStorage.setItem(ACTIVE_BIKE_KEY, id);
    else localStorage.removeItem(ACTIVE_BIKE_KEY);
  } catch {
    // nur Komfort
  }
}

export function useBikeData(session) {
  const [catalog, setCatalog] = useState({}); // { key: { label, parts } }
  const [bikes, setBikes] = useState([]); // alle Bikes des Nutzers, älteste zuerst
  const [activeId, setActiveId] = useState(null);
  const [history, setHistory] = useState({}); // aktives Bike: { part_id: { km, date } }
  const [intervals, setIntervals] = useState({}); // aktives Bike, eigenes Modell: { part_id: { km, months } }

  const [listLoaded, setListLoaded] = useState(false);
  const [detailsFor, setDetailsFor] = useState(null); // Bike-ID, deren Verlauf/Intervalle geladen sind
  const [loadError, setLoadError] = useState(false);
  const [saveStatus, setSaveStatus] = useState(null);
  // Immer aktuelle Werte (auch zwischen zwei Renders), damit mehrere
  // Änderungen direkt hintereinander sich nicht gegenseitig überschreiben.
  const bikesRef = useRef([]);
  const activeIdRef = useRef(null);
  activeIdRef.current = activeId;
  const historyRef = useRef({});
  const intervalsRef = useRef({});
  // Entprellte Speichervorgänge: { key: { timer, run } }
  const pendingSaves = useRef({});

  function setBikesBoth(next) {
    bikesRef.current = next;
    setBikes(next);
  }

  // ---- Katalog + Liste der Bikes laden, sobald eingeloggt ----
  useEffect(() => {
    if (!session) return;
    let cancelled = false;
    const fetchBikes = () =>
      supabase.from("bikes").select(BIKE_FIELDS).eq("user_id", session.user.id).order("created_at");

    (async () => {
      setListLoaded(false);
      setDetailsFor(null);
      setLoadError(false);
      try {
        const { data: models, error: catalogErr } = await supabase
          .from("bike_models")
          .select("key, label, bike_model_parts(part_id, every_km, every_months)")
          .order("label");
        if (catalogErr) throw catalogErr;
        const c = {};
        for (const m of models) c[m.key] = { label: m.label, parts: toParts(m.bike_model_parts) };

        let { data: rows, error: selectErr } = await fetchBikes();
        if (selectErr) throw selectErr;
        if (rows.length === 0) {
          const { error: insertErr } = await supabase
            .from("bikes")
            .insert({ user_id: session.user.id, model_key: models[0]?.key ?? null, km: null });
          if (insertErr) throw insertErr;
          ({ data: rows } = await fetchBikes());
        }
        if (!rows?.length) throw new Error("bike missing");
        if (cancelled) return;

        const stored = loadActiveBikeId();
        setCatalog(c);
        setBikesBoth(rows);
        setActiveId(rows.some((b) => b.id === stored) ? stored : rows[0].id);
        setListLoaded(true);
      } catch (err) {
        console.error("load error", err);
        if (!cancelled) setLoadError(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [session?.user?.id]);

  // ---- Verlauf + eigene Intervalle des aktiven Bikes laden ----
  useEffect(() => {
    if (!activeId) return;
    let cancelled = false;
    storeActiveBikeId(activeId);
    (async () => {
      try {
        const [historyRes, intervalsRes] = await Promise.all([
          supabase.from("service_history").select("part_id, km, service_date").eq("bike_id", activeId),
          supabase.from("custom_intervals").select("part_id, every_km, every_months").eq("bike_id", activeId),
        ]);
        if (historyRes.error) throw historyRes.error;
        if (intervalsRes.error) throw intervalsRes.error;
        if (cancelled) return;

        const h = {};
        for (const row of historyRes.data) {
          h[row.part_id] = { km: toInputValue(row.km), date: row.service_date || "" };
        }
        const iv = {};
        for (const row of intervalsRes.data) {
          iv[row.part_id] = { km: toInputValue(row.every_km), months: toInputValue(row.every_months) };
        }
        historyRef.current = h;
        setHistory(h);
        intervalsRef.current = iv;
        setIntervals(iv);
        setDetailsFor(activeId);
      } catch (err) {
        console.error("load error", err);
        if (!cancelled) setLoadError(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeId]);

  const loaded = listLoaded && detailsFor === activeId;
  const bikeRow = bikes.find((b) => b.id === activeId) ?? null;

  // ---- Speichern ----
  async function runSave(promise) {
    setSaveStatus("saving");
    const res = await promise;
    if (res.error) console.error("save error", res.error);
    setSaveStatus(res.error ? "error" : "saved");
    return res;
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

  // Führt alle noch wartenden Speichervorgänge sofort aus — vor KI-Aufrufen
  // (der Server liest Modell und km-Stand aus der Datenbank) und vor dem Bike-Wechsel.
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

  function patchBikeLocally(id, patch) {
    setBikesBoth(bikesRef.current.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  }

  function updateBike(patch) {
    const id = activeId;
    patchBikeLocally(id, patch);
    scheduleSave(`bike:${id}`, () => {
      const b = bikesRef.current.find((x) => x.id === id);
      if (!b) return Promise.resolve();
      return runSave(
        supabase.from("bikes").update({ model_key: b.model_key, custom_label: b.custom_label, km: b.km }).eq("id", id)
      );
    });
  }

  // Ändert einen Verlaufseintrag. `patch` kann km und/oder date enthalten.
  // `immediate` speichert sofort (z.B. nach einem Scan). `bikeId` hält einen
  // Scan beim Bike, für das er gestartet wurde, auch wenn inzwischen gewechselt wurde.
  function updateHistory(partId, patch, { immediate = false, bikeId = activeIdRef.current } = {}) {
    if (!bikeId) return;
    const isActive = bikeId === activeIdRef.current;
    const entry = { ...((isActive && historyRef.current[partId]) || {}), ...patch };
    if (isActive) {
      historyRef.current = { ...historyRef.current, [partId]: entry };
      setHistory(historyRef.current);
    }

    const key = `history:${bikeId}:${partId}`;
    const save = () =>
      runSave(
        supabase.from("service_history").upsert(
          { bike_id: bikeId, part_id: partId, km: toIntOrNull(entry.km), service_date: entry.date || null },
          { onConflict: "bike_id,part_id" }
        )
      );
    if (immediate) {
      clearTimeout(pendingSaves.current[key]?.timer);
      delete pendingSaves.current[key];
      return save();
    }
    scheduleSave(key, save);
  }

  // Ändert ein eigenes Intervall. Sind km und Monate leer, wird das Teil
  // nicht mehr verfolgt und der Eintrag gelöscht.
  function updateInterval(partId, patch) {
    const entry = { ...(intervalsRef.current[partId] || { km: "", months: "" }), ...patch };
    intervalsRef.current = { ...intervalsRef.current, [partId]: entry };
    setIntervals(intervalsRef.current);
    const bikeId = activeId;
    if (!bikeId) return;

    const everyKm = toPositiveIntOrNull(entry.km);
    const everyMonths = toPositiveIntOrNull(entry.months);
    scheduleSave(`interval:${bikeId}:${partId}`, () =>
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

  // `null` = nicht gelistetes Modell mit eigenen Intervallen
  function selectModel(modelKey) {
    updateBike({ model_key: modelKey });
    // Beim ersten Wechsel auf "eigenes Modell" mit Richtwerten vorbelegen.
    if (modelKey == null && Object.keys(intervalsRef.current).length === 0) {
      for (const [partId, d] of Object.entries(DEFAULT_CUSTOM_INTERVALS)) {
        updateInterval(partId, { km: toInputValue(d.everyKm), months: toInputValue(d.everyMonths) });
      }
    }
  }

  // ---- Mehrere Bikes ----
  async function selectBike(id) {
    if (id === activeId) return;
    await flushSaves();
    historyRef.current = {};
    setHistory({});
    intervalsRef.current = {};
    setIntervals({});
    setActiveId(id);
  }

  async function addBike() {
    await flushSaves();
    const { data: row, error: err } = await runSave(
      supabase
        .from("bikes")
        .insert({ user_id: session.user.id, model_key: Object.keys(catalog)[0] ?? null, km: null })
        .select(BIKE_FIELDS)
        .single()
    );
    if (err || !row) return false;
    setBikesBoth([...bikesRef.current, row]);
    setActiveId(row.id);
    return true;
  }

  // Löscht das aktive Bike samt Verlauf und Intervallen (das letzte bleibt immer).
  async function deleteActiveBike() {
    const id = activeId;
    if (!id || bikesRef.current.length < 2) return false;
    await flushSaves();
    const { error: err } = await runSave(supabase.from("bikes").delete().eq("id", id));
    if (err) return false;
    const rest = bikesRef.current.filter((b) => b.id !== id);
    setBikesBoth(rest);
    setActiveId(rest[0].id);
    return true;
  }

  // Setzt das aktive Bike auf den Ausgangszustand zurück.
  async function resetAll() {
    const bikeId = activeId;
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
    patchBikeLocally(bikeId, reset);
    historyRef.current = {};
    setHistory({});
    intervalsRef.current = {};
    setIntervals({});
  }

  // Löscht das ganze Konto inkl. aller Bikes (Datenbank-Funktion delete_account).
  async function deleteAccount() {
    cancelSaves();
    const { error: err } = await supabase.rpc("delete_account");
    if (err) {
      console.error("delete account", err);
      return false;
    }
    storeActiveBikeId(null);
    return true;
  }

  const isCustom = loaded && !bikeRow?.model_key;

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

  // Anzeigename eines Bikes
  function bikeLabelOf(b, fallback) {
    return catalog[b?.model_key]?.label ?? b?.custom_label ?? fallback;
  }

  return {
    loaded,
    loadError,
    saveStatus,
    catalog,
    bikes,
    bikeRow,
    history,
    intervals,
    isCustom,
    parts,
    bikeLabelOf,
    updateBike,
    updateHistory,
    updateInterval,
    selectModel,
    selectBike,
    addBike,
    deleteActiveBike,
    flushSaves,
    resetAll,
    deleteAccount,
  };
}
