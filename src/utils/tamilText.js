// Tamil quotes need a font with Tamil shaping support.
// The original Unicode string is never translated or normalized.
import { Platform } from 'react-native';

export const containsTamil = (value) => /[\u0B80-\u0BFF]/u.test(String(value ?? ''));

export function quoteScriptStyle(value) {
  if (!containsTamil(value)) return null;
  // Default Android/iOS system fonts support Tamil ligatures and combining signs.
  // The custom English display font does not reliably shape Tamil glyphs.
  return {
    fontFamily: Platform.OS === 'web'
      ? 'Noto Sans Tamil, Latha, sans-serif'
      : undefined,
    fontStyle: 'normal',
    letterSpacing: 0,
    includeFontPadding: false,
  };
}
