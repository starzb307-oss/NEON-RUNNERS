import { CHARACTERS, CHARACTER_MAP } from '../data/characters';
import {
  ACHIEVEMENTS,
  CRATE_MAP,
  DAILY_REWARDS,
  LEVEL_REWARDS,
  MISSIONS,
} from '../data/economy';
import { HOVERBOARDS, HOVERBOARD_MAP } from '../data/hoverboards';
import {
  CrateId,
  CrateOpenResult,
  GameSettings,
  MissionDef,
  PlayerSaveData,
  Rarity,
  RunSummary,
} from '../types/game';

const STORAGE_KEY = 'neon_runners_save_v1';
const IDB_NAME = 'NeonRunnersDB';
const IDB_STORE = 'saves';
const IDB_KEY = 'primary_save';

function getTodayDateString(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export function createDefaultSave(): PlayerSaveData {
  return {
    version: 1,
    coins: 500,
    keys: 3,
    tokens: 5,
    level: 1,
    xp: 0,
    ownedCharacters: ['nova'],
    selectedCharacterId: 'nova',
    ownedHoverboards: ['neon_rider'],
    selectedHoverboardId: 'neon_rider',
    crateInventory: {
      standard_tech: 1,
      rare_cosmic: 0,
      epic_quantum: 0,
      legendary_galaxy: 0,
      special_event: 0,
    },
    crateHistory: [],
    missionProgress: {},
    claimedMissions: [],
    missionResetDate: getTodayDateString(),
    claimedAchievements: [],
    dailyStreakDay: 0,
    lastDailyClaimDate: null,
    stats: {
      totalRuns: 0,
      totalDistance: 0,
      bestDistance: 0,
      highScore: 0,
      totalCoins: 0,
      totalKeys: 0,
      totalTokens: 0,
      totalWordsCompleted: 0,
      completedWordIds: [],
      totalObstaclesAvoided: 0,
      totalPowerUpsActivated: 0,
      totalHoverboardsUsed: 0,
      totalCratesOpened: 0,
      environmentsVisited: ['neon_megacity'],
    },
    settings: {
      language: 'en',
      hasSelectedLanguage: false,
      sfxEnabled: true,
      sfxVolume: 0.8,
      graphicsQuality: 'high',
      performanceMode: false,
      controlSensitivity: 'normal',
      vibration: true,
      leftHanded: false,
    },
  };
}

function sanitizeSave(raw: unknown): PlayerSaveData {
  const def = createDefaultSave();
  if (!raw || typeof raw !== 'object') return def;
  const r = raw as Partial<PlayerSaveData>;

  const ownedChars = Array.isArray(r.ownedCharacters)
    ? Array.from(new Set(r.ownedCharacters.filter((id) => typeof id === 'string' && CHARACTER_MAP[id])))
    : def.ownedCharacters;
  if (!ownedChars.includes('nova')) ownedChars.unshift('nova');

  const selectedChar =
    typeof r.selectedCharacterId === 'string' && ownedChars.includes(r.selectedCharacterId)
      ? r.selectedCharacterId
      : 'nova';

  const ownedBoards = Array.isArray(r.ownedHoverboards)
    ? Array.from(new Set(r.ownedHoverboards.filter((id) => typeof id === 'string' && HOVERBOARD_MAP[id])))
    : def.ownedHoverboards;
  if (!ownedBoards.includes('neon_rider')) ownedBoards.unshift('neon_rider');

  const selectedBoard =
    typeof r.selectedHoverboardId === 'string' && ownedBoards.includes(r.selectedHoverboardId)
      ? r.selectedHoverboardId
      : 'neon_rider';

  const stats = { ...def.stats, ...(r.stats || {}) };
  if (!Array.isArray(stats.completedWordIds)) stats.completedWordIds = [];
  if (!Array.isArray(stats.environmentsVisited) || stats.environmentsVisited.length === 0) {
    stats.environmentsVisited = ['neon_megacity'];
  }

  const crateInventory = { ...def.crateInventory, ...(r.crateInventory || {}) };
  (Object.keys(crateInventory) as CrateId[]).forEach((k) => {
    crateInventory[k] = Math.max(0, Math.floor(Number(crateInventory[k]) || 0));
  });

  const merged: PlayerSaveData = {
    version: 1,
    coins: Math.max(0, Math.floor(Number(r.coins) || 0)),
    keys: Math.max(0, Math.floor(Number(r.keys) || 0)),
    tokens: Math.max(0, Math.floor(Number(r.tokens) || 0)),
    level: Math.max(1, Math.min(50, Math.floor(Number(r.level) || 1))),
    xp: Math.max(0, Math.floor(Number(r.xp) || 0)),
    ownedCharacters: ownedChars,
    selectedCharacterId: selectedChar,
    ownedHoverboards: ownedBoards,
    selectedHoverboardId: selectedBoard,
    crateInventory,
    crateHistory: Array.isArray(r.crateHistory) ? r.crateHistory.slice(0, 30) : [],
    missionProgress: r.missionProgress && typeof r.missionProgress === 'object' ? { ...r.missionProgress } : {},
    claimedMissions: Array.isArray(r.claimedMissions) ? r.claimedMissions : [],
    missionResetDate: typeof r.missionResetDate === 'string' ? r.missionResetDate : getTodayDateString(),
    claimedAchievements: Array.isArray(r.claimedAchievements) ? r.claimedAchievements : [],
    dailyStreakDay: Math.max(0, Math.min(7, Math.floor(Number(r.dailyStreakDay) || 0))),
    lastDailyClaimDate: typeof r.lastDailyClaimDate === 'string' ? r.lastDailyClaimDate : null,
    stats,
    settings: {
      ...def.settings,
      ...(r.settings || {}),
      graphicsQuality:
        (r.settings?.graphicsQuality as string) === 'balanced'
          ? 'medium'
          : r.settings?.graphicsQuality === 'low' || r.settings?.graphicsQuality === 'medium'
            ? r.settings.graphicsQuality
            : 'high',
      hasSelectedLanguage: Boolean(r.settings?.hasSelectedLanguage),
      sfxEnabled: r.settings?.sfxEnabled !== undefined ? Boolean(r.settings.sfxEnabled) : true,
      sfxVolume: Math.max(0, Math.min(1, Number(r.settings?.sfxVolume ?? def.settings.sfxVolume))),
    },
  };

  // Daily mission rotation reset if a new day has started
  const today = getTodayDateString();
  if (merged.missionResetDate !== today) {
    MISSIONS.filter((m) => m.period === 'daily').forEach((m) => {
      delete merged.missionProgress[m.id];
      merged.claimedMissions = merged.claimedMissions.filter((id) => id !== m.id);
    });
    merged.missionResetDate = today;
  }

  return merged;
}

function openIdb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      resolve(null);
      return;
    }
    try {
      const req = window.indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function loadSaveData(): Promise<PlayerSaveData> {
  // Try IndexedDB first, fallback to localStorage
  try {
    const db = await openIdb();
    if (db) {
      const idbVal = await new Promise<unknown>((resolve) => {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const store = tx.objectStore(IDB_STORE);
        const getReq = store.get(IDB_KEY);
        getReq.onsuccess = () => resolve(getReq.result);
        getReq.onerror = () => resolve(null);
      });
      if (idbVal) {
        return sanitizeSave(idbVal);
      }
    }
  } catch {
    // ignore IDB read failure and fallback
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return sanitizeSave(JSON.parse(raw));
    }
  } catch {
    // corrupted JSON safely falls back to default
  }
  return createDefaultSave();
}

