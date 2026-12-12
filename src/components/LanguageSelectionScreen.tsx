import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Globe, Search } from 'lucide-react';
import { isRtl, SUPPORTED_LANGUAGES, tr } from '../i18n/translations';
import { audioManager } from '../services/audioManager';
import { Language } from '../types/game';

interface LanguageSelectionScreenProps {
  currentLanguage: Language;
  isFirstLaunch: boolean;
  onConfirmLanguage: (lang: Language) => void;
  onCancel?: () => void;
}

export const LanguageSelectionScreen: React.FC<LanguageSelectionScreenProps> = ({
  currentLanguage,
  isFirstLaunch,
  onConfirmLanguage,
  onCancel,
}) => {
  const [selected, setSelected] = useState<Language>(currentLanguage);
  const [query, setQuery] = useState('');

  const rtl = isRtl(selected);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SUPPORTED_LANGUAGES;
    return SUPPORTED_LANGUAGES.filter(
      (l) =>
        l.nativeName.toLowerCase().includes(q) ||
        l.englishName.toLowerCase().includes(q) ||
        l.code.toLowerCase().includes(q)
    );
  }, [query]);

  return (
    <div
      dir={rtl ? 'rtl' : 'ltr'}
      className="relative w-full h-full flex flex-col bg-[#040814] text-slate-100 overflow-hidden"
    >
      {/* Subtle futuristic cosmic glow */}
      <div
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          background:
            'radial-gradient(circle at 50% 10%, rgba(34, 211, 238, 0.18), transparent 52%), radial-gradient(circle at 80% 85%, rgba(168, 85, 247, 0.15), transparent 50%)',
        }}
      />

      {/* Top Header */}
      <header className="relative z-10 w-full px-4 pt-5 pb-3 border-b border-cyan-500/20 bg-[#070d1f]/85 backdrop-blur-md shrink-0">
        <div className="max-w-4xl mx-auto flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {!isFirstLaunch && onCancel && (
                <button
                  type="button"
                  onClick={() => {
                    audioManager.playClick();
                    onCancel();
                  }}
                  aria-label={tr(selected, 'back')}
                  className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-700 hover:border-cyan-400/60 text-slate-200 flex items-center justify-center transition shrink-0"
                >
                  {rtl ? <ArrowRight className="w-5 h-5" /> : <ArrowLeft className="w-5 h-5" />}
                </button>
              )}
              <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-400/40 flex items-center justify-center shrink-0">
                <Globe className="w-5 h-5 text-cyan-300" />
              </div>
              <div className="min-w-0">
                <h1 className="font-display text-lg sm:text-2xl font-extrabold tracking-wide text-white truncate">
                  {isFirstLaunch ? 'CHOOSE YOUR LANGUAGE' : tr(selected, 'chooseLangTitle')}
                </h1>
                <p className="text-xs text-slate-300 truncate">
                  {isFirstLaunch
                    ? 'Select your preferred language to begin your journey.'
                    : tr(selected, 'chooseLangSubtitle')}
                </p>
              </div>
            </div>
            <div className="font-mono-num text-xs text-cyan-300 shrink-0">
              {filtered.length} / 50
            </div>
          </div>

          {/* Search input */}
          <div className="relative">
            <Search
              className={`w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 ${
                rtl ? 'right-3.5' : 'left-3.5'
              }`}
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={tr(selected, 'searchLangPlaceholder')}
              aria-label={tr(selected, 'searchLangPlaceholder')}
              className={`w-full py-2.5 rounded-xl bg-[#091229] border border-slate-700 focus:border-cyan-400 focus:outline-none text-sm text-white placeholder:text-slate-400 ${
                rtl ? 'pr-10 pl-4' : 'pl-10 pr-4'
              }`}
            />
          </div>
        </div>
      </header>

      {/* Scrollable 50-Language Cards List */}
      <main className="relative z-10 flex-1 overflow-y-auto px-4 py-4">
        <div className="max-w-4xl mx-auto">
          {filtered.length === 0 ? (
            <div className="text-center py-12 text-sm text-slate-400">
              {tr(selected, 'noLanguagesFound')}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
              {filtered.map((langInfo) => {
                const active = selected === langInfo.code;
                const indexNum = SUPPORTED_LANGUAGES.findIndex((x) => x.code === langInfo.code) + 1;

                return (
                  <button
                    key={langInfo.code}
                    type="button"
                    onClick={() => {
                      audioManager.playClick();
                      setSelected(langInfo.code);
                    }}
                    className={`p-3.5 rounded-xl border text-start flex items-center justify-between gap-3 transition active:scale-[0.98] min-h-[64px] ${
                      active
                        ? 'bg-[#0e1e45] border-cyan-400 shadow-[0_0_20px_rgba(34,211,238,0.22)]'
                        : 'bg-[#091229]/90 border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-[11px] font-mono-num text-slate-400">
                        <span>{String(indexNum).padStart(2, '0')}</span>
                        <span>·</span>
                        <span className="uppercase text-cyan-300">{langInfo.code}</span>
                        {langInfo.rtl && <span>· RTL</span>}
                      </div>
                      <div
                        dir={langInfo.rtl ? 'rtl' : 'ltr'}
                        className="font-display font-bold text-base text-white truncate mt-0.5"
                      >
                        {langInfo.nativeName}
                      </div>
                      <div className="text-xs text-slate-400 truncate">{langInfo.englishName}</div>
                    </div>

                    <div
                      className={`w-6 h-6 rounded-full border flex items-center justify-center shrink-0 transition ${
                        active
                          ? 'bg-cyan-400 border-cyan-300 text-slate-950'
                          : 'border-slate-700 bg-slate-900/60'
                      }`}
                    >
                      {active && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </main>

      {/* Bottom Confirm Footer */}
      <footer className="relative z-10 w-full px-4 py-3.5 border-t border-cyan-500/20 bg-[#070d1f]/95 backdrop-blur-md shrink-0">
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-xs text-slate-300 flex items-center gap-2">
            <span className="text-slate-400">{tr(selected, 'langLabel')}:</span>
            <span className="font-bold text-cyan-300">
              {SUPPORTED_LANGUAGES.find((l) => l.code === selected)?.nativeName}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              audioManager.playPurchase();
              onConfirmLanguage(selected);
            }}
            className="w-full sm:w-auto min-w-[220px] py-3.5 px-8 rounded-xl bg-gradient-to-r from-cyan-500 to-sky-500 hover:from-cyan-400 hover:to-sky-400 text-slate-950 font-display font-extrabold text-sm tracking-wide shadow-[0_0_24px_rgba(6,182,212,0.35)] active:scale-[0.98] transition"
          >
            {isFirstLaunch && selected === 'en' ? 'CONTINUE' : tr(selected, 'continueBtn')}
          </button>
        </div>
      </footer>
    </div>
  );
};
