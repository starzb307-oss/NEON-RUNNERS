import React, { useMemo, useState } from 'react';
import { Check, Coins, KeyRound, Lock, Sparkles } from 'lucide-react';
import { CHARACTERS, CHARACTER_MAP } from '../data/characters';
import { RunnerAnimState } from '../engine/characterRenderer';
import { getCharacterDesc, getCharacterName, isRtl, tr } from '../i18n/translations';
import { audioManager } from '../services/audioManager';
import { canAfford } from '../services/saveManager';
import { CharacterDef, CharacterGroup, PlayerSaveData, Rarity } from '../types/game';
import { CurrencyHeader } from './CurrencyHeader';
import { CharacterPreviewCanvas } from './PreviewCanvases';

interface CharacterStoreProps {
  save: PlayerSaveData;
  onBuyCharacter: (id: string) => boolean;
  onEquipCharacter: (id: string) => void;
  onBack: () => void;
}

type FilterTab = 'all' | 'featured' | Rarity | 'owned';

const FEATURED_IDS = new Set([
  'nova',
  'cyber_x',
  'neon_ghost',
  'star_captain',
  'axiom',
  'singularity',
  'cosmic_emperor',
  'universal_one',
]);

export const CharacterStore: React.FC<CharacterStoreProps> = ({
  save,
  onBuyCharacter,
  onEquipCharacter,
  onBack,
}) => {
  const lang = save.settings.language;
  const rtl = isRtl(lang);

  const [tab, setTab] = useState<FilterTab>('all');
  const [groupFilter, setGroupFilter] = useState<CharacterGroup | 'all'>('all');
  const [previewId, setPreviewId] = useState<string>(save.selectedCharacterId);
  const [animState, setAnimState] = useState<RunnerAnimState>('run');
  const [feedback, setFeedback] = useState<string | null>(null);

  const previewChar: CharacterDef = CHARACTER_MAP[previewId] || CHARACTERS[0];
  const isOwned = save.ownedCharacters.includes(previewChar.id);
  const isEquipped = save.selectedCharacterId === previewChar.id;
  const affordable = canAfford(save, previewChar.currency, previewChar.price);

  const filtered = useMemo(() => {
    return CHARACTERS.filter((c) => {
      if (groupFilter !== 'all' && c.group !== groupFilter) return false;
      if (tab === 'featured') return FEATURED_IDS.has(c.id);
      if (tab === 'owned') return save.ownedCharacters.includes(c.id);
      if (tab === 'common' || tab === 'rare' || tab === 'epic' || tab === 'legendary') {
        return c.rarity === tab;
      }
      return true;
    });
  }, [groupFilter, save.ownedCharacters, tab]);

  const handlePurchase = (char: CharacterDef) => {
    const ok = onBuyCharacter(char.id);
    if (ok) {
      audioManager.playPurchase();
      setFeedback(`${getCharacterName(lang, char)} — ${tr(lang, 'equipped')}`);
    } else {
      audioManager.playClick();
      setFeedback(tr(lang, 'insufficientFunds'));
    }
    setTimeout(() => setFeedback(null), 2400);
  };

  const animLabel = (st: RunnerAnimState) => {
    if (st === 'idle') return tr(lang, 'animIdle');
    if (st === 'run') return tr(lang, 'animRun');
    if (st === 'jump') return tr(lang, 'animJump');
    if (st === 'slide') return tr(lang, 'animSlide');
    return tr(lang, 'boardLabel');
  };

  const rarityColor = (r: Rarity) => {
    if (r === 'legendary') return 'text-amber-300';
    if (r === 'epic') return 'text-fuchsia-300';
    if (r === 'rare') return 'text-cyan-300';
    return 'text-slate-300';
  };

  const renderPrice = (char: CharacterDef) => {
    if (char.currency === 'free' || char.price === 0) return tr(lang, 'free');
    const icon =
      char.currency === 'coins' ? (
        <Coins className="w-3.5 h-3.5 text-amber-400" />
      ) : char.currency === 'keys' ? (
        <KeyRound className="w-3.5 h-3.5 text-cyan-400" />
      ) : (
        <Sparkles className="w-3.5 h-3.5 text-fuchsia-400" />
      );
    return (
      <span className="inline-flex items-center gap-1 font-mono-num">
        {icon}
        <span>{char.price.toLocaleString()}</span>
      </span>
    );
  };

  return (
    <div dir={rtl ? 'rtl' : 'ltr'} className="w-full h-full flex flex-col bg-[#040814] text-slate-100">
      <CurrencyHeader
        save={save}
        title={`${tr(lang, 'store')} (${save.ownedCharacters.length}/50)`}
        onBack={onBack}
      />

      <div className="flex-1 overflow-y-auto px-4 py-4">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Large Animated Character Preview Panel */}
          <aside className="lg:col-span-4 lg:sticky lg:top-4 self-start bg-[#091229] border border-cyan-500/25 rounded-2xl p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-xs text-slate-400">
                  #{String(previewChar.index).padStart(2, '0')} ·{' '}
                  <span className={rarityColor(previewChar.rarity)}>{tr(lang, previewChar.rarity)}</span>
                </div>
                <h2 className="font-display text-2xl font-bold text-white mt-0.5">
                  {getCharacterName(lang, previewChar)}
                </h2>
              </div>
              {isEquipped && (
                <span className="text-xs font-semibold text-emerald-300 flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" />
                  {tr(lang, 'equipped')}
                </span>
              )}
            </div>

            <div className="flex flex-col items-center justify-center bg-[#050b1c] border border-slate-800 rounded-xl py-3 gap-1.5">
              <CharacterPreviewCanvas
                character={previewChar}
                anim={animState}
                size={182}
                scale={1.12}
                interactive
              />
              <span className="text-[11px] text-slate-400">{tr(lang, 'dragToRotate')}</span>
            </div>

            {/* Animation State Controls */}
            <div className="grid grid-cols-5 gap-1 bg-slate-900/90 p-1 rounded-lg">
              {(['idle', 'run', 'jump', 'slide', 'hoverboard'] as RunnerAnimState[]).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    audioManager.playClick();
                    setAnimState(st);
                  }}
                  className={`py-1.5 text-[11px] font-medium rounded-md transition whitespace-nowrap truncate px-1 ${
                    animState === st ? 'bg-cyan-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {animLabel(st)}
                </button>
              ))}
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              {getCharacterDesc(lang, previewChar)}
            </p>

            {previewChar.unlockHint && (
              <p className="text-xs text-amber-300/90">
                {lang === 'ar' ? previewChar.unlockHintAr : previewChar.unlockHint}
              </p>
            )}

            {feedback && (
              <div className="text-xs text-center py-2 px-3 rounded-lg bg-cyan-950/70 border border-cyan-500/40 text-cyan-200">
                {feedback}
              </div>
            )}

            {/* Action Button */}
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
                  onEquipCharacter(previewChar.id);
                }}
                className="w-full py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm transition"
              >
                {tr(lang, 'equip')}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handlePurchase(previewChar)}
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
                {renderPrice(previewChar)}
              </button>
            )}
          </aside>

          {/* Right Catalog: Filters + 50 Character Grid */}
          <section className="lg:col-span-8 space-y-4">
            {/* Rarity / Ownership Tabs */}
            <div className="flex flex-wrap gap-1.5 bg-[#091229] p-1.5 rounded-xl border border-slate-800">
              {(
                [
                  ['all', tr(lang, 'allCharacters')],
                  ['featured', tr(lang, 'featured')],
                  ['common', tr(lang, 'common')],
                  ['rare', tr(lang, 'rare')],
                  ['epic', tr(lang, 'epic')],
                  ['legendary', tr(lang, 'legendary')],
                  ['owned', tr(lang, 'ownedOnly')],
                ] as [FilterTab, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    audioManager.playClick();
                    setTab(id);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
                    tab === id
                      ? 'bg-cyan-500 text-slate-950'
                      : 'text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Group Filter Row */}
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['all', tr(lang, 'allCharacters')],
                  ['explorers', tr(lang, 'groupExplorers')],
                  ['cyber_runners', tr(lang, 'groupCyber')],
                  ['space_specialists', tr(lang, 'groupSpace')],
                  ['advanced_ai', tr(lang, 'groupAI')],
                  ['legendary', tr(lang, 'groupLegendary')],
                ] as [CharacterGroup | 'all', string][]
              ).map(([gid, label]) => (
                <button
                  key={gid}
                  type="button"
                  onClick={() => {
                    audioManager.playClick();
                    setGroupFilter(gid);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-xs border transition whitespace-nowrap ${
                    groupFilter === gid
                      ? 'border-fuchsia-400 bg-fuchsia-500/20 text-fuchsia-200'
                      : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Character Cards Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {filtered.map((char) => {
                const owned = save.ownedCharacters.includes(char.id);
                const equipped = save.selectedCharacterId === char.id;
                const selected = previewId === char.id;

                return (
                  <div
                    key={char.id}
                    onClick={() => {
                      audioManager.playClick();
                      setPreviewId(char.id);
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setPreviewId(char.id);
                      }
                    }}
                    className={`cursor-pointer rounded-xl p-3 border transition flex flex-col items-center text-center gap-2 ${
                      selected
                        ? 'bg-[#0e1b3d] border-cyan-400 shadow-[0_0_18px_rgba(34,211,238,0.2)]'
                        : 'bg-[#091229]/90 border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <CharacterPreviewCanvas character={char} anim="idle" size={84} scale={0.95} />
                    <div className="w-full min-w-0">
                      <div className="text-[11px] text-slate-400">
                        #{char.index} · <span className={rarityColor(char.rarity)}>{tr(lang, char.rarity)}</span>
                      </div>
                      <div className="font-display font-bold text-sm text-white truncate">
                        {lang === 'ar' ? char.nameAr : char.name}
                      </div>
                    </div>

                    <div className="w-full pt-1">
                      {equipped ? (
                        <div className="text-xs font-bold text-emerald-300 py-1.5">{tr(lang, 'equipped')}</div>
                      ) : owned ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            audioManager.playClick();
                            setPreviewId(char.id);
                            onEquipCharacter(char.id);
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
                            setPreviewId(char.id);
                            handlePurchase(char);
                          }}
                          className="w-full py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-semibold transition"
                        >
                          {renderPrice(char)}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
