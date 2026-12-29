import * as stylex from '@stylexjs/stylex'

import { colors, shape } from './tokens.stylex'

// The look of the public fluid hover (`@celados/glaze/stylex/fluid-hover`): the
// one highlight Glaze's own lists glide (Listbox, Menu), on the
// same tint, so an app-owned list matches. The fill is FF's neutral
// `colors.hover`, which resolves against the surface the list sits on; a
// brand marks state, it never fills a row.
const tailwindEase = 'cubic-bezier(0.4, 0, 0.2, 1)'

export const fluidHoverStyles = stylex.create({
	// The rows' offset parent: the highlight is absolutely positioned in it.
	list: { position: 'relative' },
	// Rows ride above the highlight, which is inserted before them.
	item: { position: 'relative', zIndex: 10 },
	highlight: {
		pointerEvents: 'none',
		position: 'absolute',
		left: 0,
		top: 0,
		backgroundColor: colors.hover,
		borderRadius: shape.item,
		transitionProperty: 'background-color',
		transitionDuration: '80ms',
		transitionTimingFunction: tailwindEase,
	},
})
