import * as stylex from '@stylexjs/stylex'

import { brand, colors, font, motion, shape, size } from './tokens.stylex'

const canHover = '@media (hover: hover) and (pointer: fine)'

// TagsInput and MultiSelect differ in behavior, but selected values share one visual primitive.
export const tagStyles = stylex.create({
	chip: {
		display: 'inline-flex',
		height: 28,
		maxWidth: '100%',
		alignItems: 'center',
		gap: 4,
		borderRadius: shape.item,
		backgroundColor: colors.muted,
		paddingInline: 8,
		fontSize: size.caption,
		lineHeight: '16px',
		fontVariationSettings: font.normal,
		color: colors.foreground,
	},
	remove: {
		marginRight: -4,
		display: 'grid',
		width: 20,
		height: 20,
		flexShrink: 0,
		placeItems: 'center',
		borderRadius: shape.small,
		color: {
			default: colors.mutedForeground,
			':hover': { default: null, [canHover]: colors.foreground },
		},
		outlineStyle: 'none',
		transitionProperty: 'color, background-color',
		transitionDuration: motion.colorFade,
		backgroundColor: {
			default: 'transparent',
			':hover': {
				default: null,
				[canHover]: `color-mix(in oklab, ${colors.foreground} 10%, transparent)`,
			},
		},
		boxShadow: {
			default: 'none',
			':focus-visible': `0 0 0 2px ${brand.focusRing}`,
		},
	},
})
