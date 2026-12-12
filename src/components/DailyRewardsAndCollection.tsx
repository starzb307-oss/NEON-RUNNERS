import React, { useState } from 'react';
import { Check, Gift } from 'lucide-react';
import { COLLECTIBLE_WORDS, CRATE_MAP, DAILY_REWARDS, LEVEL_REWARDS, POWER_UPS } from '../data/economy';
import { ENVIRONMENTS, OBSTACLES } from '../data/worlds';
import {
  getCrateName,
  getObstacleActionLabel,
  getObstacleCategoryLabel,
  getObstacleName,
  getPowerUpDesc,
  getPowerUpName,
  getWorldName,
  isRtl,
  tr,
} from '../i18n/translations';
import { audioManager } from '../services/audioManager';
import { canClaimDailyReward, getNextDailyRewardIndex } from '../services/saveManager';
import { PlayerSaveData } from '../types/game';
import { CurrencyHeader } from './CurrencyHeader';

interface DailyRewardsScreenProps {
  save: PlayerSaveData;
  onClaimDaily: () => void;
  onBack: () => void;
}

export const DailyRewardsScreen: React.FC<DailyRewardsScreenProps> = ({
  save,
  onClaimDaily,
  onBack,
}) => {
  const lang = save.settings.language;
  const rtl = isRtl(lang);
  const canClaim = canClaimDailyReward(save);
  const nextIdx = getNextDailyRewardIndex(save);

  return (
    <div dir={rtl ? 'rtl' : 'ltr'} className="w-full h-full flex flex-col bg-[#040814] text-slate-100">
      <CurrencyHeader save={save} title={tr(lang, 'dailyRewards')} onBack={onBack} />

      <div className="flex-1 overflow-y-auto px-4 py-6">
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="text-center space-y-1">
            <h2 className="font-display text-2xl font-bold text-white">{tr(lang, 'dailyCycleTitle')}</h2>
            <p className="text-xs text-slate-400">
              {canClaim ? tr(lang, 'claimTodayReward') : tr(lang, 'alreadyClaimedToday')}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-3">
            {DAILY_REWARDS.map((day, idx) => {
              const isPast = idx < save.dailyStreakDay && (canClaim || idx < save.dailyStreakDay);
              const isToday = canClaim && idx === nextIdx;
              const isClaimedToday = !canClaim && idx === (save.dailyStreakDay - 1 + 7) % 7 && save.dailyStreakDay > 0;

              return (
                <div
                  key={day.day}
                  className={`rounded-xl p-4 border flex flex-col items-center text-center justify-between gap-3 ${
                    isToday
                      ? 'bg-[#0e1e45] border-amber-400 shadow-[0_0_24px_rgba(251,191,36,0.25)]'
                      : isPast || isClaimedToday
                        ? 'bg-[#091229]/60 border-emerald-500/40'
                        : 'bg-[#091229] border-slate-800'
                  }`}
                >
                  <div className="text-xs font-bold text-cyan-300">
                    {tr(lang, 'dayLabel')} {day.day}
                  </div>
                  <Gift className={`w-7 h-7 ${isToday ? 'text-amber-300' : 'text-slate-400'}`} />
                  <div className="space-y-1 text-xs font-mono-num">
                    <div className="text-amber-300 font-bold">+{day.coins} C</div>
                    <div className="text-cyan-300">+{day.keys} K</div>
                    <div className="text-fuchsia-300">+{day.tokens} E</div>
                    {day.crateId && (
                      <div className="text-[11px] text-emerald-300 font-sans pt-0.5">
                        +1 {getCrateName(lang, CRATE_MAP[day.crateId])}
                      </div>
                    )}
                  </div>
                  {isPast || isClaimedToday ? (
                    <span className="inline-flex items-center gap-1 text-[11px] text-emerald-300 font-semibold">
                      <Check className="w-3.5 h-3.5" />
                      {tr(lang, 'claimed')}
                    </span>
                  ) : isToday ? (
                    <button
                      type="button"
                      onClick={() => {
                        audioManager.playLevelUp();
                        onClaimDaily();
                      }}
                      className="w-full py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs transition"
                    >
                      {tr(lang, 'claim')}
                    </button>
                  ) : (
                    <span className="text-[11px] text-slate-500">—</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

interface CollectionScreenProps {
  save: PlayerSaveData;
  onBack: () => void;
}

type CollectionTab = 'worlds' | 'obstacles' | 'powerups' | 'words' | 'levels';

export const CollectionScreen: React.FC<CollectionScreenProps> = ({ save, onBack }) => {
  const lang = save.settings.language;
  const rtl = isRtl(lang);
  const [tab, setTab] = useState<CollectionTab>('worlds');

  return (
    <div dir={rtl ? 'rtl' : 'ltr'} className="w-full h-full flex flex-col bg-[#040814] text-slate-100">
      <CurrencyHeader save={save} title={tr(lang, 'collection')} onBack={onBack} />

      <div className="flex-1 overflow-y-auto px-4 py-4">
        <div className="max-w-5xl mx-auto space-y-4">
          <div className="flex flex-wrap gap-1.5 bg-[#091229] p-1.5 rounded-xl border border-slate-800">
            {(
              [
                ['worlds', tr(lang, 'worldsTab')],
                ['obstacles', tr(lang, 'obstaclesTab')],
                ['powerups', tr(lang, 'powerupsTab')],
                ['words', tr(lang, 'wordsTab')],
                ['levels', tr(lang, 'levelsTab')],
              ] as [CollectionTab, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  audioManager.playClick();
                  setTab(id);
                }}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
                  tab === id ? 'bg-cyan-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {tab === 'worlds' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {ENVIRONMENTS.map((env) => {
                const visited = save.stats.environmentsVisited.includes(env.id);
                return (
                  <div
                    key={env.id}
                    className="rounded-xl overflow-hidden border border-slate-800 bg-[#091229]"
                  >
                    <div
                      className="h-24 p-3 flex items-end justify-between"
                      style={{
                        background: `linear-gradient(160deg, ${env.skyTop}, ${env.skyMid}, ${env.skyBottom})`,
                      }}
                    >
                      <span
                        className="w-8 h-8 rounded-full border border-white/25"
                        style={{ backgroundColor: env.planetColor }}
                      />
                      <span className="font-mono-num text-xs text-cyan-200">{env.unlockDistanceM}m+</span>
                    </div>
                    <div className="p-3.5 space-y-1">
                      <div className="font-display font-bold text-sm text-white">
                        {env.index}. {getWorldName(lang, env)}
                      </div>
                      <div className="text-xs text-slate-400">
                        {visited ? `✓ ${tr(lang, 'discovered')}` : tr(lang, 'reachMeters', { n: env.unlockDistanceM })}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'obstacles' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {OBSTACLES.map((obs, idx) => (
                <div key={obs.id} className="p-4 rounded-xl bg-[#091229] border border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-cyan-300 font-semibold">
                      {getObstacleCategoryLabel(lang, obs.category)}
                    </span>
                    <span className="font-mono-num text-slate-400">
                      #{idx + 1} · {getObstacleActionLabel(lang, obs.requiredAction)}
                    </span>
                  </div>
                  <div className="font-display font-bold text-sm text-white">
                    {getObstacleName(lang, obs)}
                  </div>
                  <p className="text-xs text-slate-400">{obs.description}</p>
                </div>
              ))}
            </div>
          )}

          {tab === 'powerups' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {POWER_UPS.map((pu) => (
                <div key={pu.id} className="p-4 rounded-xl bg-[#091229] border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-num text-xs font-bold" style={{ color: pu.accentColor }}>
                      {pu.shortLabel}
                    </span>
                    <span className="font-mono-num text-xs text-slate-400">{pu.durationSec}s</span>
                  </div>
                  <div className="font-display font-bold text-sm text-white">
                    {getPowerUpName(lang, pu)}
                  </div>
                  <p className="text-xs text-slate-400">{getPowerUpDesc(lang, pu)}</p>
                </div>
              ))}
            </div>
          )}

          {tab === 'words' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {COLLECTIBLE_WORDS.map((w) => {
                const done = save.stats.completedWordIds.includes(w.id);
                return (
                  <div key={w.id} className="p-4 rounded-xl bg-[#091229] border border-slate-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-display text-lg font-extrabold text-fuchsia-300 tracking-widest">
                        {w.word}
                      </span>
                      {done && <Check className="w-4 h-4 text-emerald-400" />}
                    </div>
                    <div className="font-mono-num text-xs text-slate-300">
                      +{w.rewardCoins} C · +{w.rewardKeys} K · +{w.rewardTokens} E
                    </div>
                    {w.rewardCrateId && (
                      <div className="text-xs text-cyan-300">
                        + {getCrateName(lang, CRATE_MAP[w.rewardCrateId])}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'levels' && (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {LEVEL_REWARDS.map((lvl) => {
                const reached = save.level >= lvl.level;
                return (
                  <div
                    key={lvl.level}
                    className={`p-3 rounded-xl border text-xs space-y-1 ${
                      reached ? 'bg-[#0e1b3d] border-cyan-500/40' : 'bg-[#091229] border-slate-800 opacity-75'
                    }`}
                  >
                    <div className="font-display font-bold text-white flex items-center justify-between">
                      <span>{tr(lang, 'lvPrefix')} {lvl.level}</span>
                      {reached && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                    </div>
                    <div className="font-mono-num text-amber-300">+{lvl.coins} C</div>
                    <div className="font-mono-num text-cyan-300">
                      {lvl.keys > 0 ? `+${lvl.keys} K · ` : ''}+{lvl.tokens} E
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
