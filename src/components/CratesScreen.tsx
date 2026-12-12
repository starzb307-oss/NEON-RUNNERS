import React, { useState } from 'react';
import { Coins, KeyRound, PackageOpen, Sparkles } from 'lucide-react';
import { CRATES, CRATE_MAP } from '../data/economy';
import {
  getCrateDesc,
  getCrateName,
  getCrateOddsLabel,
  getCrateRecordSummary,
  isRtl,
  tr,
} from '../i18n/translations';
import { audioManager } from '../services/audioManager';
import { canAfford } from '../services/saveManager';
import { CrateDef, CrateId, CrateOpenResult, PlayerSaveData } from '../types/game';
import { CrateOpening3D } from './CrateOpening3D';
import { CurrencyHeader } from './CurrencyHeader';
import { CrateThumbnail3D } from './PreviewCanvases';

interface CratesScreenProps {
  save: PlayerSaveData;
  onOpenCrate: (crateId: CrateId, useInventory: boolean) => CrateOpenResult | null;
  onBack: () => void;
}

export const CratesScreen: React.FC<CratesScreenProps> = ({ save, onOpenCrate, onBack }) => {
  const lang = save.settings.language;
  const rtl = isRtl(lang);

  const [selectedId, setSelectedId] = useState<CrateId>('standard_tech');
  const [openingResult, setOpeningResult] = useState<CrateOpenResult | null>(null);

  const selectedCrate: CrateDef = CRATE_MAP[selectedId];
  const invCount = save.crateInventory[selectedId] || 0;
  const affordable = canAfford(save, selectedCrate.currency, selectedCrate.price);

  const handleOpen = (useInv: boolean) => {
    if (openingResult) return;
    const res = onOpenCrate(selectedId, useInv);
    if (res) {
      audioManager.playCrateOpen();
      setOpeningResult(res);
    } else {
      audioManager.playClick();
    }
  };

  const renderCurrencyIcon = (c: CrateDef['currency']) => {
    if (c === 'coins') return <Coins className="w-4 h-4 text-amber-400" />;
    if (c === 'keys') return <KeyRound className="w-4 h-4 text-cyan-400" />;
    return <Sparkles className="w-4 h-4 text-fuchsia-400" />;
  };

  return (
    <div dir={rtl ? 'rtl' : 'ltr'} className="w-full h-full flex flex-col bg-[#040814] text-slate-100">
      <CurrencyHeader save={save} title={tr(lang, 'crates')} onBack={onBack} />

      <div className="flex-1 overflow-y-auto px-4 py-4">
        <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Crate Selector List (3D Rendered Crate Thumbnails) */}
          <section className="lg:col-span-5 space-y-3">
            {CRATES.map((crate) => {
              const count = save.crateInventory[crate.id] || 0;
              const active = crate.id === selectedId;
              return (
                <button
                  key={crate.id}
                  type="button"
                  onClick={() => {
                    audioManager.playClick();
                    setSelectedId(crate.id);
                  }}
                  className={`w-full p-3.5 rounded-xl border text-start flex items-center gap-3.5 transition ${
                    active
                      ? 'bg-[#0d193a] border-cyan-400 shadow-[0_0_20px_rgba(34,211,238,0.18)]'
                      : 'bg-[#091229]/90 border-slate-800 hover:border-slate-600'
                  }`}
                >
                  <div className="w-16 h-14 flex items-center justify-center shrink-0">
                    <CrateThumbnail3D crate={crate} width={64} height={56} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] text-slate-400">
                      {tr(lang, crate.rarity)}
                      {count > 0 && (
                        <span className="text-emerald-300 font-semibold ms-2">
                          · {count} {tr(lang, 'inInventory')}
                        </span>
                      )}
                    </div>
                    <div className="font-display font-bold text-base text-white truncate">
                      {getCrateName(lang, crate)}
                    </div>
                    <div className="inline-flex items-center gap-1.5 text-xs font-mono-num text-slate-300 mt-0.5">
                      {renderCurrencyIcon(crate.currency)}
                      <span>{crate.price.toLocaleString()}</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </section>

          {/* Selected Crate Inspection, Odds & History */}
          <section className="lg:col-span-7 space-y-4">
            <div className="bg-[#091229] border border-cyan-500/25 rounded-2xl p-6 space-y-5">
              <div className="flex flex-col sm:flex-row items-center gap-5">
                <div className="w-36 h-32 rounded-xl bg-[#050b1c] border border-slate-800 flex items-center justify-center shrink-0">
                  <CrateThumbnail3D crate={selectedCrate} width={128} height={114} />
                </div>
                <div className="space-y-2 text-center sm:text-start">
                  <div className="text-xs font-semibold uppercase tracking-wide text-cyan-300">
                    {tr(lang, selectedCrate.rarity)}
                  </div>
                  <h2 className="font-display text-2xl font-bold text-white">
                    {getCrateName(lang, selectedCrate)}
                  </h2>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {getCrateDesc(lang, selectedCrate)}
                  </p>
                </div>
              </div>

              {/* Exact Disclosed Probabilities */}
              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-slate-300">{tr(lang, 'crateOddsTitle')}</h3>
                <div className="divide-y divide-slate-800/80 bg-[#050b1c] border border-slate-800 rounded-xl">
                  {selectedCrate.odds.map((row, idx) => (
                    <div key={idx} className="px-3.5 py-2.5 flex items-center justify-between text-xs">
                      <span className="text-slate-200">{getCrateOddsLabel(lang, row)}</span>
                      <span className="font-mono-num font-bold text-cyan-300">{row.chancePercent}%</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Open Buttons */}
              <div className="flex flex-col sm:flex-row gap-3">
                {invCount > 0 && (
                  <button
                    type="button"
                    onClick={() => handleOpen(true)}
                    disabled={!!openingResult}
                    className="flex-1 py-3.5 px-4 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition"
                  >
                    <PackageOpen className="w-4 h-4" />
                    <span>
                      {tr(lang, 'openCrate')} ({invCount})
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleOpen(false)}
                  disabled={!affordable || !!openingResult}
                  className={`flex-1 py-3.5 px-4 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition ${
                    affordable
                      ? 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
                      : 'bg-slate-800 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <span>{tr(lang, 'buyCrate')}</span>
                  <span>·</span>
                  {renderCurrencyIcon(selectedCrate.currency)}
                  <span className="font-mono-num">{selectedCrate.price.toLocaleString()}</span>
                </button>
              </div>
            </div>

            {/* Reward History */}
            <div className="bg-[#091229] border border-slate-800 rounded-2xl p-5 space-y-3">
              <h3 className="font-display font-bold text-sm text-white">{tr(lang, 'crateHistoryTitle')}</h3>
              {save.crateHistory.length === 0 ? (
                <p className="text-xs text-slate-400">{tr(lang, 'noCrateHistory')}</p>
              ) : (
                <div className="space-y-2 max-h-44 overflow-y-auto">
                  {save.crateHistory.map((item) => {
                    const cDef = CRATE_MAP[item.crateId];
                    return (
                      <div
                        key={item.id}
                        className="text-xs flex items-center justify-between gap-2 py-1.5 border-b border-slate-800/70 last:border-0"
                      >
                        <span className="text-slate-300 font-medium truncate">
                          {getCrateName(lang, cDef)}
                        </span>
                        <span className="font-mono-num text-cyan-300 truncate">
                          {getCrateRecordSummary(lang, item)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        </div>
      </div>

      {/* Real-Time 3D Crate Opening Cinema */}
      {openingResult && (
        <CrateOpening3D
          crate={CRATE_MAP[openingResult.crateId]}
          result={openingResult}
          lang={lang}
          onCollect={() => setOpeningResult(null)}
        />
      )}
    </div>
  );
};