export function loadSaveDataSync(): PlayerSaveData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return sanitizeSave(JSON.parse(raw));
  } catch {
    // ignore
  }
  return createDefaultSave();
}

export async function persistSaveData(data: PlayerSaveData): Promise<void> {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // storage quota guard
  }
  try {
    const db = await openIdb();
    if (db) {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(data, IDB_KEY);
    }
  } catch {
    // ignore IDB write error
  }
}

export async function resetAllSaveData(): Promise<PlayerSaveData> {
  const fresh = createDefaultSave();
  await persistSaveData(fresh);
  return fresh;
}

export function applyXpAndLevel(save: PlayerSaveData, gainedXp: number): { next: PlayerSaveData; levelsGained: number } {
  let next = { ...save, crateInventory: { ...save.crateInventory } };
  next.xp += Math.max(0, Math.floor(gainedXp));
  let levelsGained = 0;

  while (next.level < 50) {
    const levelInfo = LEVEL_REWARDS[next.level - 1];
    if (!levelInfo || next.xp < levelInfo.xpRequired) break;
    next.xp -= levelInfo.xpRequired;
    next.level += 1;
    levelsGained += 1;
    const reward = LEVEL_REWARDS[next.level - 1];
    if (reward) {
      next.coins += reward.coins;
      next.keys += reward.keys;
      next.tokens += reward.tokens;
      if (reward.crateId) {
        next.crateInventory[reward.crateId] = (next.crateInventory[reward.crateId] || 0) + 1;
      }
    }
    // Check automatic character level unlocks (e.g. Universal One at level 25)
    CHARACTERS.forEach((c) => {
      if (c.requiredLevel && next.level >= c.requiredLevel && !next.ownedCharacters.includes(c.id)) {
        next.ownedCharacters = [...next.ownedCharacters, c.id];
      }
    });
  }
  return { next, levelsGained };
}

