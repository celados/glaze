import * as stylex from '@stylexjs/stylex'

import { brand, colors, shape } from './tokens.stylex'

const vertical = ':is([data-orientation="vertical"])'
const verticalGrip = ':is([data-orientation="vertical"] > *)'
const active = ':is([data-hovering], [data-dragging], :focus-visible)'
const activeGrip =
	':is([data-hovering] > *, [data-dragging] > *, :focus-visible > *)'
const forced = '@media (forced-colors: active)'
// UI SDK's `data-disabled`: the handle (or its group) is fixed in place.
const disabled = ':is([data-disabled])'
const disabledGrip = ':is([data-disabled] > *)'

export const resizableStyles = stylex.create({
	root: {
		width: '100%',
		minWidth: 0,
		minHeight: 0,
	},
	panel: {
		minWidth: 0,
		minHeight: 0,
	},
	handle: {
		position: 'relative',
		zIndex: 1,
		display: 'grid',
		placeItems: 'center',
		width: { default: 1, [vertical]: 'auto' },
		height: { default: 'auto', [vertical]: 1 },
		// Disabled (UI SDK's example: a fainter line, the default cursor): half
		// the border's ink, never the accent, and no resize cursor.
		backgroundColor: {
			default: colors.border,
			[active]: brand.accent,
			[disabled]: `color-mix(in oklab, ${colors.border} 50%, transparent)`,
			[forced]: 'GrayText',
		},
		cursor: { default: null, [disabled]: 'default' },
		outline: {
			default: 'none',
			':focus-visible': `2px solid ${brand.focusRing}`,
			[forced]: { ':focus-visible': '2px solid Highlight' },
		},
	},
	grip: {
		position: 'absolute',
		width: { default: 6, [verticalGrip]: 26 },
		height: { default: 26, [verticalGrip]: 6 },
		borderRadius: shape.round,
		outlineWidth: 1,
		outlineStyle: 'solid',
		outlineColor: {
			default: colors.mutedForeground,
			[activeGrip]: brand.accent,
			[disabledGrip]: colors.border,
			[forced]: 'GrayText',
		},
		backgroundColor: { default: colors.card, [forced]: 'Canvas' },
		pointerEvents: 'none',
	},
})
