/*
 * MotoWart – © 2026 Felix Vogele. All rights reserved.
 * https://github.com/felix-vogele/Moto-Wart
 */
import { useRef, useState } from "react";
import { PART_NAMES } from "../../shared/catalog.js";
import Icon from "./Icon.jsx";
import { imageToJpegBase64, postJson, formatDate } from "../lib.js";

// Beleg fotografieren → Gemini liest Datum, km und Arbeiten aus → Verlauf wird eingetragen.
export default function ScanView({ t, lang, data, onDone }) {
  const { flushSaves, updateHistory, bikeRow } = data;
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState(null);
  const [scanSummary, setScanSummary] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const fileInputRef = useRef(null);

  async function handleFileSelected(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const bikeId = bikeRow?.id;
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
      const parsed = await postJson("/api/scan-receipt", { base64, mediaType: "image/jpeg", lang, bikeId });

      if (parsed.matchedParts.length === 0) {
        setScanError(t.scanErrorNoMatch);
      } else {
        const patch = {};
        if (parsed.serviceKm != null) patch.km = String(parsed.serviceKm);
        if (parsed.serviceDate) patch.date = parsed.serviceDate;
        await Promise.all(parsed.matchedParts.map((partId) => updateHistory(partId, patch, { immediate: true, bikeId })));
        const names = parsed.matchedParts.map((id) => PART_NAMES[id]?.[lang]).filter(Boolean).join(", ");
        setScanSummary(
          `${t.scanFoundPrefix}: ${names} — ${
            parsed.serviceDate ? `${t.scanDatePrefix} ${formatDate(parsed.serviceDate, t.locale)}` : t.scanNoDate
          }${parsed.serviceKm != null ? `, ${parsed.serviceKm.toLocaleString(t.locale)} km` : ""}. ${t.scanAutoNote}`
        );
      }
    } catch (err) {
      setScanError(err.status === 503 ? t.aiBusy : t.scanErrorGeneric);
    } finally {
      setScanning(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  return (
    <>
      <h1 className="view-title">{t.scanTitle}</h1>
      <p className="view-desc">{t.scanDesc}</p>

      <button
        type="button"
        className={`dropzone${scanning ? " busy" : ""}`}
        onClick={() => fileInputRef.current?.click()}
        disabled={scanning}
      >
        {previewUrl ? (
          <img src={previewUrl} alt={t.scanPreviewAlt} />
        ) : (
          <span className="dropzone-icon">
            <Icon name="camera" size={30} />
          </span>
        )}
        <strong>{scanning ? t.scanDropBusy : t.scanDropIdle}</strong>
      </button>
      <input ref={fileInputRef} type="file" accept="image/*" capture="environment" onChange={handleFileSelected} hidden />

      {scanSummary && (
        <div className="stack" style={{ marginTop: 14 }}>
          <div className="notice notice-ok">{scanSummary}</div>
          <button className="btn btn-secondary" onClick={onDone}>{t.scanToOverview}</button>
        </div>
      )}
      {scanError && <div className="notice notice-error" style={{ marginTop: 14 }}>{scanError}</div>}
    </>
  );
}
