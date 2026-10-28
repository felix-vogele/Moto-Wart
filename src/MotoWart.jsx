import { useState, useEffect } from "react";
import { supabase } from "./supabaseClient";
import { T } from "./i18n.js";
import { useBikeData } from "./useBikeData.js";
import Icon from "./components/Icon.jsx";
import AuthScreen from "./components/AuthScreen.jsx";
import Overview from "./components/Overview.jsx";
import ScanView from "./components/ScanView.jsx";
import DiagnoseView from "./components/DiagnoseView.jsx";
import BikeView from "./components/BikeView.jsx";

const LANG_KEY = "motowart-lang";

// Sprache pro Gerät merken — Speicher kann fehlen (privater Modus), dann Deutsch.
function loadLang() {
  try {
    return localStorage.getItem(LANG_KEY) === "en" ? "en" : "de";
  } catch {
    return "de";
  }
}

export default function MotoWart() {
  const [lang, setLangState] = useState(loadLang);
  const t = T[lang];
  function setLang(next) {
    setLangState(next);
    try {
      localStorage.setItem(LANG_KEY, next);
    } catch {
      // nur Komfort — ohne Speicher bleibt die Wahl bis zum Neuladen
    }
  }

  const [session, setSession] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [tab, setTab] = useState("overview");
  // Erhöhen setzt Scan- und Diagnose-Ansicht zurück (nach "Daten zurücksetzen")
  const [resetCount, setResetCount] = useState(0);

  const data = useBikeData(session);

  // ---- Session beobachten ----
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthChecked(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  // Nach Tab-Wechsel oben anfangen
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [tab]);

  if (!authChecked) return null;
  if (!session) return <AuthScreen t={t} lang={lang} setLang={setLang} onAuthed={setSession} />;

  async function handleReset() {
    if (!window.confirm(t.resetConfirm)) return;
    await data.resetAll();
    setResetCount((n) => n + 1);
    setTab("overview");
  }

  const { saveStatus, loaded, loadError, catalog, bikeRow } = data;
  const saveLabel =
    saveStatus === "saving" ? t.saving : saveStatus === "saved" ? t.saved : saveStatus === "error" ? t.saveError : "";
  const bikeLabel = catalog[bikeRow?.model_key]?.label ?? bikeRow?.custom_label ?? t.unnamedBike;

  const tabs = [
    { id: "overview", label: t.tabOverview, icon: "gauge" },
    { id: "scan", label: t.tabScan, icon: "camera", primary: true },
    { id: "diagnose", label: t.tabDiagnose, icon: "stethoscope" },
    { id: "bike", label: t.tabBike, icon: "bike" },
  ];

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <div className="logo">
            <Icon name="gauge" size={20} />
          </div>
          <span className="brand-name">MotoWart</span>
        </div>
        {saveLabel && <span className={`save-status${saveStatus === "error" ? " error" : ""}`}>{saveLabel}</span>}
      </header>

      {loadError ? (
        <p className="notice notice-error">{t.loadError}</p>
      ) : (
        !loaded && <p className="muted">{t.loading}</p>
      )}

      {/* Alle Ansichten bleiben gemountet, damit Eingaben und Ergebnisse beim Tab-Wechsel erhalten bleiben. */}
      <main>
        <section hidden={tab !== "overview"}>
          <Overview t={t} lang={lang} data={data} bikeLabel={bikeLabel} onSetUpBike={() => setTab("bike")} />
        </section>
        <section hidden={tab !== "scan"}>
          <ScanView key={resetCount} t={t} lang={lang} data={data} onDone={() => setTab("overview")} />
        </section>
        <section hidden={tab !== "diagnose"}>
          <DiagnoseView key={resetCount} t={t} lang={lang} data={data} />
        </section>
        <section hidden={tab !== "bike"}>
          <BikeView
            t={t}
            lang={lang}
            setLang={setLang}
            data={data}
            email={session.user.email}
            onReset={handleReset}
            onLogout={() => supabase.auth.signOut()}
          />
        </section>
      </main>

      <nav className="tabbar">
        <div className="tabbar-inner">
          {tabs.map((item) => (
            <button
              key={item.id}
              className={`tab${item.primary ? " tab-scan" : ""}`}
              aria-current={tab === item.id ? "page" : undefined}
              onClick={() => setTab(item.id)}
            >
              {item.primary ? (
                <span className="tab-scan-btn">
                  <Icon name={item.icon} size={24} />
                </span>
              ) : (
                <Icon name={item.icon} size={22} />
              )}
              {item.label}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}
