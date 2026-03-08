// ─────────────────────────────────────────────────────────
// SHAMA BIRD COLOR PALETTE
// Based on: Copsychus malabaricus
//   • Jet black/blue-black head & upperparts
//   • Rich chestnut-orange breast & belly
//   • White outer tail feathers
//   • Blue-black iridescent sheen
// ─────────────────────────────────────────────────────────

export const Colors = {
  // Backgrounds — warm ivory, not white
  bg:           '#FDF8F2',   // warm ivory (white tail feather)
  bgCard:       '#FFFFFF',
  bgSoft:       '#FAF4EC',   // slightly warmer
  bgTint:       '#FFF1E6',   // peach tint

  // Primary — chestnut/burnt sienna (breast color)
  primary:      '#C4541A',   // deep burnt sienna
  primaryLight: '#E06B2D',   // warm orange
  primaryPale:  '#FAEADE',   // pale peach wash

  // Secondary — teal/blue-black iridescent sheen
  teal:         '#2A7B7C',   // deep teal
  tealLight:    '#3D9B9C',
  tealPale:     '#E0F4F4',   // pale teal wash

  // Dark — charcoal (head & back color)
  charcoal:     '#1C1C1E',   // near-black
  darkBrown:    '#3D2B1F',   // deep brown
  medBrown:     '#6B4C3B',   // medium brown

  // Neutrals
  stone:        '#9B8B7E',   // warm grey
  pebble:       '#C4B5AB',   // light warm grey
  cream:        '#EDE0D4',   // warm cream border
  feather:      '#F5EDE4',   // very soft peach

  // Semantic
  success:      '#2E7D5E',
  warning:      '#D4860A',
  error:        '#C0392B',

  // Text
  textPrimary:  '#1C1C1E',
  textSecondary:'#6B4C3B',
  textMuted:    '#9B8B7E',
  textOnDark:   '#FDF8F2',
};

export const Typography = {
  // Sizes
  xs:   10,
  sm:   12,
  md:   14,
  lg:   16,
  xl:   20,
  xxl:  26,
  xxxl: 34,

  // Weights
  light:    '300',
  regular:  '400',
  medium:   '500',
  semibold: '600',
  bold:     '700',
};

export const Spacing = {
  xs:  4,
  sm:  8,
  md:  16,
  lg:  24,
  xl:  32,
  xxl: 48,
};

export const Radius = {
  sm:  8,
  md:  14,
  lg:  20,
  xl:  28,
  full: 999,
};

export const Shadow = {
  card: {
    shadowColor: '#3D2B1F',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.10,
    shadowRadius: 16,
    elevation: 6,
  },
  button: {
    shadowColor: '#C4541A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.30,
    shadowRadius: 14,
    elevation: 8,
  },
  soft: {
    shadowColor: '#3D2B1F',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
};