import React, { useState } from 'react';
import { Award, CheckCircle2, Target } from 'lucide-react';
import { ACHIEVEMENTS, MISSIONS } from '../data/economy';
import {
  getAchievementDesc,
  getAchievementTitle,
  getMissionTitle,
  isRtl,
  tr,
} from '../i18n/translations';
import { audioManager } from '../services/audioManager';
import { getAchievementValue, getMissionValue } from '../services/saveManager';
import { MissionPeriod, PlayerSaveData } from '../types/game';
import { CurrencyHeader } from './CurrencyHeader';

interface MissionsScreenProps {
  save: PlayerSaveData;
  onClaimMission: (missionId: string) => void;
  onBack: () => void;
}

export const MissionsScreen: React.FC<MissionsScreenProps> = ({ save, onClaimMission, onBack }) => {
  const lang = save.settings.language;
  const rtl = isRtl(lang);
  const [period, setPeriod] = useState<MissionPeriod>('daily');

  const list = MISSIONS.filter((m) => m.period === period);

  return (
    <div dir={rtl ? 'rtl' : 'ltr'} className="w-full h-full flex flex-col bg-[#040814] text-slate-100">
      <CurrencyHeader save={save} title={tr(lang, 'missions')} onBack={onBack} />

      <div className="flex-1 overflow-y-auto px-4 py-4">
        <div className="max-w-3xl mx-auto space-y-4">
          <div className="flex gap-1.5 bg-[#091229] p-1.5 rounded-xl border border-slate-800">
            {(
              [
                ['daily', tr(lang, 'dailyMissions')],
                ['weekly', tr(lang, 'weeklyMissions')],
                ['event', tr(lang, 'eventMissions')],
              ] as [MissionPeriod, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  audioManager.playClick();
                  setPeriod(id);
                }}
                className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
                  period === id ? 'bg-cyan-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {list.map((m) => {
              const progress = Math.min(m.target, getMissionValue(save, m));
              const pct = Math.round((progress / m.target) * 100);
              const claimed = save.claimedMissions.includes(m.id);
              const ready = progress >= m.target && !claimed;

              return (
                <div
                  key={m.id}
                  className="bg-[#091229] border border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2">
                      <Target className="w-4 h-4 text-amber-400 shrink-0" />
                      <h3 className="font-display font-bold text-base text-white">
                        {getMissionTitle(lang, m)}
                      </h3>
                    </div>

                    <div className="flex items-center gap-3 text-xs">
                      <div className="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-cyan-400 to-amber-400 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="font-mono-num text-slate-300 shrink-0">
                        {progress.toLocaleString()} / {m.target.toLocaleString()}
                      </span>
                    </div>

                    <div className="text-xs font-mono-num text-slate-400">
                      +{m.rewardCoins} C · +{m.rewardKeys} K · +{m.rewardTokens} E · +{m.rewardXp} XP
                    </div>
                  </div>

                  <div className="shrink-0">
                    {claimed ? (
                      <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300 px-3 py-2">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{tr(lang, 'claimed')}</span>
                      </div>
                    ) : ready ? (
                      <button
                        type="button"
                        onClick={() => {
                          audioManager.playPurchase();
                          onClaimMission(m.id);
                        }}
                        className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs transition"
                      >
                        {tr(lang, 'claim')}
                      </button>
                    ) : (
                      <span className="font-mono-num text-xs text-slate-500 px-3 py-2">{pct}%</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

interface AchievementsScreenProps {
  save: PlayerSaveData;
  onClaimAchievement: (achievementId: string) => void;
  onBack: () => void;
}

export const AchievementsScreen: React.FC<AchievementsScreenProps> = ({
  save,
  onClaimAchievement,
  onBack,
}) => {
  const lang = save.settings.language;
  const rtl = isRtl(lang);

  return (
    <div dir={rtl ? 'rtl' : 'ltr'} className="w-full h-full flex flex-col bg-[#040814] text-slate-100">
      <CurrencyHeader
        save={save}
        title={`${tr(lang, 'achievements')} (${save.claimedAchievements.length}/${ACHIEVEMENTS.length})`}
        onBack={onBack}
      />

      <div className="flex-1 overflow-y-auto px-4 py-4">
        <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-3">
          {ACHIEVEMENTS.map((ach) => {
            const val = Math.min(ach.target, getAchievementValue(save, ach.metric));
            const pct = Math.round((val / ach.target) * 100);
            const claimed = save.claimedAchievements.includes(ach.id);
            const ready = val >= ach.target && !claimed;

            return (
              <div
                key={ach.id}
                className={`p-4 rounded-xl border space-y-2.5 ${
                  ready
                    ? 'bg-[#0e1b3d] border-amber-400/60'
                    : claimed
                      ? 'bg-[#091229]/60 border-emerald-500/30'
                      : 'bg-[#091229] border-slate-800'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Award className={`w-4 h-4 shrink-0 ${claimed || ready ? 'text-amber-300' : 'text-slate-500'}`} />
                    <h3 className="font-display font-bold text-sm text-white">
                      {getAchievementTitle(lang, ach)}
                    </h3>
                  </div>
                  {claimed ? (
                    <span className="text-xs text-emerald-300 font-semibold">{tr(lang, 'claimed')}</span>
                  ) : ready ? (
                    <button
                      type="button"
                      onClick={() => {
                        audioManager.playLevelUp();
                        onClaimAchievement(ach.id);
                      }}
                      className="px-3 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs transition"
                    >
                      {tr(lang, 'claim')}
                    </button>
                  ) : (
                    <span className="font-mono-num text-xs text-slate-400">{pct}%</span>
                  )}
                </div>

                <p className="text-xs text-slate-400">
                  {getAchievementDesc(lang, ach)}
                </p>

                <div className="flex items-center gap-2 text-xs">
                  <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full bg-cyan-400" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="font-mono-num text-slate-300">
                    {val.toLocaleString()} / {ach.target.toLocaleString()}
                  </span>
                </div>

                <div className="text-[11px] font-mono-num text-slate-400">
                  +{ach.rewardCoins} C · +{ach.rewardKeys} K · +{ach.rewardTokens} E · +{ach.rewardXp} XP
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
