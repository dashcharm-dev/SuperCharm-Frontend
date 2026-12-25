import { computed, ref } from 'vue';
import zhCN from './locales/zh-CN';
import zhTW from './locales/zh-TW';
import enUS from './locales/en-US';
import jaJP from './locales/ja-JP';
import koKR from './locales/ko-KR';

export type MessageKey = keyof typeof zhCN;
export type Locale = 'zh-CN' | 'zh-TW' | 'en-US' | 'ja-JP' | 'ko-KR';

const catalogs: Record<Locale, Record<MessageKey, string>> = {
  'zh-CN': zhCN,
  'zh-TW': zhTW,
  'en-US': enUS,
  'ja-JP': jaJP,
  'ko-KR': koKR,
};

const STORAGE_KEY = 'supercharm.locale';

function normalizeLocale(value: string | null | undefined): Locale | null {
  if (!value) return null;
  const lowered = value.toLowerCase();
  if (lowered.startsWith('zh-tw') || lowered.startsWith('zh-hk') || lowered.startsWith('zh-hant')) {
    return 'zh-TW';
  }
  if (lowered.startsWith('zh')) return 'zh-CN';
  if (lowered.startsWith('en')) return 'en-US';
  if (lowered.startsWith('ja')) return 'ja-JP';
  if (lowered.startsWith('ko')) return 'ko-KR';
  return null;
}

function detectLocale(): Locale {
  if (typeof navigator !== 'undefined') {
    return normalizeLocale(navigator.language) ?? 'zh-CN';
  }
  return 'zh-CN';
}

function readStoredLocale(): Locale | null {
  try {
    return normalizeLocale(globalThis.localStorage?.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

export const locale = ref<Locale>(readStoredLocale() ?? detectLocale());

function applyDocumentLocale() {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = locale.value;
  document.title = catalogs[locale.value]['app.title'];
}

export function setLocale(next: Locale) {
  locale.value = next;
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, next);
  } catch {
    // storage may be unavailable (private mode or file origin)
  }
  applyDocumentLocale();
}

export function t(key: MessageKey): string {
  const catalog = catalogs[locale.value] ?? catalogs['zh-CN'];
  return catalog[key] ?? catalogs['zh-CN'][key] ?? key;
}

export const localeOptions = computed(() =>
  (Object.keys(catalogs) as Locale[]).map((code) => ({
    code,
    label: catalogs[code]['language.label'],
  })),
);

applyDocumentLocale();
