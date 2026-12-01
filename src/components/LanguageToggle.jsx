/*
 * MotoWart – © 2026 Felix Vogele. All rights reserved.
 * https://github.com/felix-vogele/Moto-Wart
 */
export default function LanguageToggle({ lang, setLang }) {
  return (
    <div className="segmented" role="group" aria-label="Language">
      <button type="button" aria-pressed={lang === "de"} onClick={() => setLang("de")}>DE</button>
      <button type="button" aria-pressed={lang === "en"} onClick={() => setLang("en")}>EN</button>
    </div>
  );
}
