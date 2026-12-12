export type Language =
  | 'en' | 'ar' | 'fr' | 'es' | 'de' | 'pt' | 'ru' | 'zh-CN' | 'zh-TW' | 'ja'
  | 'ko' | 'hi' | 'bn' | 'ur' | 'tr' | 'fa' | 'id' | 'ms' | 'th' | 'vi'
  | 'it' | 'nl' | 'pl' | 'uk' | 'el' | 'he' | 'sv' | 'no' | 'da' | 'fi'
  | 'cs' | 'sk' | 'hu' | 'ro' | 'bg' | 'sr' | 'hr' | 'sl' | 'sq' | 'hy'
  | 'ka' | 'kk' | 'uz' | 'sw' | 'fil' | 'prs' | 'ne' | 'si' | 'ps' | 'az';

export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';

export type CharacterGroup =
  | 'explorers'
  | 'cyber_runners'
  | 'space_specialists'
  | 'advanced_ai'
  | 'legendary';

export type CurrencyType = 'coins' | 'keys' | 'tokens' | 'free';

export type VisorStyle =
  | 'open_face'
  | 'full_visor'
  | 'goggles'
  | 'cyber_mask'
  | 'twin_optics'
  | 'hologram_band'
  | 'mono_eye'
  | 'void_slit'
  | 'crown_visor';

export type HeadgearType =
  | 'hair_spiky'
  | 'hair_sleek'
  | 'hood'
  | 'exo_helmet'
  | 'pilot_helm'
  | 'antenna_crest'
  | 'halo_ring'
  | 'cyber_horns'
  | 'ai_cube'
  | 'cosmic_crown';

export type AccessoryType =
  | 'jet_pack'
  | 'data_cape'
  | 'wing_fins'
  | 'reactor_ring'
  | 'shoulder_pads'
  | 'quantum_scarf'
  | 'drone_pet'
  | 'void_aura'
  | 'none';

export interface CharacterVisuals {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  visorColor: string;
  skinOrCoreColor: string;
  visorStyle: VisorStyle;
  headgear: HeadgearType;
  accessory: AccessoryType;
  trailColor: string;
  hasEnergyAura?: boolean;
}

export interface CharacterDef {
  id: string;
  index: number;
  name: string;
  nameAr: string;
  group: CharacterGroup;
  rarity: Rarity;
  currency: CurrencyType;
  price: number;
  unlockHint?: string;
  unlockHintAr?: string;
  requiredAchievementId?: string;
  requiredLevel?: number;
  description: string;
  descriptionAr: string;
  visuals: CharacterVisuals;
}

export type DeckShape =
  | 'sleek_blade'
  | 'twin_prong'
  | 'wide_cruiser'
  | 'diamond_core'
  | 'wing_delta'
  | 'ring_hover'
  | 'split_tail'
  | 'chrono_arc';

export interface HoverboardVisuals {
  deckColor: string;
  trimColor: string;
  thrusterColor: string;
  glowColor: string;
  deckShape: DeckShape;
  hasSideFins: boolean;
  hasHologramStrip: boolean;
  particleStyle: 'spark' | 'ring' | 'star' | 'plasma';
}

export interface HoverboardDef {
  id: string;
  index: number;
  name: string;
  nameAr: string;
  rarity: Rarity;
  currency: CurrencyType;
  price: number;
  durationSec: number;
  cooldownSec: number;
  description: string;
  descriptionAr: string;
  visuals: HoverboardVisuals;
}

export type TrackStyle =
  | 'magnetic_energy'
  | 'floating_bridge'
  | 'orbital_pathway'
  | 'cargo_platform'
  | 'holographic_road'
  | 'gravity_pathway'
  | 'quantum_corridor';

export interface EnvironmentDef {
  id: string;
  index: number;
  name: string;
  nameAr: string;
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  nebulaColor: string;
  laneBaseColor: string;
  laneLineColor: string;
  laneGlowColor: string;
  structureColor: string;
  accentColor: string;
  planetColor: string;
  planetRingColor?: string;
  trackStyle: TrackStyle;
  unlockDistanceM: number;
}

export type ObstacleCategory = 'LOW' | 'HIGH' | 'CLIMBABLE' | 'FULL_LANE' | 'MOVING' | 'SPECIAL';

export interface ObstacleDef {
  id: string;
  name: string;
  nameAr: string;
  category: ObstacleCategory;
  requiredAction: 'jump' | 'slide' | 'dodge' | 'climb';
  color: string;
  accentColor: string;
  minDifficulty: number;
  widthScale: number;
  heightScale: number;
  lengthScale?: number; // length along Z in world units (1 unit ~ 1m for 3D climbables)
  climbableTopY?: number; // surface height in meters when climbable
  hasRamp?: boolean; // sloped front access ramp
  moveSpeed?: number;
  description: string;
}

export type PowerUpType =
  | 'magnet'
  | 'quantum_jump'
  | 'energy_boost'
  | 'coin_multiplier'
  | 'shield'
  | 'gravity_control'
  | 'double_coins'
  | 'auto_collector';

