import { brands, grays } from '@celados/glaze/tokens/catalog'
import { scalings } from '@celados/glaze/tokens/scaling.stylex'
import {
	pill,
	rounded,
	shapeLarge,
	shapeNone,
	shapeSmall,
	sharp,
} from '@celados/glaze/tokens/shapes.stylex'
import { compact, defaultSize } from '@celados/glaze/tokens/sizes.stylex'

import type { Settings } from '../../gateway/src/settings'

const shapes = {
	none: shapeNone,
	small: shapeSmall,
	rounded,
	large: shapeLarge,
	pill,
	sharp,
} as const
const sizes = { default: defaultSize, compact } as const

/**
 * The Glaze theme bundles for the site's settings, applied on <html> the way
 * an app applies its theme, so portaled popups inherit them. `system` uses the
 * light-dark() bundles: the OS picks the mode with no script.
 */
export function themeStyles(settings: Settings) {
	return [
		...grays[settings.gray][settings.mode],
		...brands[settings.brand][settings.mode],
		shapes[settings.shape],
		sizes[settings.size],
		...scalings[settings.scaling],
	]
}
