import { createDefaultTimbre } from './defaultTimbre';
import { isDict } from './dsc';

type Project = Record<string, unknown>;

function canAddTone(project: Project) {
  const tones = project.音色;
  return tones == null || (Array.isArray(tones) && tones.length === 0);
}

// Keep the legacy interpreter's diagnostics intact. Only group its two known
// fallback messages, and leave unrelated backend warnings in their original order.
export function importTips(
  warnings: string[],
  project: Project,
  usesExternalSinger: (row: Project) => boolean,
) {
  const missing = new Set<number>();
  const incomplete = new Set<number>();
  const other: string[] = [];
  for (const warning of warnings) {
    const match = /^row (\d+): (no tone|tone ".*" has no 音色 curves), using fallback(?: timbre)?$/.exec(warning);
    const index = match ? Number(match[1]) : -1;
    const row = Array.isArray(project.声乐曲) ? project.声乐曲[index] : null;
    if (!match || !isDict(row)) {
      other.push(warning);
      continue;
    }
    if (usesExternalSinger(row) || row.纯音乐 === true) continue;
    (match[2] === 'no tone' ? missing : incomplete).add(index);
  }
  return { missing, incomplete, other, canAdd: missing.size > 0 && canAddTone(project) };
}

export function addDefaultTone(project: Project, indices: ReadonlySet<number>) {
  if (!canAddTone(project) || !Array.isArray(project.声乐曲) || !indices.size) return false;
  const tone = createDefaultTimbre();
  project.音色 = [tone];
  for (const index of indices) {
    const row = project.声乐曲[index];
    if (!isDict(row) || row.纯音乐 === true) continue;
    const roles = row.角色 ?? [];
    if (!Array.isArray(roles) || String(roles[0] ?? '').trim()) continue;
    const filled = [...roles];
    while (filled.length < 5) filled.push('');
    filled[0] = tone.名称;
    row.角色 = filled;
  }
  return true;
}
