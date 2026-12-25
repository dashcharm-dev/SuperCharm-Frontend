interface SegmentWord {
  w: string;
}

interface Segmenter {
  doSegment(text: string): SegmentWord[];
}

interface SegmentitGlobal {
  useDefault(segment: unknown): Segmenter;
  Segment: new () => unknown;
}

let cachedSegmenter: Segmenter | null = null;

function getSegmentit(): SegmentitGlobal | null {
  const holder = globalThis as unknown as { Segmentit?: SegmentitGlobal };
  return holder.Segmentit ?? null;
}

export function resetWordSegmenter(): void {
  cachedSegmenter = null;
}

export function segmentWords(text: string): string[] {
  if (!text) return [];
  if (!cachedSegmenter) {
    const segmentit = getSegmentit();
    if (segmentit && typeof segmentit.useDefault === 'function') {
      cachedSegmenter = segmentit.useDefault(new segmentit.Segment());
    }
  }
  if (!cachedSegmenter) {
    return [text];
  }
  const words = cachedSegmenter
    .doSegment(text)
    .map((item) => String(item.w ?? ''))
    .filter((word) => word.length > 0);
  return words.join('') === text ? words : [text];
}
