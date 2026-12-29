import { colors, font, layer, shape } from '@celados/glaze/tokens.stylex'
import { danger, success } from '@celados/glaze/tokens/status.stylex'
import * as stylex from '@stylexjs/stylex'

export const metricCardStyles = stylex.create({
	card: {
		display: 'flex',
		flexDirection: 'column',
		gap: 8,
		minWidth: 0,
		borderRadius: shape.panel,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		backgroundColor: layer.raised,
		padding: 16,
		fontFamily: font.sans,
		color: colors.foreground,
	},
	header: {
		display: 'flex',
		alignItems: 'baseline',
		justifyContent: 'space-between',
		gap: 8,
		fontSize: 12,
		lineHeight: '16px',
		color: colors.mutedForeground,
	},
	period: {
		fontVariantNumeric: 'tabular-nums',
	},
	valueRow: {
		display: 'flex',
		alignItems: 'baseline',
		gap: 8,
	},
	value: {
		fontSize: 24,
		lineHeight: '32px',
		fontWeight: 600,
		letterSpacing: '-0.02em',
		fontVariantNumeric: 'tabular-nums',
		color: colors.foreground,
	},
	delta: {
		fontSize: 12,
		lineHeight: '16px',
		fontWeight: 500,
		fontVariantNumeric: 'tabular-nums',
	},
	deltaPositive: {
		color: success.text,
	},
	deltaNegative: {
		color: danger.text,
	},
})
