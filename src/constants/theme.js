// PAGEORIA design tokens — "Warm Editorial Sanctuary" with switchable themes.
import { Platform, StyleSheet } from 'react-native';

const base = {
  white: '#FFFFFF',
  onGold: '#3A2D12', // ink used on gold fills
  star: '#D4A017',
};

export const palettes = {
  // Default light theme
  sage: {
    ...base,
    isDark: false,
    background: '#FAF6F0', surface: '#FFFCF8', surfaceTint: '#E8EFE7', parchment: '#F5EEE5',
    primary: '#627C68', primaryText: '#4E6958', primarySoft: '#748D7A',
    sage: '#94A891', olive: '#A8B49A', gold: '#E8CB9B', ochre: '#9B775B', terracotta: '#B97979', complete: '#63876A',
    text: '#493A33', textSoft: '#796E66', textFaint: '#9B9086',
    border: '#EAE0D6', borderStrong: '#DCCFC1',
    danger: '#A84844', dangerSoft: '#FAE8E5', dangerBorder: '#E7B9B5', goldSoft: '#F8EDDB', overlay: 'rgba(53,41,34,0.46)',
    softBg: '#F5EEE8', parchmentAlt: '#F3ECE4', segmentBg: '#EFE8E1', roseSoft: '#F6E5E7', roseInk: '#95616A',
    greenSoft: '#E6F0E5', goldInk: '#866442', holdBg: '#F5E8E5', holdFg: '#945D55', plainBg: '#F1EBE5',
    lavender: '#EAE4F4', lavenderInk: '#75668C',
  },
  // Warm sepia reading theme
  parchment: {
    ...base,
    isDark: false,
    background: '#F3E9D6', surface: '#FBF5E6', surfaceTint: '#EADFC6', parchment: '#F7EDD8',
    primary: '#6B4F3A', primaryText: '#5A3F2C', primarySoft: '#8A6A4F',
    sage: '#A58B6A', olive: '#B7A47A', gold: '#D2A24A', ochre: '#9A6B2F', terracotta: '#B5523F', complete: '#5E7A44',
    text: '#3B2F25', textSoft: '#6B5B4B', textFaint: '#9A8A78',
    border: '#E2D3B8', borderStrong: '#D2C0A0',
    danger: '#A52A1F', dangerSoft: '#F5DDD3', dangerBorder: '#DDB3A3', goldSoft: '#F3E3BC', overlay: 'rgba(59, 47, 37, 0.5)',
    softBg: '#EFE4CC', parchmentAlt: '#F0E4CB', segmentBg: '#E8DCC0', roseSoft: '#F1D9CF', roseInk: '#8A3F2F',
    greenSoft: '#DCE5C8', goldInk: '#7A5418', holdBg: '#EEDACF', holdFg: '#8A4A3A', plainBg: '#EADFC6',
  },
  // Dark reading theme
  midnight: {
    ...base,
    isDark: true,
    background: '#211F20', surface: '#2C2829', surfaceTint: '#343B35', parchment: '#302B2B',
    primary: '#6D8975', primaryText: '#B5CCB3', primarySoft: '#9FB7A3',
    sage: '#9BB49B', olive: '#B4BDA7', gold: '#D6B988', ochre: '#D8B698', terracotta: '#D69A9E', complete: '#94B9A0',
    text: '#EEE3D5', textSoft: '#C5B7AB', textFaint: '#9F9289',
    border: '#49403C', borderStrong: '#61534C',
    danger: '#E8A4A0', dangerSoft: '#4A3031', dangerBorder: '#7E4A49', goldSoft: '#44382E', overlay: 'rgba(16,13,13,0.70)',
    softBg: '#363032', parchmentAlt: '#332E2D', segmentBg: '#3C3634', roseSoft: '#49343C', roseInk: '#E9B0BC',
    greenSoft: '#354239', goldInk: '#E4C79E', holdBg: '#493432', holdFg: '#E2ACA4', plainBg: '#383335',
    lavender: '#40384E', lavenderInk: '#C9BAE6',
  },
};

export const THEME_OPTIONS = ['system', 'sage', 'parchment', 'midnight'];

