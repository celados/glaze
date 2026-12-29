import { colors, shape, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

const canHover = '@media (hover: hover) and (pointer: fine)'

export const streamingResponseStyles = stylex.create({
	footer: { marginTop: 12 },
	feedback: { display: 'flex', alignItems: 'center', gap: 2 },
	sourceButton: {
		fontSize: size.caption,
		lineHeight: '16px',
		'--response-chevron-color': {
			default: `color-mix(in oklab, ${colors.mutedForeground} 50%, transparent)`,
			':hover': { default: null, [canHover]: colors.mutedForeground },
		},
	},
	chevron: { display: 'inline-flex', color: 'var(--response-chevron-color)' },
	chevronGlyph: { width: 12, height: 12 },
	sourceList: {
		marginTop: 8,
		borderRadius: shape.container,
		backgroundColor: colors.muted,
		padding: 8,
	},
})