export function canAfford(
  save: PlayerSaveData,
  currency: 'coins' | 'keys' | 'tokens' | 'free',
  price: number
): boolean {
  if (currency === 'free' || price <= 0) return true;
  return save[currency] >= price;
}

export function spendCurrency(
  save: PlayerSaveData,
  currency: 'coins' | 'keys' | 'tokens' | 'free',
  price: number
): PlayerSaveData | null {
  if (price < 0) return null;
  if (currency === 'free' || price === 0) return save;
  if (save[currency] < price) return null;
  return {
    ...save,
    [currency]: Math.max(0, save[currency] - price),
  };
}

export function purchaseCharacter(save: PlayerSaveData, characterId: string): PlayerSaveData | null {
  const char = CHARACTER_MAP[characterId];
  if (!char) return null;
  if (save.ownedCharacters.includes(characterId)) return null; // prevent duplicate
  const deducted = spendCurrency(save, char.currency, char.price);
  if (!deducted) return null;
  const next: PlayerSaveData = {
    ...deducted,
    ownedCharacters: [...deducted.ownedCharacters, characterId],
    selectedCharacterId: characterId,
    missionProgress: {
      ...deducted.missionProgress,
      event_unlock_char: deducted.ownedCharacters.length + 1,
    },
  };
  return next;
}

export function equipCharacter(save: PlayerSaveData, characterId: string): PlayerSaveData {
  if (!save.ownedCharacters.includes(characterId)) return save;
  return { ...save, selectedCharacterId: characterId };
}

export function purchaseHoverboard(save: PlayerSaveData, boardId: string): PlayerSaveData | null {
  const board = HOVERBOARD_MAP[boardId];
  if (!board) return null;
  if (save.ownedHoverboards.includes(boardId)) return null;
  const deducted = spendCurrency(save, board.currency, board.price);
  if (!deducted) return null;
  return {
    ...deducted,
    ownedHoverboards: [...deducted.ownedHoverboards, boardId],
    selectedHoverboardId: boardId,
  };
}

export function equipHoverboard(save: PlayerSaveData, boardId: string): PlayerSaveData {
  if (!save.ownedHoverboards.includes(boardId)) return save;
  return { ...save, selectedHoverboardId: boardId };
}

export function canClaimDailyReward(save: PlayerSaveData): boolean {
  return save.lastDailyClaimDate !== getTodayDateString();
}

export function getNextDailyRewardIndex(save: PlayerSaveData): number {
  return save.dailyStreakDay % 7;
}

export function claimDailyReward(save: PlayerSaveData): { next: PlayerSaveData; reward: (typeof DAILY_REWARDS)[number] } | null {
  if (!canClaimDailyReward(save)) return null;
  const idx = getNextDailyRewardIndex(save);
  const reward = DAILY_REWARDS[idx];
  const nextInventory = { ...save.crateInventory };
  if (reward.crateId) {
    nextInventory[reward.crateId] = (nextInventory[reward.crateId] || 0) + 1;
  }
  const next: PlayerSaveData = {
    ...save,
    coins: save.coins + reward.coins,
    keys: save.keys + reward.keys,
    tokens: save.tokens + reward.tokens,
    crateInventory: nextInventory,
    dailyStreakDay: idx + 1,
    lastDailyClaimDate: getTodayDateString(),
  };
  return { next, reward };
}

