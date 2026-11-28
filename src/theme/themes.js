import { Colors as BaseColors, Gradients as BaseGradients } from './colors.js';

const makeTheme = ({ id, name, description, isDark = true, colors, gradients }) => {
  const palette = { ...BaseColors, ...colors };
  return {
    id,
    name,
    description,
    isDark,
    colors: {
      ...palette,
      tabActive: palette.primary,
      progressBar: palette.primary,
    },
    gradients: {
      ...BaseGradients,
      main: [palette.primaryDark, palette.primaryLight],
      dark: [palette.background, palette.surface],
      player: [palette.background, palette.surfaceHighlight, palette.primaryDark],
      ...gradients,
    },
  };
};

export const THEMES = [
  makeTheme({
    id: 'purple',
    name: 'Gece Moru',
    description: 'Müzifay’ın klasik görünümü',
    colors: {},
  }),
  makeTheme({
    id: 'ocean',
    name: 'Derin Okyanus',
    description: 'Lacivert ve turkuaz',
    colors: {
      background: '#08131F', surface: '#102234', surfaceHighlight: '#17344B',
      textPrimary: '#F0F9FF', textSecondary: '#A5BED0', textMuted: '#6F8CA1',
      primary: '#22D3EE', primaryDark: '#0E7490', primaryLight: '#67E8F9',
      card: '#0D1D2C', divider: '#1D3A4D', tabInactive: '#6F8CA1',
      playerBackground: '#0D1D2C', progressBarBackground: '#29485A',
    },
  }),
  makeTheme({
    id: 'emerald',
    name: 'Zümrüt',
    description: 'Doğal ve dingin',
    colors: {
      background: '#071B17', surface: '#0E2A24', surfaceHighlight: '#164137',
      textPrimary: '#ECFDF5', textSecondary: '#A7C9BC', textMuted: '#6D9988',
      primary: '#34D399', primaryDark: '#047857', primaryLight: '#6EE7B7',
      card: '#0B241E', divider: '#1B4539', tabInactive: '#6D9988',
      playerBackground: '#0B241E', progressBarBackground: '#285547',
    },
  }),
  makeTheme({
    id: 'sunset',
    name: 'Gün Batımı',
    description: 'Mercan ve turuncu',
    colors: {
      background: '#1D0E12', surface: '#2D171B', surfaceHighlight: '#492126',
      textPrimary: '#FFF7ED', textSecondary: '#D6B4AE', textMuted: '#A57D78',
      primary: '#FB7185', primaryDark: '#C2410C', primaryLight: '#FDA4AF',
      card: '#281419', divider: '#51272C', tabInactive: '#A57D78',
      playerBackground: '#281419', progressBarBackground: '#5C3134',
    },
    gradients: { main: ['#EA580C', '#FB7185'], purple: ['#F97316', '#F43F5E'] },
  }),
  makeTheme({
    id: 'rose',
    name: 'Gül Bahçesi',
    description: 'Yumuşak pembe vurgular',
    colors: {
      background: '#190B14', surface: '#291323', surfaceHighlight: '#421D38',
      textPrimary: '#FDF2F8', textSecondary: '#D4AFC7', textMuted: '#9C718C',
      primary: '#F472B6', primaryDark: '#BE185D', primaryLight: '#F9A8D4',
      card: '#24101E', divider: '#4A2440', tabInactive: '#9C718C',
      playerBackground: '#24101E', progressBarBackground: '#58304C',
    },
  }),
  makeTheme({
    id: 'amoled',
    name: 'AMOLED Altın',
    description: 'Saf koyu arka plan, altın vurgu',
    colors: {
      background: '#050507', surface: '#111114', surfaceHighlight: '#222228',
      textPrimary: '#FAFAFA', textSecondary: '#B9B9C2', textMuted: '#777782',
      primary: '#FACC15', primaryDark: '#A16207', primaryLight: '#FDE047',
      card: '#0D0D10', divider: '#292931', tabInactive: '#777782',
      playerBackground: '#0D0D10', progressBarBackground: '#393932',
    },
    gradients: { dark: ['#050507', '#111114'], player: ['#050507', '#171711', '#3A3008'] },
  }),
  makeTheme({
    id: 'light',
    name: 'Aydınlık',
    description: 'Ferah ve yüksek kontrast',
    isDark: false,
    colors: {
      background: '#F6F4FA', surface: '#FCFBFE', surfaceHighlight: '#E9E3F3',
      textPrimary: '#211A2D', textSecondary: '#574E65', textMuted: '#7D7488',
      primary: '#7C3AED', primaryDark: '#5B21B6', primaryLight: '#6D28D9',
      gradientStart: '#7C3AED', gradientEnd: '#A78BFA',
      card: '#FCFBFE', divider: '#DED7E8', tabInactive: '#7D7488',
      playerBackground: '#FCFBFE', progressBarBackground: '#D8CCE9',
      overlay: 'rgba(25, 18, 35, 0.55)',
    },
    gradients: { dark: ['#F6F4FA', '#EEE9F5'], player: ['#F6F4FA', '#E9E1F3', '#D8C6EF'] },
  }),
  makeTheme({
    id: 'sky',
    name: 'Gökyüzü',
    description: 'Açık mavi ve sakin',
    isDark: false,
    colors: {
      background: '#F1F7FB', surface: '#FAFDFE', surfaceHighlight: '#DCECF5',
      textPrimary: '#122A3A', textSecondary: '#476476', textMuted: '#728B9A',
      primary: '#0284C7', primaryDark: '#075985', primaryLight: '#0369A1',
      card: '#FAFDFE', divider: '#D3E5EF', tabInactive: '#728B9A',
      playerBackground: '#FAFDFE', progressBarBackground: '#C6DFEC',
      overlay: 'rgba(12, 35, 50, 0.55)',
    },
    gradients: { dark: ['#F1F7FB', '#E4F0F7'], player: ['#F1F7FB', '#DCECF5', '#B9DCEC'] },
  }),
];

export const DEFAULT_THEME = THEMES[0];
export const getTheme = (themeId) => THEMES.find((item) => item.id === themeId) || DEFAULT_THEME;
