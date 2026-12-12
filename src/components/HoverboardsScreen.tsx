import React, { useState } from 'react';
import { Check, Coins, KeyRound, Lock, Sparkles } from 'lucide-react';
import { HOVERBOARDS, HOVERBOARD_MAP } from '../data/hoverboards';
import { getHoverboardDesc, getHoverboardName, isRtl, tr } from '../i18n/translations';
import { audioManager } from '../services/audioManager';
import { canAfford } from '../services/saveManager';
import { HoverboardDef, PlayerSaveData, Rarity } from '../types/game';
import { CurrencyHeader } from './CurrencyHeader';
import { HoverboardPreviewCanvas } from './PreviewCanvases';

interface HoverboardsScreenProps {
  save: PlayerSaveData;
  onBuyHoverboard: (id: string) => boolean;
  onEquipHoverboard: (id: string) => void;
  onBack: () => void;
}

export const HoverboardsScreen: React.FC<HoverboardsScreenProps> = ({
  save,
  onBuyHoverboard,
  onEquipHoverboard,
  onBack,
}) => {
  const lang = save.settings.language;
  const rtl = isRtl(lang);
  const [selectedId, setSelectedId] = useState(save.selectedHoverboardId);
  const [feedback, setFeedback] = useState<string | null>(null);

  const selectedBoard = HOVERBOARD_MAP[selectedId] || HOVERBOARDS[0];
  const isOwned = save.ownedHoverboards.includes(selectedBoard.id);
  const isEquipped = save.selectedHoverboardId === selectedBoard.id;
  const affordable = canAfford(save, selectedBoard.currency, selectedBoard.price);

  const rarityColor = (r: Rarity) => {
    if (r === 'legendary') return 'text-amber-300';
    if (r === 'epic') return 'text-fuchsia-300';
    if (r === 'rare') return 'text-cyan-300';
    return 'text-slate-300';
  };

  const renderPrice = (board: HoverboardDef) => {
    if (board.currency === 'free' || board.price === 0) return tr(lang, 'free');
    const icon =
      board.currency === 'coins' ? (
        <Coins className="w-3.5 h-3.5 text-amber-400" />
      ) : board.currency === 'keys' ? (
        <KeyRound className="w-3.5 h-3.5 text-cyan-400" />
      ) : (
        <Sparkles className="w-3.5 h-3.5 text-fuchsia-400" />
      );
    return (
      <span className="inline-flex items-center gap-1 font-mono-num">
        {icon}
        <span>{board.price.toLocaleString()}</span>
      </span>
    );
  };

  const handleBuy = (board: HoverboardDef) => {
    const ok = onBuyHoverboard(board.id);
    if (ok) {
      audioManager.playPurchase();
      setFeedback(`${getHoverboardName(lang, board)} — ${tr(lang, 'equipped')}`);
    } else {
      audioManager.playClick();
      setFeedback(tr(lang, 'insufficientFunds'));
    }
    setTimeout(() => setFeedback(null), 2400);
  };

  return (
    <div dir={rtl ? 'rtl' : 'ltr'} className="w-full h-full flex flex-col bg-[#040814] text-slate-100">
      <CurrencyHeader
        save={save}
        title={`${tr(lang, 'hoverboards')} (${save.ownedHoverboards.length}/20)`}
        onBack={onBack}
      />

      <div className="flex-1 overflow-y-auto px-4 py-4">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Selected Hoverboard Detail */}
          <aside className="lg:col-span-4 lg:sticky lg:top-4 self-start bg-[#091229] border border-cyan-500/25 rounded-2xl p-5 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <div className="text-xs text-slate-400">
                  #{String(selectedBoard.index).padStart(2, '0')} ·{' '}
                  <span className={rarityColor(selectedBoard.rarity)}>{tr(lang, selectedBoard.rarity)}</span>
                </div>
                <h2 className="font-display text-2xl font-bold text-white">
                  {getHoverboardName(lang, selectedBoard)}
                </h2>
              </div>
              {isEquipped && (
                <span className="text-xs font-semibold text-emerald-300 flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" />
                  {tr(lang, 'equipped')}
                </span>
              )}
            </div>

            <div className="flex flex-col items-center justify-center bg-[#050b1c] border border-slate-800 rounded-xl py-4 gap-1.5">
              <HoverboardPreviewCanvas hoverboard={selectedBoard} width={220} height={110} interactive />
              <span className="text-[11px] text-slate-400">{tr(lang, 'dragToRotate')}</span>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              {getHoverboardDesc(lang, selectedBoard)}
            </p>

            <div className="grid grid-cols-2 gap-3 text-xs bg-slate-900/80 border border-slate-800 rounded-xl p-3">
              <div>
                <div className="text-slate-400">{tr(lang, 'duration')}</div>
                <div className="font-mono-num text-cyan-300 font-bold text-sm">{selectedBoard.durationSec}s</div>
              </div>
              <div>
                <div className="text-slate-400">{tr(lang, 'cooldown')}</div>
                <div className="font-mono-num text-amber-300 font-bold text-sm">{selectedBoard.cooldownSec}s</div>
              </div>
            </div>

            {feedback && (
              <div className="text-xs text-center py-2 px-3 rounded-lg bg-cyan-950/70 border border-cyan-500/40 text-cyan-200">
                {feedback}
              </div>
            )}

            {isEquipped ? (
              <button
                type="button"
                disabled
                className="w-full py-3 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-bold text-sm"
              >
                {tr(lang, 'equipped')}
              </button>
            ) : isOwned ? (
              <button
                type="button"
                onClick={() => {
                  audioManager.playClick();
                  onEquipHoverboard(selectedBoard.id);
                }}
                className="w-full py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm transition"
              >
                {tr(lang, 'equip')}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleBuy(selectedBoard)}
                disabled={!affordable}
                className={`w-full py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition ${
                  affordable
                    ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                    : 'bg-slate-800 text-slate-400 cursor-not-allowed'
                }`}
              >
                {!affordable && <Lock className="w-4 h-4" />}
                <span>{tr(lang, 'unlock')}</span>
                <span>·</span>
                {renderPrice(selectedBoard)}
              </button>
            )}
          </aside>

          {/* 20 Hoverboards Grid */}
          <section className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {HOVERBOARDS.map((board) => {
              const owned = save.ownedHoverboards.includes(board.id);
              const equipped = save.selectedHoverboardId === board.id;
              const selected = selectedId === board.id;

              return (
                <div
                  key={board.id}
                  onClick={() => {
                    audioManager.playClick();
                    setSelectedId(board.id);
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedId(board.id);
                    }
                  }}
                  className={`cursor-pointer rounded-xl p-3 border transition flex flex-col items-center text-center gap-2 ${
                    selected
                      ? 'bg-[#0e1b3d] border-cyan-400 shadow-[0_0_18px_rgba(34,211,238,0.2)]'
                      : 'bg-[#091229]/90 border-slate-800 hover:border-slate-600'
                  }`}
                >
                  <HoverboardPreviewCanvas hoverboard={board} width={112} height={54} />
                  <div className="w-full min-w-0">
                    <div className="text-[11px] text-slate-400">
                      #{board.index} · <span className={rarityColor(board.rarity)}>{tr(lang, board.rarity)}</span>
                    </div>
                    <div className="font-display font-bold text-sm text-white truncate">
                      {getHoverboardName(lang, board)}
                    </div>
                  </div>
                  <div className="w-full pt-1">
                    {equipped ? (
                      <div className="text-xs font-bold text-emerald-300 py-1">{tr(lang, 'equipped')}</div>
                    ) : owned ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          audioManager.playClick();
                          setSelectedId(board.id);
                          onEquipHoverboard(board.id);
                        }}
                        className="w-full py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-200 text-xs font-semibold transition"
                      >
                        {tr(lang, 'equip')}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedId(board.id);
                          handleBuy(board);
                        }}
                        className="w-full py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-semibold transition"
                      >
                        {renderPrice(board)}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </section>
        </div>
      </div>
    </div>
  );
};
