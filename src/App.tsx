import { useCallback, useEffect, useState } from 'react';
import { CharacterStore } from './components/CharacterStore';
import { CratesScreen } from './components/CratesScreen';
import { CollectionScreen, DailyRewardsScreen } from './components/DailyRewardsAndCollection';
import { GameCanvas } from './components/GameCanvas';
import { HoverboardsScreen } from './components/HoverboardsScreen';
import { LanguageSelectionScreen } from './components/LanguageSelectionScreen';
import { MainMenu } from './components/MainMenu';
import { AchievementsScreen, MissionsScreen } from './components/MissionsAndAchievements';
import { GameOverScreen, SettingsScreen } from './components/SettingsAndGameOver';
import { isRtl } from './i18n/translations';
import { audioManager } from './services/audioManager';
import {
  claimAchievement,
  claimDailyReward,
  claimMission,
  equipCharacter,
  equipHoverboard,
  loadSaveData,
  loadSaveDataSync,
  openCrate,
  persistSaveData,
  purchaseCharacter,
  purchaseHoverboard,
  recordCompletedRun,
  resetAllSaveData,
  updateSettings,
} from './services/saveManager';
import {
  CrateId,
  CrateOpenResult,
  GameSettings,
  Language,
  PlayerSaveData,
  RunSummary,
  ScreenId,
} from './types/game';

