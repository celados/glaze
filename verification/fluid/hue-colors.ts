import type { Color } from '../../src/styles/color'

import * as cyan from '../../src/styles/brands/cyan.stylex'
import * as indigo from '../../src/styles/brands/indigo.stylex'
import * as jade from '../../src/styles/brands/jade.stylex'
import * as lime from '../../src/styles/brands/lime.stylex'
import * as orange from '../../src/styles/brands/orange.stylex'
import * as pink from '../../src/styles/brands/pink.stylex'
import * as plum from '../../src/styles/brands/plum.stylex'
import * as purple from '../../src/styles/brands/purple.stylex'
import * as rose from '../../src/styles/brands/rose.stylex'
import * as sky from '../../src/styles/brands/sky.stylex'
import * as teal from '../../src/styles/brands/teal.stylex'
import * as violet from '../../src/styles/brands/violet.stylex'
import * as yellow from '../../src/styles/brands/yellow.stylex'

// FF's Badge named its tints by Tailwind hue (verification/fluid/fixture-data-
// content.ts keeps that list for the reference side). Glaze's `color` is a
// status, 'gray' or a brand bundle, so the stories and fixtures that walk FF's
// hue names map each to its nearest of those: the four statuses where FF's hex
// is a status color, the Radix accent of the same hue otherwise (system
// variants, which follow the page's `color-scheme`).
const byName = {
	gray: 'gray',
	red: 'danger',
	orange: orange.system,
	amber: 'warning',
	yellow: yellow.system,
	lime: lime.system,
	green: 'success',
	emerald: jade.system,
	teal: teal.system,
	cyan: cyan.system,
	blue: 'info',
	indigo: indigo.system,
	violet: violet.system,
	purple: purple.system,
	fuchsia: plum.system,
	pink: pink.system,
	rose: rose.system,
	sky: sky.system,
} as const satisfies Record<string, Color>

export type HueName = keyof typeof byName

export const hueColor = (name: HueName): Color => byName[name]
