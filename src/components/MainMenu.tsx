import React from 'react';
import {
  Award,
  BookOpen,
  Calendar,
  Package,
  Play,
  Settings,
  ShoppingBag,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';
import { CHARACTER_MAP } from '../data/characters';
import { LEVEL_REWARDS } from '../data/economy';
import { HOVERBOARD_MAP } from '../data/hoverboards';
import { getCharacterName, getHoverboardName, isRtl, tr } from '../i18n/translations';
import { audioManager } from '../services/audioManager';
import { canClaimDailyReward } from '../services/saveManager';
import { PlayerSaveData, ScreenId } from '../types/game';
import { CurrencyHeader } from './CurrencyHeader';
import { CharacterPreviewCanvas } from './PreviewCanvases';

interface MainMenuProps {
  save: PlayerSaveData;
  onStartPlay: () => void;
  onNavigate: (screen: ScreenId) => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({ save, onStartPlay, onNavigate }) => {
  const lang = save.settings.language;
  const rtl = isRtl(lang);
  const selectedChar = CHARACTER_MAP[save.selectedCharacterId] || CHARACTER_MAP.nova;
  const selectedBoard = HOVERBOARD_MAP[save.selectedHoverboardId] || HOVERBOARD_MAP.neon_rider;

  const levelInfo = LEVEL_REWARDS[Math.min(49, save.level - 1)];
  const nextReward = LEVEL_REWARDS[Math.min(49, save.level)];
  const xpPercent = save.level >= 50 ? 100 : Math.min(100, Math.round((save.xp / levelInfo.xpRequired) * 100));

  const totalCrates = Object.values(save.crateInventory).reduce((acc, n) => acc + n, 0);
  const dailyAvailable = canClaimDailyReward(save);

  const navItems: { id: ScreenId; label: string; icon: React.ReactNode; badge?: string }[] = [
    { id: 'store', label: tr(lang, 'store'), icon: <ShoppingBag className="w-5 h-5 text-cyan-300" /> },
    { id: 'hoverboards', label: tr(lang, 'hoverboards'), icon: <Zap className="w-5 h-5 text-sky-300" /> },
    { id: 'missions', label: tr(lang, 'missions'), icon: <Target className="w-5 h-5 text-amber-300" /> },
    {
      id: 'crates',
      label: tr(lang, 'crates'),
      icon: <Package className="w-5 h-5 text-fuchsia-300" />,
      badge: totalCrates > 0 ? String(totalCrates) : undefined,
    },
    {
      id: 'daily',
      label: tr(lang, 'dailyRewards'),
      icon: <Calendar className="w-5 h-5 text-emerald-300" />,
      badge: dailyAvailable ? '!' : undefined,
    },
    { id: 'collection', label: tr(lang, 'collection'), icon: <BookOpen className="w-5 h-5 text-indigo-300" /> },
    { id: 'achievements', label: tr(lang, 'achievements'), icon: <Award className="w-5 h-5 text-yellow-300" /> },
    { id: 'settings', label: tr(lang, 'settings'), icon: <Settings className="w-5 h-5 text-slate-300" /> },
  ];

  return (
    <div
      dir={rtl ? 'rtl' : 'ltr'}
      className="relative w-full h-full flex flex-col bg-[#040814] text-slate-100 overflow-hidden"
    >
      {/* Animated cosmic backdrop */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute inset-0 opacity-60"
          style={{
            background:
              'radial-gradient(circle at 50% 20%, rgba(14, 165, 233, 0.22), transparent 55%), radial-gradient(circle at 80% 75%, rgba(168, 85, 247, 0.18), transparent 50%)',
          }}
        />
        <div
          className="absolute inset-x-0 bottom-0 h-56 opacity-25"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(34,211,238,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(34,211,238,0.22) 1px, transparent 1px)',
            backgroundSize: '42px 42px',
            transform: 'perspective(360px) rotateX(62deg)',
            transformOrigin: 'bottom center',
          }}
        />
      </div>

      <CurrencyHeader save={save} title={tr(lang, 'gameTitle')} />

      <main className="relative z-10 flex-1 overflow-y-auto px-4 py-5 md:py-8">
        <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          {/* Left / Top Hero: Logo, Character Showcase & PLAY CTA */}
          <section className="md:col-span-6 flex flex-col items-center text-center space-y-4 bg-[#091229]/85 border border-cyan-500/25 rounded-2xl p-6 shadow-xl">
            <div className="space-y-1">
              <div className="font-display text-3xl md:text-4xl font-extrabold tracking-tight text-white">
                <span className="text-cyan-300">NEON</span>{' '}
                <span className="text-fuchsia-400">RUNNERS</span>
              </div>
              <p className="text-xs text-slate-400">
                {tr(lang, 'gameSubtitle')}
              </p>
            </div>

            {/* Animated Character Showcase */}
            <div className="relative flex flex-col items-center justify-center py-2">
              <CharacterPreviewCanvas
                character={selectedChar}
                hoverboard={selectedBoard}
                anim="run"
                size={156}
                scale={1.1}
                className="animate-float-slow"
              />
              <div className="text-sm font-semibold text-white mt-1">
                {getCharacterName(lang, selectedChar)}
                <span className="text-slate-500 mx-1.5">·</span>
                <span className="text-cyan-300">{getHoverboardName(lang, selectedBoard)}</span>
              </div>
            </div>

            {/* Primary Play Action */}
            <button
              type="button"
              onClick={() => {
                audioManager.playClick();
                onStartPlay();
              }}
              className="w-full py-4 rounded-xl bg-gradient-to-r from-cyan-500 to-sky-500 hover:from-cyan-400 hover:to-sky-400 text-slate-950 font-display font-extrabold text-lg tracking-wide shadow-[0_0_28px_rgba(6,182,212,0.4)] active:scale-[0.98] transition flex items-center justify-center gap-2.5 whitespace-nowrap"
            >
              <Play className="w-5 h-5 fill-slate-950" />
              <span>{tr(lang, 'play')}</span>
            </button>

            {/* Level, XP Progress & Best Score */}
            <div className="w-full pt-2 border-t border-slate-800/80 space-y-2 text-xs">
              <div className="flex items-center justify-between text-slate-300">
                <span className="font-semibold">
                  {tr(lang, 'level')} <span className="font-mono-num text-cyan-300">{save.level}</span>
                </span>
                <span className="font-mono-num text-slate-400">
                  {save.xp.toLocaleString()} / {levelInfo.xpRequired.toLocaleString()} {tr(lang, 'xp')}
                </span>
              </div>
              <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-cyan-400 to-fuchsia-400 transition-all duration-300"
                  style={{ width: `${xpPercent}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-slate-400 pt-1">
                <span className="flex items-center gap-1.5">
                  <Trophy className="w-3.5 h-3.5 text-amber-400" />
                  <span>{tr(lang, 'highScore')}:</span>
                  <span className="font-mono-num text-amber-300 font-bold">
                    {save.stats.highScore.toLocaleString()}
                  </span>
                </span>
                {save.level < 50 && (
                  <span className="font-mono-num truncate">
                    {tr(lang, 'nextReward')}: +{nextReward.coins}C
                  </span>
                )}
              </div>
            </div>
          </section>

          {/* Right / Bottom Navigation Grid */}
          <section className="md:col-span-6 grid grid-cols-2 gap-3">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  audioManager.playClick();
                  onNavigate(item.id);
                }}
                className="relative flex items-center gap-3 p-4 rounded-xl bg-[#091229]/85 border border-slate-800 hover:border-cyan-400/50 hover:bg-[#0e1a38] text-start transition active:scale-[0.98] min-h-[64px]"
              >
                <div className="w-10 h-10 rounded-lg bg-slate-900/90 border border-slate-700/60 flex items-center justify-center shrink-0">
                  {item.icon}
                </div>
                <span className="font-display font-semibold text-sm text-slate-100 truncate">
                  {item.label}
                </span>
                {item.badge && (
                  <span className="ms-auto font-mono-num text-xs font-bold text-cyan-300">
                    {item.badge}
                  </span>
                )}
              </button>
            ))}
          </section>
        </div>
      </main>
    </div>
  );
};
