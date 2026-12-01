/*
 * MotoWart – © 2026 Felix Vogele. All rights reserved.
 * https://github.com/felix-vogele/Moto-Wart
 */
import { useMemo, useState } from "react";
import Icon, { PART_ICONS } from "./Icon.jsx";
import BikeSwitcher from "./BikeSwitcher.jsx";
import {
  buildSchedule,
  statusOf,
  usedFraction,
  formatRemaining,
  formatRemainingShort,
  formatInterval,
  formatDate,
  toInputValue,
  toIntOrNull,
  todayIso,
} from "../lib.js";

const STATUS_ORDER = ["due", "soon", "ok", "missing"];

// Startseite: km-Stand, Zusammenfassung und alle Teile nach Dringlichkeit.
export default function Overview({ t, lang, data, bikeLabel, onSetUpBike }) {
  const { loaded, bikes, bikeRow, parts, history, updateBike, updateHistory } = data;
  const [openPart, setOpenPart] = useState(null);
  const today = useMemo(() => new Date(), []);
  const currentKm = bikeRow?.km ?? null;

  const schedule = useMemo(
    () => buildSchedule(parts, history, currentKm, today, lang),
    [parts, history, currentKm, today, lang]
  );

  const counts = {};
  for (const item of schedule) {
    const s = statusOf(item.ratio);
    counts[s] = (counts[s] || 0) + 1;
  }
  const statusLabel = { due: t.statusDue, soon: t.statusSoon, ok: t.statusOk, missing: t.statusMissing };

  return (
    <>
      {bikes.length > 1 && <BikeSwitcher t={t} data={data} onAdded={onSetUpBike} />}
      <div className="card hero">
        <div className="hero-bike">
          {t.yourBike}
          <strong>{bikeLabel}</strong>
        </div>
        <label className="km-field">
          <input
            type="number"
            inputMode="numeric"
            aria-label={t.kmLabel}
            value={toInputValue(currentKm)}
            disabled={!loaded}
            onChange={(e) => updateBike({ km: toIntOrNull(e.target.value) })}
            placeholder={t.kmPlaceholder}
          />
          <span>km</span>
          <Icon name="pencil" size={18} />
        </label>
        {schedule.length > 0 && (
          <div className="chips">
            {STATUS_ORDER.filter((s) => counts[s]).map((s) => (
              <span key={s} className={`chip chip-${s}`}>
                {counts[s]} {statusLabel[s]}
              </span>
            ))}
          </div>
        )}
      </div>

      {loaded && currentKm == null && <p className="notice notice-info" style={{ marginTop: 12 }}>{t.startHint}</p>}
      {loaded && currentKm != null && counts.missing > 0 && (
        <p className="notice notice-info" style={{ marginTop: 12 }}>{t.missingHint}</p>
      )}

      <h2 className="section-title">{t.scheduleTitle}</h2>
      {loaded && schedule.length === 0 ? (
        <div className="card stack">
          <span>{t.noParts}</span>
          <button className="btn btn-secondary" onClick={onSetUpBike}>{t.setUpBike}</button>
        </div>
      ) : (
        <div className="stack">
          {schedule.map((item) => (
            <PartCard
              key={item.id}
              item={item}
              t={t}
              currentKm={currentKm}
              open={openPart === item.id}
              onToggle={() => setOpenPart(openPart === item.id ? null : item.id)}
              entry={history[item.id] || {}}
              updateHistory={updateHistory}
            />
          ))}
        </div>
      )}
    </>
  );
}

function PartCard({ item, t, currentKm, open, onToggle, entry, updateHistory }) {
  const status = statusOf(item.ratio);
  const lastParts = [];
  if (item.lastKm != null) lastParts.push(`${item.lastKm.toLocaleString(t.locale)} km`);
  if (item.lastDate) lastParts.push(formatDate(item.lastDate, t.locale));

  // Trägt den heutigen Tag und den aktuellen km-Stand als letzten Service ein.
  function markDone() {
    const patch = { date: todayIso() };
    if (item.everyKm && currentKm != null) patch.km = String(currentKm);
    updateHistory(item.id, patch, { immediate: true });
  }

  return (
    <div className={`part part--${status}`}>
      <button className="part-head" onClick={onToggle} aria-expanded={open}>
        <span className="part-icon">
          <Icon name={PART_ICONS[item.id] || "wrench"} />
        </span>
        <span className="part-main">
          {/* Umbruch nach "/" erlauben, z.B. "Kette schmieren/spannen" */}
          <span className="part-name">{item.name.replaceAll("/", "/​")}</span>
          <span className="part-meta">{formatInterval(item, t)}</span>
        </span>
        <span className="part-remaining">{formatRemainingShort(item, t)}</span>
        <span className="chev">
          <Icon name="chevron" size={18} />
        </span>
      </button>
      <div className="bar">
        <i style={{ width: `${Math.round(usedFraction(item.ratio) * 100)}%` }} />
      </div>
      <div className="part-foot">
        <span>{lastParts.length ? `${t.lastService}: ${lastParts.join(" · ")}` : t.noServiceYet}</span>
        {!open && (status === "due" || status === "soon") && (
          <button className="btn btn-secondary btn-small" onClick={markDone}>
            <Icon name="check" size={16} /> {t.doneBtn}
          </button>
        )}
      </div>

      {open && (
        <div className="part-edit stack">
          {item.remainingKm != null && item.remainingMonths != null && (
            <div className="muted">{formatRemaining(item.remainingKm, item.remainingMonths, t)}</div>
          )}
          <div className="grid-2">
            {item.everyKm != null && (
              <div>
                <label className="label" htmlFor={`km-${item.id}`}>{t.lastKmLabel}</label>
                <input
                  id={`km-${item.id}`}
                  className="input"
                  type="number"
                  inputMode="numeric"
                  value={entry.km ?? ""}
                  onChange={(e) => updateHistory(item.id, { km: e.target.value })}
                  placeholder="km"
                />
              </div>
            )}
            {item.everyMonths != null && (
              <div>
                <label className="label" htmlFor={`date-${item.id}`}>{t.lastDateLabel}</label>
                <input
                  id={`date-${item.id}`}
                  className="input"
                  type="date"
                  value={entry.date ?? ""}
                  onChange={(e) => updateHistory(item.id, { date: e.target.value })}
                />
              </div>
            )}
          </div>
          <button className="btn btn-secondary" onClick={markDone}>
            <Icon name="check" size={18} /> {t.doneTodayBtn}
          </button>
        </div>
      )}
    </div>
  );
}
