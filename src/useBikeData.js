/*
 * MotoWart – © 2026 Felix Vogele. All rights reserved.
 * https://github.com/felix-vogele/Moto-Wart
 */
// Laden und Speichern von Katalog, Bike, eigenen Intervallen und Verlauf.
// Die Ansichten bekommen nur Werte und Änderungsfunktionen — Supabase kennt nur dieser Hook.
import { useState, useMemo, useRef, useEffect } from "react";
import { supabase } from "./supabaseClient";
import { DEFAULT_CUSTOM_INTERVALS, toParts } from "../shared/catalog.js";
import { toInputValue, toIntOrNull, toPositiveIntOrNull } from "./lib.js";

const SAVE_DELAY_MS = 500;

export function useBikeData(session) {
  const [catalog, setCatalog] = useState({}); // { key: { label, parts } }
  const [bikeRow, setBikeRow] = useState(null); // { id, model_key, custom_label, km }
  const [history, setHistory] = useState({}); // { part_id: { km, date } }
  const [intervals, setIntervals] = useState({}); // eigenes Modell: { part_id: { km, months } }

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

  async function resetAll() {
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

  return {
    loaded,
    loadError,
    saveStatus,
    catalog,
    bikeRow,
    history,
    intervals,
    isCustom,
    parts,
    updateBike,
    updateHistory,
    updateInterval,
    selectModel,
    flushSaves,
    resetAll,
  };
}
