/*
 * MotoWart – © 2026 Felix Vogele. All rights reserved.
 * https://github.com/felix-vogele/Moto-Wart
 */
import { useState } from "react";
import { supabase } from "../supabaseClient";
import Icon from "./Icon.jsx";
import LanguageToggle from "./LanguageToggle.jsx";

// ---- Login-/Registrierungs-Maske ----
export default function AuthScreen({ t, lang, setLang, onAuthed }) {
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
    <div className="auth">
      <div className="auth-head">
        <div className="logo logo-lg">
          <Icon name="gauge" size={30} />
        </div>
        <h1 className="auth-title">MotoWart</h1>
        <p className="auth-tagline">{t.tagline}</p>
      </div>

      <form className="card stack" onSubmit={submit}>
        <h2 style={{ margin: "0 0 4px", fontSize: 18 }}>{mode === "login" ? t.loginTitle : t.signupTitle}</h2>
        <div>
          <label className="label" htmlFor="auth-email">{t.emailLabel}</label>
          <input id="auth-email" className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="auth-password">{t.passwordLabel}</label>
          <input
            id="auth-password"
            className="input"
            type="password"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        {error && <div className="error-text">{error}</div>}
        <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
          {mode === "login" ? t.loginBtn : t.signupBtn}
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => setMode(mode === "login" ? "signup" : "login")}>
          {mode === "login" ? t.authSwitchToSignup : t.authSwitchToLogin}
        </button>
      </form>

      <div className="auth-lang">
        <LanguageToggle lang={lang} setLang={setLang} />
      </div>
    </div>
  );
}
