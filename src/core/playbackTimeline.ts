type TimedRow = { startSeconds: number; endSeconds: number };

// Keep one window of row positions. Rebuild only across a start/end boundary,
// including backwards seeks. Positions preserve score order even for overlaps.
export function createPlaybackTimeline(rows: TimedRow[]) {
  const spans = rows.map(({ startSeconds, endSeconds }) => [startSeconds, endSeconds]);
  let start = Infinity;
  let end = -Infinity;
  let positions: number[] = [];
  return (time: number): readonly number[] => {
    if (time >= start && time < end) return positions;
    positions = [];
    start = -Infinity;
    end = Infinity;
    for (let i = 0; i < spans.length; i++) {
      const [from, to] = spans[i];
      if (!(to > from)) continue;
      if (time < from) end = Math.min(end, from);
      else if (time >= to) start = Math.max(start, to);
      else {
        positions.push(i);
        start = Math.max(start, from);
        end = Math.min(end, to);
      }
    }
    return positions;
  };
}
