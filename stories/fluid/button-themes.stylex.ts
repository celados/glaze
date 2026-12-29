import * as stylex from '@stylexjs/stylex'

import { brand } from '../../src/styles/tokens.stylex'

// An application brand that the primary action follows:
// `brand.primary` and its foreground; the other brand roles keep FF's values.
export const appBrand = stylex.createTheme(brand, {
	accent: '#6B97FF',
	accentForeground: '#FFFFFF',
	controlOn: brand.accent,
	controlOnHover: `color-mix(in oklab, ${brand.accent}, black 8%)`,
	focusRing: brand.accent,
	primary: '#4F46E5',
	primaryForeground: '#FFFFFF',
})
