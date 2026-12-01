/*
 * MotoWart – © 2026 Felix Vogele. All rights reserved.
 * https://github.com/felix-vogele/Moto-Wart
 */
import { PART_NAMES, PART_IDS } from "../../shared/catalog.js";
import Icon from "./Icon.jsx";
import LanguageToggle from "./LanguageToggle.jsx";
import BikeSwitcher from "./BikeSwitcher.jsx";
import { toIntOrNull } from "../lib.js";

// Wert im Modell-Dropdown für ein nicht gelistetes Modell mit eigenen Intervallen
const CUSTOM_MODEL = "__custom";

// Modell, eigene Intervalle und Konto-Einstellungen — braucht man selten.
export default function BikeView({ t, lang, setLang, data, email, onReset, onLogout, onDeleteAccount }) {
  const { loaded, catalog, bikes, bikeRow, isCustom, intervals, selectModel, updateBike, updateInterval } = data;

  function handleDeleteBike() {
    const name = data.bikeLabelOf(bikeRow, t.unnamedBike);
    if (window.confirm(t.deleteBikeConfirm.replace("{name}", name))) data.deleteActiveBike();
  }

  return (
    <>
      <h1 className="view-title">{t.myBikes}</h1>
      <BikeSwitcher t={t} data={data} />

      <div className="card stack">
        <div>
          <label className="label" htmlFor="bike-model">{t.modelLabel}</label>
          <select
            id="bike-model"
            className="input"
            value={isCustom ? CUSTOM_MODEL : bikeRow?.model_key ?? ""}
            disabled={!loaded}
            onChange={(e) => selectModel(e.target.value === CUSTOM_MODEL ? null : e.target.value)}
          >
            {Object.entries(catalog).map(([key, b]) => (
              <option key={key} value={key}>{b.label}</option>
            ))}
            <option value={CUSTOM_MODEL}>{t.customModelOption}</option>
          </select>
        </div>
        {isCustom && (
          <div>
            <label className="label" htmlFor="bike-label">{t.customLabelLabel}</label>
            <input
              id="bike-label"
              className="input"
              type="text"
              maxLength={80}
              value={bikeRow?.custom_label ?? ""}
              onChange={(e) => updateBike({ custom_label: e.target.value || null })}
              placeholder={t.customLabelPlaceholder}
            />
          </div>
        )}
        <div>
          <label className="label" htmlFor="bike-km">{t.kmLabel}</label>
          <input
            id="bike-km"
            className="input"
            type="number"
            inputMode="numeric"
            value={bikeRow?.km ?? ""}
            disabled={!loaded}
            onChange={(e) => updateBike({ km: toIntOrNull(e.target.value) })}
            placeholder={t.kmPlaceholder}
          />
        </div>
        {bikes.length > 1 && (
          <button className="btn btn-danger" onClick={handleDeleteBike} disabled={!loaded}>
            <Icon name="trash" size={18} /> {t.deleteBikeBtn}
          </button>
        )}
      </div>

      {isCustom && (
        <>
          <h2 className="section-title">{t.intervalsTitle}</h2>
          <p className="view-desc" style={{ fontSize: 13.5 }}>{t.intervalsHint}</p>
          <div className="stack">
            {PART_IDS.map((partId) => (
              <div key={partId} className="card">
                <div style={{ fontWeight: 600, marginBottom: 10 }}>{PART_NAMES[partId][lang]}</div>
                <div className="grid-2">
                  <div>
                    <label className="label" htmlFor={`iv-km-${partId}`}>{t.everyKmLabel}</label>
                    <input
                      id={`iv-km-${partId}`}
                      className="input"
                      type="number"
                      inputMode="numeric"
                      min={1}
                      value={intervals[partId]?.km ?? ""}
                      onChange={(e) => updateInterval(partId, { km: e.target.value })}
                      placeholder="km"
                    />
                  </div>
                  <div>
                    <label className="label" htmlFor={`iv-months-${partId}`}>{t.everyMonthsLabel}</label>
                    <input
                      id={`iv-months-${partId}`}
                      className="input"
                      type="number"
                      inputMode="numeric"
                      min={1}
                      value={intervals[partId]?.months ?? ""}
                      onChange={(e) => updateInterval(partId, { months: e.target.value })}
                      placeholder={t.monthsShort}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <h2 className="section-title">{t.settingsTitle}</h2>
      <div className="card stack">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          <span>{t.languageLabel}</span>
          <LanguageToggle lang={lang} setLang={setLang} />
        </div>
        <div className="muted">
          {t.accountLabel} {email}
        </div>
        <button className="btn btn-secondary" onClick={onLogout}>
          <Icon name="logout" size={18} /> {t.logoutBtn}
        </button>
        <button className="btn btn-danger" onClick={onReset}>{t.resetLabel}</button>
        <button className="btn btn-danger" onClick={onDeleteAccount}>
          <Icon name="trash" size={18} /> {t.deleteAccountBtn}
        </button>
      </div>

      <p className="muted" style={{ marginTop: 20 }}>{t.footerNote}</p>
    </>
  );
}
