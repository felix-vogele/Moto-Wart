/*
 * MotoWart – © 2026 Felix Vogele. All rights reserved.
 * https://github.com/felix-vogele/Moto-Wart
 */
import { useState } from "react";
import { postJson } from "../lib.js";

// Symptom in eigenen Worten → KI-Einschätzung.
export default function DiagnoseView({ t, lang, data }) {
  const { flushSaves, bikeRow } = data;
  const [symptom, setSymptom] = useState("");
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  async function runSymptomCheck() {
    if (!symptom.trim()) return;
    setChecking(true);
    setError(null);
    setResult(null);
    try {
      await flushSaves();
      const { text } = await postJson("/api/symptom-check", { symptom: symptom.trim(), lang, bikeId: bikeRow?.id });
      setResult(text);
    } catch (e) {
      setError(e.status === 503 ? t.aiBusy : t.symptomErrorGeneric);
    } finally {
      setChecking(false);
    }
  }

  return (
    <>
      <h1 className="view-title">{t.symptomTitle}</h1>
      <p className="view-desc">{t.symptomDesc}</p>

      <div className="card stack">
        <textarea
          className="input"
          value={symptom}
          onChange={(e) => setSymptom(e.target.value)}
          placeholder={t.symptomPlaceholder}
          aria-label={t.symptomTitle}
          rows={4}
          maxLength={1000}
        />
        <button className="btn btn-primary btn-block" onClick={runSymptomCheck} disabled={checking || !symptom.trim()}>
          {checking ? t.analyzingBtn : t.analyzeBtn}
        </button>
        {error && <div className="error-text">{error}</div>}
      </div>

      {result && (
        <div className="card result">
          {result}
          <div className="disclaimer">{t.symptomDisclaimer}</div>
        </div>
      )}
    </>
  );
}