// `colors` is mutated in place when the theme changes, so every file can keep importing it.
export const colors = { ...palettes.sage };

let themeVersion = 0;
export function applyTheme(name) {
  Object.assign(colors, palettes[name] || palettes.sage);
  themeVersion += 1;
}

// Like StyleSheet.create, but re-evaluated whenever the theme changes.
export function themedStyles(factory) {
  let cache = null;
  let version = -1;
  const resolve = () => {
    if (version !== themeVersion) {
      cache = StyleSheet.create(factory());
      version = themeVersion;
    }
    return cache;
  };
  return new Proxy({}, { get: (_, key) => resolve()[key] });
}

export const fonts = {
  serif: 'PlayfairDisplay_600SemiBold',
  serifMedium: 'PlayfairDisplay_500Medium',
  serifRegular: 'PlayfairDisplay_400Regular',
  serifBold: 'PlayfairDisplay_700Bold',
  serifItalic: 'PlayfairDisplay_400Regular_Italic',
  serifItalicMedium: 'PlayfairDisplay_500Medium_Italic',
  sans: 'PlusJakartaSans_400Regular',
  sansMedium: 'PlusJakartaSans_500Medium',
  sansSemi: 'PlusJakartaSans_600SemiBold',
  sansBold: 'PlusJakartaSans_700Bold',
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, gutter: 20 };

export const radius = { sm: 6, md: 10, lg: 16, xl: 24, pill: 999 };

const shadowColor = '#000000';

export const shadows = {
  card: Platform.select({
    ios: { shadowColor, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.07, shadowRadius: 8 },
    android: { elevation: 2 },
    default: {},
  }),
  lifted: Platform.select({
    ios: { shadowColor, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.12, shadowRadius: 16 },
    android: { elevation: 6 },
    default: {},
  }),
};

// Typography presets. Getters keep them in sync with the active theme.
export const type = {
  get display() { return { fontFamily: fonts.serif, fontSize: 30, lineHeight: 39, color: colors.text, letterSpacing: -0.3 }; },
  get h1() { return { fontFamily: fonts.serif, fontSize: 26, lineHeight: 35, color: colors.text, letterSpacing: -0.2 }; },
  get h2() { return { fontFamily: fonts.serif, fontSize: 21, lineHeight: 30, color: colors.text }; },
  get h3() { return { fontFamily: fonts.serif, fontSize: 18, lineHeight: 27, color: colors.text }; },
  get title() { return { fontFamily: fonts.sansSemi, fontSize: 16, lineHeight: 24, color: colors.text }; },
  get body() { return { fontFamily: fonts.sans, fontSize: 14.5, lineHeight: 23, color: colors.text }; },
  get bodySoft() { return { fontFamily: fonts.sans, fontSize: 14, lineHeight: 22, color: colors.textSoft }; },
  get small() { return { fontFamily: fonts.sans, fontSize: 12.5, lineHeight: 19, color: colors.textSoft }; },
  get label() {
    return { fontFamily: fonts.sansBold, fontSize: 11, lineHeight: 16, letterSpacing: 0.9, textTransform: 'uppercase', color: colors.textSoft };
  },
  get quote() { return { fontFamily: fonts.serifItalic, fontSize: 16, lineHeight: 27, color: colors.text }; },
};

// Book-cloth cover palettes used for generated placeholder covers
export const coverPalettes = [
  { bg: '#3E5C4B', ink: '#E9D9A6', accent: '#C9A961' }, // forest cloth
  { bg: '#2F4A63', ink: '#F0E3B8', accent: '#D6B86A' }, // midnight blue
  { bg: '#7A3B3B', ink: '#F5E3C4', accent: '#D9B26F' }, // burgundy
  { bg: '#B7773A', ink: '#FFF3D6', accent: '#F3D58E' }, // ochre leather
  { bg: '#2F6A6B', ink: '#EFE6C3', accent: '#D9C27A' }, // teal
  { bg: '#B4573F', ink: '#FBEBD0', accent: '#F0CE93' }, // terracotta
  { bg: '#5B3F63', ink: '#F2E4C8', accent: '#D9B87A' }, // plum
  { bg: '#4A525A', ink: '#EDE6D0', accent: '#C9B27A' }, // slate
];
