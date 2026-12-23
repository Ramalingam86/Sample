// ToolShare design system: modern green and white neighbourhood palette.
export const colors = {
  background: '#F6FAF7',
  card: '#FFFFFF',
  primaryGreen: '#1B7F4B',
  secondaryGreen: '#E4F3EA',
  text: '#163024',
  mutedText: '#6B8276',
  successGreen: '#15803D',
  warningOrange: '#D97706',
  dangerRed: '#DC2626',
  border: '#DCE9E1',
  inputBackground: '#F9FCFA',
  white: '#FFFFFF',
  overlay: 'rgba(16, 40, 28, 0.45)',
  softGreen: '#F0F8F3',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

export const borderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  pill: 999,
};

export const fontSizes = {
  xs: 11,
  sm: 13,
  md: 15,
  lg: 18,
  xl: 22,
  xxl: 28,
  hero: 40,
};

export const shadows = {
  card: {
    shadowColor: '#163024',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  button: {
    shadowColor: '#1B7F4B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 8,
    elevation: 4,
  },
  fab: {
    shadowColor: '#163024',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 6,
  },
};

export const theme = {
  colors,
  spacing,
  borderRadius,
  fontSizes,
  shadows,
};

export default theme;
