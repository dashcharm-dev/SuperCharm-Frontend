declare global {
  interface Window {
    L?: (text: string) => string;
  }
}

export function t(text: string): string {
  if (typeof window !== 'undefined' && typeof window.L === 'function') {
    return window.L(text);
  }
  return text;
}
