import React from 'react';
import { ArrowLeft, ArrowRight, Coins, KeyRound, Sparkles } from 'lucide-react';
import { isRtl, tr } from '../i18n/translations';
import { audioManager } from '../services/audioManager';
import { PlayerSaveData } from '../types/game';

interface CurrencyHeaderProps {
  save: PlayerSaveData;
  title?: string;
  onBack?: () => void;
}

export const CurrencyHeader: React.FC<CurrencyHeaderProps> = ({ save, title, onBack }) => {
  const lang = save.settings.language;
  const rtl = isRtl(lang);

  return (
    <header className="w-full px-4 py-3 bg-[#070d1f]/90 border-b border-cyan-500/20 backdrop-blur-md flex items-center justify-between gap-4 shrink-0">
      <div className="flex items-center gap-3 min-w-0">
        {onBack && (
          <button
            type="button"
            onClick={() => {
              audioManager.playClick();
              onBack();
            }}
            aria-label={tr(lang, 'back')}
            className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-700 hover:border-cyan-400/60 text-slate-200 flex items-center justify-center transition shrink-0"
          >
            {rtl ? <ArrowRight className="w-5 h-5" /> : <ArrowLeft className="w-5 h-5" />}
          </button>
        )}
        {title && (
          <h1 className="font-display text-lg md:text-xl font-bold text-white truncate">
            {title}
          </h1>
        )}
      </div>

      {/* Clean currency readout */}
      <div className="flex items-center gap-3 md:gap-5 font-mono-num text-xs md:text-sm shrink-0">
        <div className="flex items-center gap-1.5 text-amber-300 font-semibold" title={tr(lang, 'coins')}>
          <Coins className="w-4 h-4 text-amber-400 shrink-0" />
          <span>{save.coins.toLocaleString()}</span>
        </div>
        <div className="flex items-center gap-1.5 text-cyan-300 font-semibold" title={tr(lang, 'keys')}>
          <KeyRound className="w-4 h-4 text-cyan-400 shrink-0" />
          <span>{save.keys.toLocaleString()}</span>
        </div>
        <div className="flex items-center gap-1.5 text-fuchsia-300 font-semibold" title={tr(lang, 'tokens')}>
          <Sparkles className="w-4 h-4 text-fuchsia-400 shrink-0" />
          <span>{save.tokens.toLocaleString()}</span>
        </div>
      </div>
    </header>
  );
};
