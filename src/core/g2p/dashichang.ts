import { loadPhonemizerData } from '../assets';
import { initJapaneseTokenizer } from '../japaneseTokenizer';
import { analyzeLyrics, applyLyricToRow } from '../lyrics';
import type { PhonemizerData } from '../types';
import type {
  G2PApplyToRowRequest,
  G2PEngine,
  G2PEngineCapabilities,
  G2PSyllable,
  G2PSyllableRequest,
} from './types';

const DASHICHANG_LANGUAGES = ['chinese', 'english', 'japanese', 'cantonese'] as const;

/**
 * Built-in Dashichang/SuperCharm G2P adapter. It wraps the existing tokenizer
 * tables and keeps all SuperCharm-specific detailed pronunciation fields inside
 * this provider so another engine can replace it without changing the editor.
 */
export class DashichangG2PEngine implements G2PEngine {
  readonly id = 'dashichang';
  readonly name = 'Dashichang G2P';
  readonly provider = 'supercharm';
  readonly capabilities: G2PEngineCapabilities = {
    languages: DASHICHANG_LANGUAGES,
    supportsRowEditing: true,
    supportsLegacyPronunciation: true,
    supportsInlineTies: true,
  };

  private data: PhonemizerData | null = null;
  private pending: Promise<void> | null = null;

  init(): Promise<void> {
    if (this.data) return Promise.resolve();
    if (!this.pending) {
      this.pending = loadPhonemizerData()
        .then((data) => {
          this.data = data;
        })
        .catch((error: unknown) => {
          this.pending = null;
          throw error;
        });
      // Japanese tokenizer loading is optional and must not block startup.
      void initJapaneseTokenizer().catch(() => undefined);
    }
    return this.pending;
  }

  isReady(): boolean {
    return this.data !== null;
  }

  analyzeLyrics(request: G2PSyllableRequest): G2PSyllable[] {
    return analyzeLyrics(request.text, request.language, this.data);
  }

  applyToRow(request: G2PApplyToRowRequest): Record<string, unknown>[] {
    return applyLyricToRow(request.row, request.text, request.language, this.data);
  }

  getRuntimeData<T = unknown>(): T | null {
    return this.data as T | null;
  }

  dispose(): void {
    this.data = null;
    this.pending = null;
  }
}

export function createDashichangG2PEngine(): DashichangG2PEngine {
  return new DashichangG2PEngine();
}