export default function App() {
  const [save, setSave] = useState<PlayerSaveData>(() => loadSaveDataSync());
  const [screen, setScreen] = useState<ScreenId>(() => {
    const initial = loadSaveDataSync();
    return initial.settings.hasSelectedLanguage ? 'menu' : 'language_select';
  });
  const [languageReturnScreen, setLanguageReturnScreen] = useState<'menu' | 'settings'>('menu');
  const [runKey, setRunKey] = useState(1);
  const [lastRunSummary, setLastRunSummary] = useState<RunSummary | null>(null);

  // Hydrate from IndexedDB on mount
  useEffect(() => {
    let mounted = true;
    loadSaveData().then((loaded) => {
      if (!mounted) return;
      setSave(loaded);
      setScreen((prev) => {
        if (prev === 'language_select' && loaded.settings.hasSelectedLanguage) return 'menu';
        if (prev === 'menu' && !loaded.settings.hasSelectedLanguage) return 'language_select';
        return prev;
      });
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Sync audio (SFX only) and HTML lang/dir attributes across all 50 languages
  useEffect(() => {
    audioManager.applySettings(save.settings);
    document.documentElement.lang = save.settings.language;
    document.documentElement.dir = isRtl(save.settings.language) ? 'rtl' : 'ltr';
  }, [save.settings]);

  const commitSave = useCallback((next: PlayerSaveData) => {
    setSave(next);
    persistSaveData(next);
  }, []);

  const handleConfirmLanguage = useCallback(
    (language: Language) => {
      const wasFirstLaunch = !save.settings.hasSelectedLanguage;
      const next = updateSettings(save, { language, hasSelectedLanguage: true });
      commitSave(next);
      setScreen(wasFirstLaunch ? 'menu' : languageReturnScreen);
    },
    [commitSave, languageReturnScreen, save]
  );

  const handleOpenLanguagePicker = useCallback(() => {
    setLanguageReturnScreen('settings');
    setScreen('language_select');
  }, []);

  const handleStartRun = useCallback(() => {
    setRunKey((k) => k + 1);
    setScreen('playing');
  }, []);

  const handleRunComplete = useCallback(
    (run: Omit<RunSummary, 'isNewBest' | 'xpEarned' | 'newlyCompletedMissions' | 'newlyUnlockedAchievements'>) => {
      setSave((prev) => {
        const { next, summary } = recordCompletedRun(prev, run);
        persistSaveData(next);
        setLastRunSummary(summary);
        setScreen('gameover');
        return next;
      });
    },
    []
  );

  const handleBuyCharacter = useCallback(
    (id: string): boolean => {
      const next = purchaseCharacter(save, id);
      if (!next) return false;
      commitSave(next);
      return true;
    },
    [commitSave, save]
  );

  const handleEquipCharacter = useCallback(
    (id: string) => {
      commitSave(equipCharacter(save, id));
    },
    [commitSave, save]
  );

  const handleBuyHoverboard = useCallback(
    (id: string): boolean => {
      const next = purchaseHoverboard(save, id);
      if (!next) return false;
      commitSave(next);
      return true;
    },
    [commitSave, save]
  );

  const handleEquipHoverboard = useCallback(
    (id: string) => {
      commitSave(equipHoverboard(save, id));
    },
    [commitSave, save]
  );

  const handleOpenCrate = useCallback(
    (crateId: CrateId, useInventory: boolean): CrateOpenResult | null => {
      const res = openCrate(save, crateId, useInventory);
      if (!res) return null;
      commitSave(res.next);
      return res.result;
    },
    [commitSave, save]
  );

  const handleClaimMission = useCallback(
    (missionId: string) => {
      const next = claimMission(save, missionId);
      if (next) commitSave(next);
    },
    [commitSave, save]
  );

  const handleClaimAchievement = useCallback(
    (achievementId: string) => {
      const next = claimAchievement(save, achievementId);
      if (next) commitSave(next);
    },
    [commitSave, save]
  );

  const handleClaimDaily = useCallback(() => {
    const res = claimDailyReward(save);
    if (res) commitSave(res.next);
  }, [commitSave, save]);

  const handleUpdateSettings = useCallback(
    (patch: Partial<GameSettings>) => {
      commitSave(updateSettings(save, patch));
    },
    [commitSave, save]
  );

  const handleResetSave = useCallback(async () => {
    const fresh = await resetAllSaveData();
    setSave(fresh);
    setLanguageReturnScreen('menu');
    setScreen('language_select');
  }, []);

  return (
    <div className="w-screen h-screen overflow-hidden bg-[#040814]">
      {screen === 'language_select' && (
        <LanguageSelectionScreen
          currentLanguage={save.settings.language}
          isFirstLaunch={!save.settings.hasSelectedLanguage}
          onConfirmLanguage={handleConfirmLanguage}
          onCancel={
            save.settings.hasSelectedLanguage ? () => setScreen(languageReturnScreen) : undefined
          }
        />
      )}

      {screen === 'menu' && (
        <MainMenu save={save} onStartPlay={handleStartRun} onNavigate={setScreen} />
      )}

      {screen === 'playing' && (
        <GameCanvas
          key={runKey}
          save={save}
          onRunComplete={handleRunComplete}
          onQuitToMenu={() => setScreen('menu')}
          onToggleMute={() => handleUpdateSettings({ sfxEnabled: !save.settings.sfxEnabled })}
        />
      )}

      {screen === 'gameover' && lastRunSummary && (
        <GameOverScreen
          save={save}
          summary={lastRunSummary}
          onRetry={handleStartRun}
          onMainMenu={() => setScreen('menu')}
          onRewards={() => setScreen('missions')}
        />
      )}

      {screen === 'store' && (
        <CharacterStore
          save={save}
          onBuyCharacter={handleBuyCharacter}
          onEquipCharacter={handleEquipCharacter}
          onBack={() => setScreen('menu')}
        />
      )}

      {screen === 'hoverboards' && (
        <HoverboardsScreen
          save={save}
          onBuyHoverboard={handleBuyHoverboard}
          onEquipHoverboard={handleEquipHoverboard}
          onBack={() => setScreen('menu')}
        />
      )}

      {screen === 'crates' && (
        <CratesScreen save={save} onOpenCrate={handleOpenCrate} onBack={() => setScreen('menu')} />
      )}

      {screen === 'missions' && (
        <MissionsScreen
          save={save}
          onClaimMission={handleClaimMission}
          onBack={() => setScreen('menu')}
        />
      )}

      {screen === 'daily' && (
        <DailyRewardsScreen
          save={save}
          onClaimDaily={handleClaimDaily}
          onBack={() => setScreen('menu')}
        />
      )}

      {screen === 'collection' && (
        <CollectionScreen save={save} onBack={() => setScreen('menu')} />
      )}

      {screen === 'achievements' && (
        <AchievementsScreen
          save={save}
          onClaimAchievement={handleClaimAchievement}
          onBack={() => setScreen('menu')}
        />
      )}

      {screen === 'settings' && (
        <SettingsScreen
          save={save}
          onUpdateSettings={handleUpdateSettings}
          onOpenLanguagePicker={handleOpenLanguagePicker}
          onResetSave={handleResetSave}
          onBack={() => setScreen('menu')}
        />
      )}
    </div>
  );
}
