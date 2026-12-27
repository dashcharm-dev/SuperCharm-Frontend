import { computed, ref } from 'vue';
import type { ComputedRef, Ref } from 'vue';
import type { RowView } from '../core/rows';

export interface LocalSinger {
  id: number;
  kind: 'classic' | 'diffsinger';
  name: string;
  folder: string;
  author: string;
  count: number;
  encoding: string;
  invalid?: number;
  duration?: string;
  pitch?: string;
  variance?: string | null;
  variance_channels?: string[] | null;
  has_vowels?: boolean;
  has_onsets?: boolean;
  acoustic?: string;
  vocoder?: string;
  portrait?: string | null;
  portrait_opacity?: number | null;
}

export interface GpuDevice {
  id: number;
  name: string;
}

export interface DiffSettings {
  provider?: string;
  device_id?: number;
  threads?: number;
  steps?: number;
  pitch_steps?: number;
  variance_steps?: number;
  depth?: number;
  pitch_strength?: number;
  use_duration?: boolean;
  use_pitch?: boolean;
  use_variance?: boolean;
  stabilize_vowels?: boolean;
  limit_onsets?: boolean;
  roles?: Record<string, string>;
  group_span_seconds?: number;
  group_gap_seconds?: number;
  devices?: { directml?: GpuDevice[]; cuda?: GpuDevice[] };
  cpu_count?: number;
}

// Row-level singer choice: a local bank id, 'supercharm' to override the global
// singer with the SuperCharm engine, or absent to follow the global singer.
export type RowSingerChoice = number | 'supercharm';

const DIFF_DEFAULTS = { steps: 12, depth: 1, pitch_strength: 0.65, use_pitch: true, use_variance: true, stabilize_vowels: false, limit_onsets: false, threads: 6 };

export interface LocalSingerDeps {
  activeRow: ComputedRef<RowView | null>;
  currentRawRow: () => Record<string, unknown> | null;
  timbreNameOptions: ComputedRef<string[]>;
  rawDataVersion: Ref<number>;
  timbrePanel: Ref<{ selected: number }>;
  clearExport: () => void;
}