function pickUnownedByRarity(ownedIds: string[], allItems: { id: string; rarity: Rarity }[], targetRarities: Rarity[]): string | null {
  const pool = allItems.filter((item) => targetRarities.includes(item.rarity) && !ownedIds.includes(item.id));
  if (pool.length === 0) return null;
  return pool[Math.floor(Math.random() * pool.length)].id;
}

export function openCrate(
  save: PlayerSaveData,
  crateId: CrateId,
  useInventory: boolean
): { next: PlayerSaveData; result: CrateOpenResult } | null {
  const crate = CRATE_MAP[crateId];
  if (!crate) return null;

  let working = { ...save, crateInventory: { ...save.crateInventory } };

  if (useInventory) {
    if ((working.crateInventory[crateId] || 0) <= 0) return null;
    working.crateInventory[crateId] -= 1;
  } else {
    const deducted = spendCurrency(working, crate.currency, crate.price);
    if (!deducted) return null;
    working = deducted;
  }

  const roll = Math.random() * 100;
  let coins = 0;
  let keys = 0;
  let tokens = 0;
  let unlockedCharacterId: string | undefined;
  let unlockedHoverboardId: string | undefined;

  if (crateId === 'standard_tech') {
    if (roll < 60) coins = 200 + Math.floor(Math.random() * 251);
    else if (roll < 82) tokens = 1 + Math.floor(Math.random() * 3);
    else if (roll < 94) keys = 1 + Math.floor(Math.random() * 2);
    else {
      const charId = pickUnownedByRarity(working.ownedCharacters, CHARACTERS, ['common']);
      const boardId = pickUnownedByRarity(working.ownedHoverboards, HOVERBOARDS, ['common']);
      if (charId) unlockedCharacterId = charId;
      else if (boardId) unlockedHoverboardId = boardId;
      else coins = 400;
    }
  } else if (crateId === 'rare_cosmic') {
    if (roll < 45) coins = 500 + Math.floor(Math.random() * 501);
    else if (roll < 70) tokens = 3 + Math.floor(Math.random() * 4);
    else if (roll < 86) {
      const charId = pickUnownedByRarity(working.ownedCharacters, CHARACTERS, ['rare', 'common']);
      if (charId) unlockedCharacterId = charId;
      else coins = 850;
    } else {
      const boardId = pickUnownedByRarity(working.ownedHoverboards, HOVERBOARDS, ['rare', 'common']);
      if (boardId) unlockedHoverboardId = boardId;
      else tokens = 5;
    }
  } else if (crateId === 'epic_quantum') {
    if (roll < 38) coins = 1200 + Math.floor(Math.random() * 1201);
    else if (roll < 62) tokens = 6 + Math.floor(Math.random() * 5);
    else if (roll < 82) {
      const charId = pickUnownedByRarity(working.ownedCharacters, CHARACTERS, ['epic', 'rare']);
      if (charId) unlockedCharacterId = charId;
      else coins = 2000;
    } else {
      const boardId = pickUnownedByRarity(working.ownedHoverboards, HOVERBOARDS, ['epic', 'rare']);
      if (boardId) unlockedHoverboardId = boardId;
      else tokens = 9;
    }
  } else if (crateId === 'legendary_galaxy') {
    if (roll < 32) {
      const charId = pickUnownedByRarity(working.ownedCharacters, CHARACTERS, ['legendary', 'epic']);
      if (charId) unlockedCharacterId = charId;
      else coins = 4200;
    } else if (roll < 58) {
      const boardId = pickUnownedByRarity(working.ownedHoverboards, HOVERBOARDS, ['legendary', 'epic']);
      if (boardId) unlockedHoverboardId = boardId;
      else tokens = 14;
    } else if (roll < 82) coins = 2500 + Math.floor(Math.random() * 2501);
    else tokens = 10 + Math.floor(Math.random() * 9);
  } else {
    // special_event
    if (roll < 34) keys = 3 + Math.floor(Math.random() * 4);
    else if (roll < 64) coins = 1000 + Math.floor(Math.random() * 1001);
    else if (roll < 84) {
      const charId = pickUnownedByRarity(working.ownedCharacters, CHARACTERS, ['epic', 'rare']);
      if (charId) unlockedCharacterId = charId;
      else coins = 1800;
    } else {
      const boardId = pickUnownedByRarity(working.ownedHoverboards, HOVERBOARDS, ['epic', 'rare']);
      if (boardId) unlockedHoverboardId = boardId;
      else keys = 5;
    }
  }

  working.coins += coins;
  working.keys += keys;
  working.tokens += tokens;
  if (unlockedCharacterId && !working.ownedCharacters.includes(unlockedCharacterId)) {
    working.ownedCharacters = [...working.ownedCharacters, unlockedCharacterId];
  }
  if (unlockedHoverboardId && !working.ownedHoverboards.includes(unlockedHoverboardId)) {
    working.ownedHoverboards = [...working.ownedHoverboards, unlockedHoverboardId];
  }

  working.stats = {
    ...working.stats,
    totalCratesOpened: working.stats.totalCratesOpened + 1,
  };
  working.missionProgress = {
    ...working.missionProgress,
    event_open_crates_2: (working.missionProgress.event_open_crates_2 || 0) + 1,
    event_unlock_char: working.ownedCharacters.length,
  };

  const partsEn: string[] = [];
  const partsAr: string[] = [];
  if (coins > 0) {
    partsEn.push(`+${coins} Coins`);
    partsAr.push(`+${coins} عملة`);
  }
  if (keys > 0) {
    partsEn.push(`+${keys} Keys`);
    partsAr.push(`+${keys} مفتاح`);
  }
  if (tokens > 0) {
    partsEn.push(`+${tokens} Tokens`);
    partsAr.push(`+${tokens} رمز طاقة`);
  }
  if (unlockedCharacterId) {
    const ch = CHARACTER_MAP[unlockedCharacterId];
    partsEn.push(`Character: ${ch.name}`);
    partsAr.push(`شخصية: ${ch.nameAr}`);
  }
  if (unlockedHoverboardId) {
    const hb = HOVERBOARD_MAP[unlockedHoverboardId];
    partsEn.push(`Hoverboard: ${hb.name}`);
    partsAr.push(`لوح طائر: ${hb.nameAr}`);
  }

  const summary = partsEn.join(' · ');
  const summaryAr = partsAr.join(' · ');

  working.crateHistory = [
    {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      crateId,
      timestamp: Date.now(),
      summary,
      summaryAr,
    },
    ...working.crateHistory,
  ].slice(0, 25);

  return {
    next: working,
    result: {
      crateId,
      coins,
      keys,
      tokens,
      unlockedCharacterId,
      unlockedHoverboardId,
      summary,
      summaryAr,
    },
  };
}

