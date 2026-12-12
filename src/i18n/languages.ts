import { Language } from '../types/game';

export interface LanguageInfo {
  code: Language;
  nativeName: string;
  englishName: string;
  rtl: boolean;
}

export const SUPPORTED_LANGUAGES: LanguageInfo[] = [
  { code: 'en', nativeName: 'English', englishName: 'English', rtl: false },
  { code: 'ar', nativeName: 'العربية', englishName: 'Arabic', rtl: true },
  { code: 'fr', nativeName: 'Français', englishName: 'French', rtl: false },
  { code: 'es', nativeName: 'Español', englishName: 'Spanish', rtl: false },
  { code: 'de', nativeName: 'Deutsch', englishName: 'German', rtl: false },
  { code: 'pt', nativeName: 'Português', englishName: 'Portuguese', rtl: false },
  { code: 'ru', nativeName: 'Русский', englishName: 'Russian', rtl: false },
  { code: 'zh-CN', nativeName: '中文简体', englishName: 'Simplified Chinese', rtl: false },
  { code: 'zh-TW', nativeName: '中文繁體', englishName: 'Traditional Chinese', rtl: false },
  { code: 'ja', nativeName: '日本語', englishName: 'Japanese', rtl: false },
  { code: 'ko', nativeName: '한국어', englishName: 'Korean', rtl: false },
  { code: 'hi', nativeName: 'हिन्दी', englishName: 'Hindi', rtl: false },
  { code: 'bn', nativeName: 'বাংলা', englishName: 'Bengali', rtl: false },
  { code: 'ur', nativeName: 'اردو', englishName: 'Urdu', rtl: true },
  { code: 'tr', nativeName: 'Türkçe', englishName: 'Turkish', rtl: false },
  { code: 'fa', nativeName: 'فارسی', englishName: 'Persian', rtl: true },
  { code: 'id', nativeName: 'Bahasa Indonesia', englishName: 'Indonesian', rtl: false },
  { code: 'ms', nativeName: 'Bahasa Melayu', englishName: 'Malay', rtl: false },
  { code: 'th', nativeName: 'ไทย', englishName: 'Thai', rtl: false },
  { code: 'vi', nativeName: 'Tiếng Việt', englishName: 'Vietnamese', rtl: false },
  { code: 'it', nativeName: 'Italiano', englishName: 'Italian', rtl: false },
  { code: 'nl', nativeName: 'Nederlands', englishName: 'Dutch', rtl: false },
  { code: 'pl', nativeName: 'Polski', englishName: 'Polish', rtl: false },
  { code: 'uk', nativeName: 'Українська', englishName: 'Ukrainian', rtl: false },
  { code: 'el', nativeName: 'Ελληνικά', englishName: 'Greek', rtl: false },
  { code: 'he', nativeName: 'עברית', englishName: 'Hebrew', rtl: true },
  { code: 'sv', nativeName: 'Svenska', englishName: 'Swedish', rtl: false },
  { code: 'no', nativeName: 'Norsk', englishName: 'Norwegian', rtl: false },
  { code: 'da', nativeName: 'Dansk', englishName: 'Danish', rtl: false },
  { code: 'fi', nativeName: 'Suomi', englishName: 'Finnish', rtl: false },
  { code: 'cs', nativeName: 'Čeština', englishName: 'Czech', rtl: false },
  { code: 'sk', nativeName: 'Slovenčina', englishName: 'Slovak', rtl: false },
  { code: 'hu', nativeName: 'Magyar', englishName: 'Hungarian', rtl: false },
  { code: 'ro', nativeName: 'Română', englishName: 'Romanian', rtl: false },
  { code: 'bg', nativeName: 'Български', englishName: 'Bulgarian', rtl: false },
  { code: 'sr', nativeName: 'Српски', englishName: 'Serbian', rtl: false },
  { code: 'hr', nativeName: 'Hrvatski', englishName: 'Croatian', rtl: false },
  { code: 'sl', nativeName: 'Slovenščina', englishName: 'Slovenian', rtl: false },
  { code: 'sq', nativeName: 'Shqip', englishName: 'Albanian', rtl: false },
  { code: 'hy', nativeName: 'Հայերեն', englishName: 'Armenian', rtl: false },
  { code: 'ka', nativeName: 'ქართული', englishName: 'Georgian', rtl: false },
  { code: 'kk', nativeName: 'Қазақша', englishName: 'Kazakh', rtl: false },
  { code: 'uz', nativeName: 'O‘zbekcha', englishName: 'Uzbek', rtl: false },
  { code: 'sw', nativeName: 'Kiswahili', englishName: 'Swahili', rtl: false },
  { code: 'fil', nativeName: 'Filipino', englishName: 'Filipino', rtl: false },
  { code: 'prs', nativeName: 'فارسی دری', englishName: 'Dari', rtl: true },
  { code: 'ne', nativeName: 'नेपाली', englishName: 'Nepali', rtl: false },
  { code: 'si', nativeName: 'සිංහල', englishName: 'Sinhala', rtl: false },
  { code: 'ps', nativeName: 'پښتو', englishName: 'Pashto', rtl: true },
  { code: 'az', nativeName: 'Azərbaycanca', englishName: 'Azerbaijani', rtl: false },
];

export const LANGUAGE_MAP: Record<Language, LanguageInfo> = Object.fromEntries(
  SUPPORTED_LANGUAGES.map((l) => [l.code, l])
) as Record<Language, LanguageInfo>;

export const RTL_LANGUAGE_SET = new Set<Language>(['ar', 'ur', 'fa', 'he', 'prs', 'ps']);

export function isRtl(lang: Language): boolean {
  return RTL_LANGUAGE_SET.has(lang);
}
