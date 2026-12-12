import React, { useState } from 'react';
import { Globe, Home, Package, RotateCcw, Sparkles, Trophy } from 'lucide-react';
import { MISSIONS } from '../data/economy';
import { getMissionTitle, isRtl, LANGUAGE_MAP, tr } from '../i18n/translations';
import { audioManager } from '../services/audioManager';
import { GameSettings, PlayerSaveData, RunSummary } from '../types/game';
import { CurrencyHeader } from './CurrencyHeader';

interface SettingsScreenProps {
  save: PlayerSaveData;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onOpenLanguagePicker: () => void;
  onResetSave: () => void;
  onBack: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  save,
  onUpdateSettings,
  onOpenLanguagePicker,
  onResetSave,
  onBack,
}) => {
  const s = save.settings;
  const lang = s.language;
  const rtl = isRtl(lang);
  const [confirmReset, setConfirmReset] = useState(false);
  const currentLangInfo = LANGUAGE_MAP[lang];

  return (
    <div dir={rtl ? 'rtl' : 'ltr'} className="w-full h-full flex flex-col bg-[#040814] text-slate-100">
      <CurrencyHeader save={save} title={tr(lang, 'settings')} onBack={onBack} />

      <div className="flex-1 overflow-y-auto px-4 py-5">
        <div className="max-w-2xl mx-auto space-y-5">
          {/* Sound Effects & Ambience Only (Strict No-Music Policy) */}
          <section className="bg-[#091229] border border-slate-800 rounded-2xl p-5 space-y-4 text-xs">
            <div className="flex items-center justify-between gap-4">
              <span className="text-slate-200 font-semibold">{tr(lang, 'masterMute')}</span>
              <button
                type="button"
                onClick={() => {
                  const nextMuted = s.sfxEnabled;
                  onUpdateSettings({ sfxEnabled: !nextMuted });
                  if (!nextMuted) audioManager.playClick();
                }}
                className={`px-4 py-1.5 rounded-lg font-semibold transition ${
                  !s.sfxEnabled ? 'bg-rose-500 text-white' : 'bg-slate-800 text-slate-300'
                }`}
              >
                {!s.sfxEnabled ? tr(lang, 'on') : tr(lang, 'off')}
              </button>
            </div>

            <div className="flex items-center justify-between gap-4">
              <span className="text-slate-200 font-semibold">{tr(lang, 'sfxEnabled')}</span>
              <button
                type="button"
                onClick={() => {
                  const next = !s.sfxEnabled;
                  onUpdateSettings({ sfxEnabled: next });
                  if (next) audioManager.playClick();
                }}
                className={`px-4 py-1.5 rounded-lg font-semibold transition ${
                  s.sfxEnabled ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                }`}
              >
                {s.sfxEnabled ? tr(lang, 'on') : tr(lang, 'off')}
              </button>
            </div>

            <label className="block space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-200 font-semibold">{tr(lang, 'sfxVol')}</span>
                <span className="font-mono-num text-cyan-300">{Math.round(s.sfxVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={s.sfxVolume}
                disabled={!s.sfxEnabled}
                onChange={(e) => onUpdateSettings({ sfxVolume: parseFloat(e.target.value) })}
                className="w-full accent-cyan-400 disabled:opacity-40"
              />
            </label>
          </section>

          {/* Language, Graphics & Controls */}
          <section className="bg-[#091229] border border-slate-800 rounded-2xl p-5 space-y-4 text-xs">
            {/* 50-Language Picker */}
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-slate-200 font-semibold">{tr(lang, 'langLabel')}</div>
                <div className="text-cyan-300 font-medium mt-0.5">
                  {currentLangInfo ? `${currentLangInfo.nativeName} (${currentLangInfo.englishName})` : lang}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  audioManager.playClick();
                  onOpenLanguagePicker();
                }}
                className="px-3.5 py-2 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-200 font-semibold inline-flex items-center gap-1.5 transition shrink-0"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>{tr(lang, 'changeLanguage')}</span>
              </button>
            </div>

            {/* Graphics Quality (High / Medium / Low) */}
            <div className="flex items-center justify-between gap-4">
              <span className="text-slate-200 font-semibold">{tr(lang, 'graphicsQuality')}</span>
              <div className="flex gap-1 bg-slate-900 p-1 rounded-lg">
                {(
                  [
                    ['high', tr(lang, 'qualityHigh')],
                    ['medium', tr(lang, 'qualityMedium')],
                    ['low', tr(lang, 'qualityLow')],
                  ] as const
                ).map(([q, label]) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => {
                      audioManager.playClick();
                      onUpdateSettings({ graphicsQuality: q });
                    }}
                    className={`px-2.5 py-1.5 rounded-md font-semibold transition ${
                      s.graphicsQuality === q ? 'bg-cyan-500 text-slate-950' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Sensitivity */}
            <div className="flex items-center justify-between gap-4">
              <span className="text-slate-200 font-semibold">{tr(lang, 'sensitivity')}</span>
              <div className="flex gap-1.5 bg-slate-900 p-1 rounded-lg">
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ controlSensitivity: 'normal' })}
                  className={`px-3 py-1.5 rounded-md font-semibold ${
                    s.controlSensitivity === 'normal' ? 'bg-cyan-500 text-slate-950' : 'text-slate-300'
                  }`}
                >
                  {tr(lang, 'sensNormal')}
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ controlSensitivity: 'high' })}
                  className={`px-3 py-1.5 rounded-md font-semibold ${
                    s.controlSensitivity === 'high' ? 'bg-cyan-500 text-slate-950' : 'text-slate-300'
                  }`}
                >
                  {tr(lang, 'sensHigh')}
                </button>
              </div>
            </div>

            {/* Toggles */}
            {(
              [
                ['performanceMode', tr(lang, 'perfMode')],
                ['vibration', tr(lang, 'vibration')],
                ['leftHanded', tr(lang, 'leftHanded')],
              ] as const
            ).map(([key, label]) => (
              <div key={key} className="flex items-center justify-between gap-4 pt-1">
                <span className="text-slate-200 font-semibold">{label}</span>
                <button
                  type="button"
                  onClick={() => {
                    audioManager.playClick();
                    onUpdateSettings({ [key]: !s[key] });
                  }}
                  className={`px-4 py-1.5 rounded-lg font-semibold transition ${
                    s[key] ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {s[key] ? tr(lang, 'on') : tr(lang, 'off')}
                </button>
              </div>
            ))}
          </section>

          {/* Privacy, About & Reset */}
          <section className="bg-[#091229] border border-slate-800 rounded-2xl p-5 space-y-3 text-xs">
            <h3 className="font-display font-bold text-sm text-white">{tr(lang, 'privacyTitle')}</h3>
            <p className="text-slate-400 leading-relaxed">{tr(lang, 'privacyBody')}</p>

            <h3 className="font-display font-bold text-sm text-white pt-2">{tr(lang, 'aboutTitle')}</h3>
            <p className="text-slate-400 leading-relaxed">{tr(lang, 'aboutBody')}</p>

            <div className="pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="w-full py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-300 font-semibold transition"
              >
                {tr(lang, 'resetData')}
              </button>
            </div>
          </section>
        </div>
      </div>

      {confirmReset && (
        <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-sm z-40 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[#0b132b] border border-rose-500/40 rounded-2xl p-6 space-y-4 text-center">
            <h3 className="font-display text-lg font-bold text-white">{tr(lang, 'resetConfirmTitle')}</h3>
            <p className="text-xs text-slate-300 leading-relaxed">{tr(lang, 'resetConfirmBody')}</p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs"
              >
                {tr(lang, 'cancel')}
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetSave();
                  setConfirmReset(false);
                }}
                className="flex-1 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-bold text-xs"
              >
                {tr(lang, 'confirmReset')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface GameOverScreenProps {
  save: PlayerSaveData;
  summary: RunSummary;
  onRetry: () => void;
  onMainMenu: () => void;
  onRewards: () => void;
}

export const GameOverScreen: React.FC<GameOverScreenProps> = ({
  save,
  summary,
  onRetry,
  onMainMenu,
  onRewards,
}) => {
  const lang = save.settings.language;
  const rtl = isRtl(lang);

  return (
    <div
      dir={rtl ? 'rtl' : 'ltr'}
      className="w-full h-full flex items-center justify-center bg-[#040814] p-4 overflow-y-auto"
    >
      <div className="w-full max-w-md bg-[#091229] border border-cyan-500/35 rounded-2xl p-6 space-y-5 shadow-[0_0_50px_rgba(6,182,212,0.2)]">
        <div className="text-center space-y-1.5">
          {summary.isNewBest && (
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300">
              <Trophy className="w-4 h-4" />
              <span>{tr(lang, 'newRecord')}</span>
            </div>
          )}
          <h1 className="font-display text-3xl font-extrabold text-white">{tr(lang, 'gameOverTitle')}</h1>
          <div className="font-mono-num text-4xl font-extrabold text-cyan-300">
            {summary.score.toLocaleString()}
          </div>
          <div className="text-xs text-slate-400 font-mono-num">
            {tr(lang, 'highScore')}: {save.stats.highScore.toLocaleString()}
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-[#050b1c] border border-slate-800">
            <div className="text-slate-400">{tr(lang, 'distance')}</div>
            <div className="font-mono-num text-base font-bold text-white">{summary.distance.toLocaleString()}m</div>
          </div>
          <div className="p-3 rounded-xl bg-[#050b1c] border border-slate-800">
            <div className="text-slate-400">{tr(lang, 'coinsEarned')}</div>
            <div className="font-mono-num text-base font-bold text-amber-300">+{summary.coinsCollected.toLocaleString()}</div>
          </div>
          <div className="p-3 rounded-xl bg-[#050b1c] border border-slate-800">
            <div className="text-slate-400">{tr(lang, 'keysCollected')}</div>
            <div className="font-mono-num text-base font-bold text-cyan-300">+{summary.keysCollected}</div>
          </div>
          <div className="p-3 rounded-xl bg-[#050b1c] border border-slate-800">
            <div className="text-slate-400">{tr(lang, 'wordsCompleted')}</div>
            <div className="font-mono-num text-base font-bold text-fuchsia-300">{summary.wordsCompleted.length}</div>
          </div>
          <div className="p-3 rounded-xl bg-[#050b1c] border border-slate-800">
            <div className="text-slate-400">{tr(lang, 'obstaclesAvoided')}</div>
            <div className="font-mono-num text-base font-bold text-emerald-300">{summary.obstaclesAvoided}</div>
          </div>
          <div className="p-3 rounded-xl bg-[#050b1c] border border-slate-800">
            <div className="text-slate-400">{tr(lang, 'xpEarned')}</div>
            <div className="font-mono-num text-base font-bold text-sky-300">+{summary.xpEarned}</div>
          </div>
        </div>

        {summary.newlyCompletedMissions.length > 0 && (
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-400/40 text-xs space-y-1">
            <div className="font-bold text-amber-300 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" />
              <span>{tr(lang, 'missionsCompleted')}</span>
            </div>
            {summary.newlyCompletedMissions.map((id) => {
              const m = MISSIONS.find((x) => x.id === id);
              return m ? (
                <div key={id} className="text-slate-200">
                  ✓ {getMissionTitle(lang, m)}
                </div>
              ) : null;
            })}
          </div>
        )}

        {/* Action Buttons */}
        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            onClick={() => {
              audioManager.playClick();
              onRetry();
            }}
            className="w-full py-3.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-display font-bold text-base flex items-center justify-center gap-2 transition"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{tr(lang, 'retry')}</span>
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                audioManager.playClick();
                onRewards();
              }}
              className="py-3 rounded-xl bg-fuchsia-500/20 hover:bg-fuchsia-500/30 border border-fuchsia-400/40 text-fuchsia-200 font-semibold text-xs flex items-center justify-center gap-1.5 transition"
            >
              <Package className="w-4 h-4" />
              <span>{tr(lang, 'rewards')}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                audioManager.playClick();
                onMainMenu();
              }}
              className="py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs flex items-center justify-center gap-1.5 transition"
            >
              <Home className="w-4 h-4" />
              <span>{tr(lang, 'mainMenu')}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