export function getMissionValue(save: PlayerSaveData, mission: MissionDef): number {
  if (mission.metric === 'characters_owned') {
    return save.ownedCharacters.length;
  }
  return save.missionProgress[mission.id] || 0;
}

export function claimMission(save: PlayerSaveData, missionId: string): PlayerSaveData | null {
  const mission = MISSIONS.find((m) => m.id === missionId);
  if (!mission) return null;
  if (save.claimedMissions.includes(missionId)) return null;
  if (getMissionValue(save, mission) < mission.target) return null;

  const updated: PlayerSaveData = {
    ...save,
    coins: save.coins + mission.rewardCoins,
    keys: save.keys + mission.rewardKeys,
    tokens: save.tokens + mission.rewardTokens,
    claimedMissions: [...save.claimedMissions, missionId],
  };
  return applyXpAndLevel(updated, mission.rewardXp).next;
}

export function getAchievementValue(save: PlayerSaveData, metric: string): number {
  if (metric === 'characters_owned') return save.ownedCharacters.length;
  if (metric === 'hoverboards_owned') return save.ownedHoverboards.length;
  if (metric === 'environments_visited') return save.stats.environmentsVisited.length;
  if (metric === 'player_level') return save.level;
  const val = save.stats[metric as keyof typeof save.stats];
  return typeof val === 'number' ? val : 0;
}

export function claimAchievement(save: PlayerSaveData, achievementId: string): PlayerSaveData | null {
  const ach = ACHIEVEMENTS.find((a) => a.id === achievementId);
  if (!ach) return null;
  if (save.claimedAchievements.includes(achievementId)) return null;
  if (getAchievementValue(save, ach.metric) < ach.target) return null;

  const updated: PlayerSaveData = {
    ...save,
    coins: save.coins + ach.rewardCoins,
    keys: save.keys + ach.rewardKeys,
    tokens: save.tokens + ach.rewardTokens,
    claimedAchievements: [...save.claimedAchievements, achievementId],
  };
  return applyXpAndLevel(updated, ach.rewardXp).next;
}

