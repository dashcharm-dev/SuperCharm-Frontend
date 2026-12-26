export const MAX_PROJECT_HISTORY = 30;

export function normalizeProjectJson(json: string): string {
  return json
    .replace(/"最后编辑时间"\s*:\s*-?\d+(?:\.\d+)?/g, '"最后编辑时间": 0')
    .replace(/"标记"\s*:\s*\[[\s\S]*?\]/g, '"标记": []')
    .replace(/"注释"\s*:\s*"(?:\\.|[^"\\])*"/g, '"注释": ""');
}

export class ProjectHistory {
  private entries: string[] = [];
  private index = -1;

  reset(project: unknown): void {
    this.entries = [JSON.stringify(project)];
    this.index = 0;
  }

  push(project: unknown): void {
    const json = JSON.stringify(project);
    if (this.index >= 0) {
      const current = this.entries[this.index];
      if (normalizeProjectJson(current) === normalizeProjectJson(json)) {
        this.entries[this.index] = json;
        return;
      }
    }
    this.entries.length = this.index + 1;
    this.entries.push(json);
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
    return JSON.parse(this.entries[this.index]) as unknown;
  }

  redo(): unknown | null {
    if (!this.canRedo) return null;
    this.index += 1;
    return JSON.parse(this.entries[this.index]) as unknown;
  }
}
