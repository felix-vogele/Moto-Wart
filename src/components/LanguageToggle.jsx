export default function LanguageToggle({ lang, setLang }) {
  return (
    <div className="segmented" role="group" aria-label="Language">
      <button type="button" aria-pressed={lang === "de"} onClick={() => setLang("de")}>DE</button>
      <button type="button" aria-pressed={lang === "en"} onClick={() => setLang("en")}>EN</button>
    </div>
  );
}
