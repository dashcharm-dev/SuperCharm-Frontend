import { describe, expect, it } from 'vitest';
import zhCN from '../src/i18n/locales/zh-CN';
import zhTW from '../src/i18n/locales/zh-TW';
import enUS from '../src/i18n/locales/en-US';
import jaJP from '../src/i18n/locales/ja-JP';
import koKR from '../src/i18n/locales/ko-KR';

describe('i18n catalogs', () => {
  const baseKeys = Object.keys(zhCN).sort();
  const catalogs: Record<string, Record<string, string>> = {
    'zh-TW': zhTW,
    'en-US': enUS,
    'ja-JP': jaJP,
    'ko-KR': koKR,
  };

  for (const [name, catalog] of Object.entries(catalogs)) {
    it(`${name} has the same keys as zh-CN with non-empty values`, () => {
      expect(Object.keys(catalog).sort()).toEqual(baseKeys);
      for (const key of baseKeys) {
        expect(typeof catalog[key]).toBe('string');
        expect(catalog[key].trim().length).toBeGreaterThan(0);
      }
    });
  }
});