export function recordCompletedRun(
  save: PlayerSaveData,
  run: Omit<RunSummary, 'isNewBest' | 'xpEarned' | 'newlyCompletedMissions' | 'newlyUnlockedAchievements'>
): { next: PlayerSaveData; summary: RunSummary } {
  const isNewBest = run.score > save.stats.highScore;
  const xpEarned = Math.max(
    25,
    Math.floor(run.distance / 15) + run.coinsCollected * 2 + run.wordsCompleted.length * 60 + run.obstaclesAvoided * 2 + (isNewBest ? 100 : 0)
  );

  const visitedEnvs = Array.from(new Set([...save.stats.environmentsVisited, ...run.reachedEnvironments]));
  const completedWordIds = Array.from(new Set([...save.stats.completedWordIds, ...run.wordsCompleted]));

  const nextStats = {
    ...save.stats,
    totalRuns: save.stats.totalRuns + 1,
    totalDistance: save.stats.totalDistance + run.distance,
    bestDistance: Math.max(save.stats.bestDistance, run.distance),
    highScore: Math.max(save.stats.highScore, run.score),
    totalCoins: save.stats.totalCoins + run.coinsCollected,
    totalKeys: save.stats.totalKeys + run.keysCollected,
    totalTokens: save.stats.totalTokens + run.tokensCollected,
    totalWordsCompleted: save.stats.totalWordsCompleted + run.wordsCompleted.length,
    completedWordIds,
    totalObstaclesAvoided: save.stats.totalObstaclesAvoided + run.obstaclesAvoided,
    totalPowerUpsActivated: save.stats.totalPowerUpsActivated + run.powerUpsUsed,
    totalHoverboardsUsed: save.stats.totalHoverboardsUsed + run.hoverboardsUsed,
    environmentsVisited: visitedEnvs,
  };

  const nextMissionProgress = { ...save.missionProgress };
  const newlyCompletedMissions: string[] = [];

  MISSIONS.forEach((m) => {
    const prev = nextMissionProgress[m.id] || 0;
    let delta = 0;
    if (m.metric === 'coins_collected') delta = run.coinsCollected;
    else if (m.metric === 'distance_run') delta = run.distance;
    else if (m.metric === 'words_completed') delta = run.wordsCompleted.length;
    else if (m.metric === 'hoverboards_used') delta = run.hoverboardsUsed;
    else if (m.metric === 'keys_collected') delta = run.keysCollected;
    else if (m.metric === 'obstacles_avoided') delta = run.obstaclesAvoided;
    else if (m.metric === 'powerups_activated') delta = run.powerUpsUsed;
    else if (m.metric === 'runs_completed') delta = 1;

    if (m.metric === 'characters_owned') {
      nextMissionProgress[m.id] = save.ownedCharacters.length;
    } else if (delta > 0) {
      nextMissionProgress[m.id] = prev + delta;
      if (prev < m.target && nextMissionProgress[m.id] >= m.target) {
        newlyCompletedMissions.push(m.id);
      }
    }
  });

  let updated: PlayerSaveData = {
    ...save,
    coins: save.coins + run.coinsCollected,
    keys: save.keys + run.keysCollected,
    tokens: save.tokens + run.tokensCollected,
    stats: nextStats,
    missionProgress: nextMissionProgress,
  };

  updated = applyXpAndLevel(updated, xpEarned).next;

  const newlyUnlockedAchievements: string[] = [];
  ACHIEVEMENTS.forEach((ach) => {
    if (!updated.claimedAchievements.includes(ach.id)) {
      const oldVal = getAchievementValue(save, ach.metric);
      const newVal = getAchievementValue(updated, ach.metric);
      if (oldVal < ach.target && newVal >= ach.target) {
        newlyUnlockedAchievements.push(ach.id);
      }
    }
  });

  return {
    next: updated,
    summary: {
      ...run,
      isNewBest,
      xpEarned,
      newlyCompletedMissions,
      newlyUnlockedAchievements,
    },
  };
}

export function updateSettings(save: PlayerSaveData, patch: Partial<GameSettings>): PlayerSaveData {
  return {
    ...save,
    settings: { ...save.settings, ...patch },
  };
}
