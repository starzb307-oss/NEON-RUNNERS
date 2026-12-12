import {
  AchievementDef,
  CharacterDef,
  CrateDef,
  CrateOddsEntry,
  CrateRewardRecord,
  EnvironmentDef,
  HoverboardDef,
  Language,
  MissionDef,
  ObstacleDef,
  PowerUpDef,
} from '../types/game';
import { isRtl } from './languages';
import { ASIA_EUROPE_LOCALES } from './locales/asia_europe';
import { EN_DICT, LocaleDict, MAJOR_LOCALES } from './locales/en_ar_major';
import { EURASIA_MORE_LOCALES } from './locales/eurasia_more';

export { isRtl, SUPPORTED_LANGUAGES, LANGUAGE_MAP } from './languages';

export const TRANSLATIONS: Record<Language, LocaleDict> = {
  ...MAJOR_LOCALES,
  ...ASIA_EUROPE_LOCALES,
  ...EURASIA_MORE_LOCALES,
} as Record<Language, LocaleDict>;

export function tr(lang: Language, key: string, vars?: Record<string, string | number>): string {
  const dict = TRANSLATIONS[lang] || EN_DICT;
  let text = dict[key] ?? EN_DICT[key] ?? key;
  if (vars) {
    Object.entries(vars).forEach(([k, v]) => {
      text = text.replace(`{${k}}`, String(v));
    });
  }
  return text;
}

export function getWorldName(lang: Language, env: EnvironmentDef): string {
  if (lang === 'ar') return env.nameAr;
  const key = `world_${env.id}`;
  const dict = TRANSLATIONS[lang];
  if (dict && dict[key]) return dict[key];
  return env.name;
}

export function getCrateName(lang: Language, crate: CrateDef): string {
  if (lang === 'ar') return crate.nameAr;
  const key = `crate_${crate.id}`;
  const dict = TRANSLATIONS[lang];
  if (dict && dict[key]) return dict[key];
  return crate.name;
}

export function getCrateDesc(lang: Language, crate: CrateDef): string {
  if (lang === 'ar') return crate.descriptionAr;
  return crate.description;
}

export function getCrateOddsLabel(lang: Language, entry: CrateOddsEntry): string {
  if (lang === 'ar') return entry.labelAr;
  return entry.label;
}

export function getCrateRecordSummary(lang: Language, record: CrateRewardRecord): string {
  if (lang === 'ar') return record.summaryAr;
  return record.summary;
}

export function getPowerUpName(lang: Language, pu: PowerUpDef): string {
  if (lang === 'ar') return pu.nameAr;
  const key = `pu_${pu.id}`;
  const dict = TRANSLATIONS[lang];
  if (dict && dict[key]) return dict[key];
  return pu.name;
}

export function getPowerUpDesc(lang: Language, pu: PowerUpDef): string {
  if (lang === 'ar') return pu.descriptionAr;
  return pu.description;
}

export function getCharacterName(lang: Language, ch: CharacterDef): string {
  return lang === 'ar' ? ch.nameAr : ch.name;
}

export function getCharacterDesc(lang: Language, ch: CharacterDef): string {
  return lang === 'ar' ? ch.descriptionAr : ch.description;
}

export function getHoverboardName(lang: Language, hb: HoverboardDef): string {
  return lang === 'ar' ? hb.nameAr : hb.name;
}

export function getHoverboardDesc(lang: Language, hb: HoverboardDef): string {
  return lang === 'ar' ? hb.descriptionAr : hb.description;
}

export function getMissionTitle(lang: Language, m: MissionDef): string {
  if (lang === 'ar') return m.titleAr;
  return m.title;
}

export function getAchievementTitle(lang: Language, a: AchievementDef): string {
  if (lang === 'ar') return a.titleAr;
  return a.title;
}

export function getAchievementDesc(lang: Language, a: AchievementDef): string {
  if (lang === 'ar') return a.descriptionAr;
  return a.description;
}

export function getObstacleName(lang: Language, o: ObstacleDef): string {
  return lang === 'ar' ? o.nameAr : o.name;
}

export function getObstacleCategoryLabel(lang: Language, cat: ObstacleDef['category']): string {
  if (cat === 'LOW') return tr(lang, 'catLow');
  if (cat === 'HIGH') return tr(lang, 'catHigh');
  if (cat === 'CLIMBABLE') return tr(lang, 'catClimbable');
  if (cat === 'FULL_LANE') return tr(lang, 'catFull');
  if (cat === 'MOVING') return tr(lang, 'catMoving');
  return tr(lang, 'catSpecial');
}

export function getObstacleActionLabel(lang: Language, action: ObstacleDef['requiredAction']): string {
  if (action === 'jump') return tr(lang, 'actionJump');
  if (action === 'slide') return tr(lang, 'actionSlide');
  if (action === 'climb') return tr(lang, 'actionClimb');
  return tr(lang, 'actionDodge');
}