export interface PowerUpDef {
  id: PowerUpType;
  name: string;
  nameAr: string;
  description: string;
  descriptionAr: string;
  durationSec: number;
  color: string;
  accentColor: string;
  shortLabel: string;
}

export interface WordDef {
  id: string;
  word: string;
  rewardCoins: number;
  rewardKeys: number;
  rewardTokens: number;
  rewardCrateId?: CrateId;
}

export type CrateId =
  | 'standard_tech'
  | 'rare_cosmic'
  | 'epic_quantum'
  | 'legendary_galaxy'
  | 'special_event';

export interface CrateOddsEntry {
  label: string;
  labelAr: string;
  chancePercent: number;
  rewardRange: string;
}

export interface CrateDef {
  id: CrateId;
  name: string;
  nameAr: string;
  rarity: Rarity;
  currency: 'coins' | 'keys' | 'tokens';
  price: number;
  primaryColor: string;
  glowColor: string;
  description: string;
  descriptionAr: string;
  odds: CrateOddsEntry[];
}

export type MissionPeriod = 'daily' | 'weekly' | 'event' | 'progression';

export type MissionMetric =
  | 'coins_collected'
  | 'distance_run'
  | 'words_completed'
  | 'hoverboards_used'
  | 'keys_collected'
  | 'obstacles_avoided'
  | 'powerups_activated'
  | 'runs_completed'
  | 'characters_owned'
  | 'crates_opened';

export interface MissionDef {
  id: string;
  period: MissionPeriod;
  metric: MissionMetric;
  target: number;
  title: string;
  titleAr: string;
  rewardCoins: number;
  rewardKeys: number;
  rewardTokens: number;
  rewardXp: number;
}

export interface AchievementDef {
  id: string;
  title: string;
  titleAr: string;
  description: string;
  descriptionAr: string;
  metric: keyof PlayerStats | 'characters_owned' | 'hoverboards_owned' | 'environments_visited' | 'player_level';
  target: number;
  rewardCoins: number;
  rewardKeys: number;
  rewardTokens: number;
  rewardXp: number;
}

export interface DailyRewardDef {
  day: number;
  title: string;
  titleAr: string;
  coins: number;
  keys: number;
  tokens: number;
  crateId?: CrateId;
}

export interface LevelRewardDef {
  level: number;
  xpRequired: number;
  coins: number;
  keys: number;
  tokens: number;
  crateId?: CrateId;
}

export interface PlayerStats {
  totalRuns: number;
  totalDistance: number;
  bestDistance: number;
  highScore: number;
  totalCoins: number;
  totalKeys: number;
  totalTokens: number;
  totalWordsCompleted: number;
  completedWordIds: string[];
  totalObstaclesAvoided: number;
  totalPowerUpsActivated: number;
  totalHoverboardsUsed: number;
  totalCratesOpened: number;
  environmentsVisited: string[];
}

export type GraphicsQuality = 'high' | 'medium' | 'low';

export interface GameSettings {
  language: Language;
  hasSelectedLanguage: boolean;
  sfxEnabled: boolean;
  sfxVolume: number;
  graphicsQuality: GraphicsQuality;
  performanceMode: boolean;
  controlSensitivity: 'normal' | 'high';
  vibration: boolean;
  leftHanded: boolean;
}

export interface CrateRewardRecord {
  id: string;
  crateId: CrateId;
  timestamp: number;
  summary: string;
  summaryAr: string;
}

export interface CrateOpenResult {
  crateId: CrateId;
  coins: number;
  keys: number;
  tokens: number;
  unlockedCharacterId?: string;
  unlockedHoverboardId?: string;
  summary: string;
  summaryAr: string;
}

export interface PlayerSaveData {
  version: number;
  coins: number;
  keys: number;
  tokens: number;
  level: number;
  xp: number;
  ownedCharacters: string[];
  selectedCharacterId: string;
  ownedHoverboards: string[];
  selectedHoverboardId: string;
  crateInventory: Record<CrateId, number>;
  crateHistory: CrateRewardRecord[];
  missionProgress: Record<string, number>;
  claimedMissions: string[];
  missionResetDate: string;
  claimedAchievements: string[];
  dailyStreakDay: number;
  lastDailyClaimDate: string | null;
  stats: PlayerStats;
  settings: GameSettings;
}

export type ScreenId =
  | 'language_select'
  | 'menu'
  | 'playing'
  | 'gameover'
  | 'store'
  | 'hoverboards'
  | 'crates'
  | 'missions'
  | 'daily'
  | 'collection'
  | 'achievements'
  | 'settings';

export interface RunSummary {
  score: number;
  distance: number;
  coinsCollected: number;
  keysCollected: number;
  tokensCollected: number;
  wordsCompleted: string[];
  obstaclesAvoided: number;
  powerUpsUsed: number;
  hoverboardsUsed: number;
  isNewBest: boolean;
  xpEarned: number;
  newlyCompletedMissions: string[];
  newlyUnlockedAchievements: string[];
  reachedEnvironments: string[];
}
