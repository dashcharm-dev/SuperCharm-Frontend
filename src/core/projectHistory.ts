export const MAX_PROJECT_HISTORY = 30;

export function normalizeProjectJson(json: string): string {
  return json
    .replace(/"最后编辑时间"\s*:\s*-?\d+(?:\.\d+)?/g, '"最后编辑时间": 0')
    .replace(/"标记"\s*:\s*\[[\s\S]*?\]/g, '"标记": []')
    .replace(/"注释"\s*:\s*"(?:\\.|[^"\\])*"/g, '"注释": ""');
}

interface Snapshot {
  json: string;
  audio?: string;
}

// Keep immutable base64 audio outside the JSON so ordinary note edits can
// share the same string across snapshots. All editable metadata stays in JSON.
function snapshot(project: unknown): Snapshot {
  if (project && typeof project === 'object' && '全局音频' in project) {
    const lane = project.全局音频;
    if (lane && typeof lane === 'object' && '原始数据' in lane &&
        typeof lane.原始数据 === 'string' && lane.原始数据.length) {
      return {
        json: JSON.stringify({ ...project, 全局音频: { ...lane, 原始数据: null } }),
        audio: lane.原始数据,
      };
    }
  }
  return { json: JSON.stringify(project) };
}

function restore(entry: Snapshot): unknown {
  const project = JSON.parse(entry.json);
  if (entry.audio !== undefined) project.全局音频.原始数据 = entry.audio;
  return project;
}

export class ProjectHistory {
  private entries: Snapshot[] = [];
  private index = -1;

  reset(project: unknown): void {
    this.entries = [snapshot(project)];
    this.index = 0;
  }

  push(project: unknown): void {
    const next = snapshot(project);
    if (this.index >= 0) {
      const current = this.entries[this.index];
      if (current.audio === next.audio &&
          (current.json === next.json || normalizeProjectJson(current.json) === normalizeProjectJson(next.json))) {
        this.entries[this.index] = next;
        return;
      }
    }
    this.entries.length = this.index + 1;
    this.entries.push(next);
    if (this.entries.length > MAX_PROJECT_HISTORY) {
      this.entries.splice(0, this.entries.length - MAX_PROJECT_HISTORY);
    }
    this.index = this.entries.length - 1;
  }

  get canUndo(): boolean {
    return this.index > 0;
  }

  get canRedo(): boolean {
    return this.index >= 0 && this.index < this.entries.length - 1;
  }

  undo(): unknown | null {
    if (!this.canUndo) return null;
    this.index -= 1;
    return restore(this.entries[this.index]);
  }

  redo(): unknown | null {
    if (!this.canRedo) return null;
    this.index += 1;
    return restore(this.entries[this.index]);
  }
}