export function useLocalSingers(deps: LocalSingerDeps) {
  const localSingers = ref<LocalSinger[]>([]);
  const singerId = ref(-1);
  const diffSettings = ref<DiffSettings>({ ...DIFF_DEFAULTS });
  const pendingSettings = new Set<keyof DiffSettings>();
  let diffSaveTimer: number | undefined;
  const lastDevices: Record<string, number> = {};
  const lastDeviceNames: Record<string, string> = {};

  function gpuNameKey(name: string) {
    return name
      .toLowerCase()
      .replace(/\(r\)|\(tm\)/g, '')
      .replace(/\b(nvidia|geforce|amd|intel|graphics|corporation|inc)\b/g, '')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  }

  function preferredGpu(list: GpuDevice[]) {
    const score = (name: string) => {
      const lower = name.toLowerCase();
      if (/basic render|warp|microsoft/.test(lower)) return -10;
      if (/nvidia|geforce|quadro|rtx|gtx/.test(lower)) return 3;
      if (/amd|radeon/.test(lower)) return 2;
      if (/intel/.test(lower)) return 1;
      return 0;
    };
    return [...list].sort((a, b) => score(b.name) - score(a.name) || a.id - b.id)[0];
  }

  async function discoverDiffSettings() {
    try {
      const response = await fetch('/api/config/onnx');
      if (!response.ok) return;
      const data: unknown = await response.json();
      if (data && typeof data === 'object' && !Array.isArray(data)) {
        diffSettings.value = { ...DIFF_DEFAULTS, ...(data as DiffSettings) };
      }
    } catch {
      // DiffSinger options live in the local config; remote deployments skip this.
    }
  }

  function updateDiffSetting(key: keyof DiffSettings | `roles.${string}`, value: number | boolean | string) {
    let next: DiffSettings;
    if (key.startsWith('roles.')) {
      const role = key.slice('roles.'.length);
      next = {
        ...diffSettings.value,
        roles: { ...(diffSettings.value.roles ?? {}), [role]: String(value) },
      };
    } else {
      next = { ...diffSettings.value, [key]: value };
    }
    if (key === 'provider') {
      const previous = String(diffSettings.value.provider ?? '');
      const previousId = Number(diffSettings.value.device_id ?? 0);
      const providerDevices = diffSettings.value.devices as Record<string, GpuDevice[]> | undefined;
      const previousDevice = providerDevices?.[previous]?.find(device => device.id === previousId);
      if (previous) {
        lastDevices[previous] = previousId;
        if (previousDevice) lastDeviceNames[previous] = previousDevice.name;
      }
      const provider = String(value);
      if (provider === 'directml' || provider === 'cuda') {
        const list = next.devices?.[provider] ?? [];
        if (list.length) {
          const remembered = lastDevices[provider];
          const rememberedDevice = remembered === undefined
            ? undefined
            : list.find(device => device.id === remembered);
          const previousName = previousDevice?.name ?? (previous ? lastDeviceNames[previous] : '');
          const previousKey = previousName ? gpuNameKey(previousName) : '';
          const matchedDevice = previousKey
            ? list.find(device => {
                const key = gpuNameKey(device.name);
                return key === previousKey || key.includes(previousKey) || previousKey.includes(key);
              })
            : undefined;
          const chosen = rememberedDevice ?? matchedDevice ?? preferredGpu(list);
          next = { ...next, device_id: chosen.id };
        }
      }
    }
    // Sending unchanged hardware keys restarts the engine and unloads every ONNX session.
    for (const name of Object.keys(next) as (keyof DiffSettings)[]) {
      if (next[name] !== diffSettings.value[name]) pendingSettings.add(name);
    }
    if (!pendingSettings.size) return;
    diffSettings.value = next;
    deps.clearExport();
    if (typeof window === 'undefined') return;
    window.clearTimeout(diffSaveTimer);
    diffSaveTimer = window.setTimeout(() => {
      const payload: Record<string, unknown> = {};
      for (const name of pendingSettings) payload[name] = diffSettings.value[name];
      pendingSettings.clear();
      fetch('/api/config/onnx', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }).catch(() => {});
    }, 200);
  }

  function onDiffSettingChange(key: keyof DiffSettings | `roles.${string}`, kind: 'number' | 'bool' | 'text' | 'percent', event: Event) {
    const input = event.target as HTMLInputElement | HTMLSelectElement | null;
    if (!input) return;
    if (kind === 'bool') {
      updateDiffSetting(key, (input as HTMLInputElement).checked);
      return;
    }
    if (kind === 'text') {
      updateDiffSetting(key, input.value);
      return;
    }
    const value = Number(input.value);
    if (Number.isFinite(value)) updateDiffSetting(key, kind === 'percent' ? value / 100 : value);
  }

  // Installed bank IDs are local to the running server, never serialize them in a DSC.
  const localSlots = ref(new WeakMap<object, Record<number, string>>());
  const rowSingers = ref(new WeakMap<object, RowSingerChoice>());
  const selectedSinger = computed(() => localSingers.value.find(s => s.id === singerId.value));

  function effectiveRowSingerId(raw: Record<string, unknown> | null | undefined): number | null {
    const choice = raw ? rowSingers.value.get(raw) : undefined;
    if (choice === 'supercharm') return null;
    if (typeof choice === 'number') return choice;
    return singerId.value === -1 ? null : singerId.value;
  }

  function rowUsesLocalSinger(raw: Record<string, unknown> | null | undefined) {
    return effectiveRowSingerId(raw) !== null;
  }

  function copyRowSinger(from: Record<string, unknown>, to: Record<string, unknown>) {
    const choice = rowSingers.value.get(from);
    if (choice === undefined) rowSingers.value.delete(to);
    else rowSingers.value.set(to, choice);
  }

  function slotValue(slot: number) {
    const raw = deps.currentRawRow();
    if (!rowUsesLocalSinger(raw)) return deps.activeRow.value?.roles[slot] || '';
    return raw ? localSlots.value.get(raw)?.[slot] ?? '' : '';
  }

  const activeRowUsesLocalSinger = computed(() => {
    void deps.rawDataVersion.value;
    return rowUsesLocalSinger(deps.currentRawRow());
  });

  const roleSelectValue = computed<string>(() => {
    void deps.rawDataVersion.value;
    const id = effectiveRowSingerId(deps.currentRawRow());
    if (id !== null) return 'local:' + id;
    const role = deps.activeRow.value?.role ?? '';
    return deps.timbreNameOptions.value.includes(role) ? role : (deps.timbreNameOptions.value[0] ?? '');
  });

  function selectSuperCharmTimbre(index: number) {
    deps.timbrePanel.value.selected = index;
    if (singerId.value !== -1) {
      singerId.value = -1;
      deps.clearExport();
    }
  }

  function selectLocalSinger(id: number) {
    if (singerId.value === id) return;
    singerId.value = id;
    deps.clearExport();
  }

  async function discoverSingers() {
    try {
      const response = await fetch('/api/singers');
      if (!response.ok) return;
      const list = await response.json();
      if (Array.isArray(list)) localSingers.value = list;
    } catch {
      // A static or older deployment can still use the default engine.
    }
  }

  return {
    localSingers,
    singerId,
    diffSettings,
    localSlots,
    rowSingers,
    selectedSinger,
    effectiveRowSingerId,
    rowUsesLocalSinger,
    copyRowSinger,
    slotValue,
    activeRowUsesLocalSinger,
    roleSelectValue,
    selectSuperCharmTimbre,
    selectLocalSinger,
    discoverSingers,
    discoverDiffSettings,
    updateDiffSetting,
    onDiffSettingChange,
  };
}
