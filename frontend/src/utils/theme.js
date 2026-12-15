import { SPACE_CATEGORIES } from './constants';

export const THEMES = {
  [SPACE_CATEGORIES.COWORKING]: {
    name: 'coworking',
    pageBg: '#f8fafc',
    cardBg: '#ffffff',
    cardBorder: '#e2e8f0',
    accent: '#2563eb',
    accentSoft: '#eff6ff',
    accentText: '#1d4ed8',
    headingColor: '#0f172a',
    mutedColor: '#64748b',
    badgeBg: '#f1f5f9',
    badgeText: '#334155',
    heroGradient: 'linear-gradient(135deg, #f8fafc 0%, #eff6ff 100%)',
    buttonBg: '#0f172a',
    buttonText: '#ffffff',
  },
  [SPACE_CATEGORIES.FUNCTION_HALL]: {
    name: 'function-hall',
    pageBg: '#fffbeb',
    cardBg: '#ffffff',
    cardBorder: '#fde68a',
    accent: '#db2777',
    accentSoft: '#fdf2f8',
    accentText: '#be185d',
    headingColor: '#4c0519',
    mutedColor: '#78350f',
    badgeBg: '#fef3c7',
    badgeText: '#b45309',
    heroGradient: 'linear-gradient(135deg, #fff7ed 0%, #fdf2f8 50%, #faf5ff 100%)',
    buttonBg: 'linear-gradient(90deg, #db2777 0%, #ea580c 100%)',
    buttonText: '#ffffff',
  },
  ALL: {
    name: 'neutral',
    pageBg: '#f8fafc',
    cardBg: '#ffffff',
    cardBorder: '#e2e8f0',
    accent: '#2563eb',
    accentSoft: '#eff6ff',
    accentText: '#1d4ed8',
    headingColor: '#0f172a',
    mutedColor: '#475569',
    badgeBg: '#f1f5f9',
    badgeText: '#334155',
    heroGradient: 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)',
    buttonBg: '#2563eb',
    buttonText: '#ffffff',
  },
};

export function getThemeForCategory(category) {
  if (category === SPACE_CATEGORIES.COWORKING) return THEMES[SPACE_CATEGORIES.COWORKING];
  if (category === SPACE_CATEGORIES.FUNCTION_HALL) return THEMES[SPACE_CATEGORIES.FUNCTION_HALL];
  return THEMES.ALL;
}
