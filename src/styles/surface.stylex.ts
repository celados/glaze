import * as stylex from '@stylexjs/stylex'

import { shadows, surfaces } from './tokens.stylex'

// FF `surfaceClasses(level, shadowLevel)` as literal lookups: a raised part
// whose level is known in JS (a dialog on substrate + 4) picks its background
// and shadow here, while `surfaceScope[level]` re-points `layer` for what it
// contains.
export const surfaceBg = stylex.create({
	l1: { backgroundColor: surfaces.surface1 },
	l2: { backgroundColor: surfaces.surface2 },
	l3: { backgroundColor: surfaces.surface3 },
	l4: { backgroundColor: surfaces.surface4 },
	l5: { backgroundColor: surfaces.surface5 },
	l6: { backgroundColor: surfaces.surface6 },
	l7: { backgroundColor: surfaces.surface7 },
	l8: { backgroundColor: surfaces.surface8 },
})

export const surfaceShadow = stylex.create({
	l1: { boxShadow: shadows.shadow1 },
	l2: { boxShadow: shadows.shadow2 },
	l3: { boxShadow: shadows.shadow3 },
	l4: { boxShadow: shadows.shadow4 },
	l5: { boxShadow: shadows.shadow5 },
	l6: { boxShadow: shadows.shadow6 },
	l7: { boxShadow: shadows.shadow7 },
	l8: { boxShadow: shadows.shadow8 },
})
