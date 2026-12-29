import { colors, font, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

// Glaze-only cases of the fluid fixture for the overlay primitives FF has no
// component for (context menu, popover, spinner, anchored tooltip).
export const fluidFixtureOverlayStyles = stylex.create({
	contextArea: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		width: 360,
		height: 200,
		borderRadius: 12,
		borderWidth: 1,
		borderStyle: 'dashed',
		borderColor: colors.border,
		backgroundColor: 'transparent',
		color: colors.mutedForeground,
		fontFamily: font.sans,
		fontSize: size.text,
		cursor: 'context-menu',
		outline: {
			default: 'none',
			':focus-visible': `1px solid ${colors.foreground}`,
		},
		outlineOffset: 2,
	},
	stack: { display: 'flex', flexDirection: 'column', gap: 16 },
	popoverStage: { width: 420, height: 320 },
	// Room above the trigger for a panel that opens upward.
	popoverStageTop: { display: 'flex', alignItems: 'flex-end' },
	popoverActions: { display: 'flex', gap: 8, marginTop: 8 },
	spinners: { display: 'flex', gap: 24, alignItems: 'center' },
	muted: { color: colors.mutedForeground },
	chart: {
		position: 'relative',
		display: 'flex',
		alignItems: 'flex-end',
		gap: 8,
		width: 360,
		height: 160,
		paddingInline: 8,
		borderBottomWidth: 1,
		borderBottomStyle: 'solid',
		borderBottomColor: colors.border,
	},
	bar: {
		flexGrow: 1,
		flexBasis: 0,
		borderRadius: 4,
		backgroundColor: colors.mutedForeground,
		opacity: { default: 0.35, ':focus-visible': 0.8, ':hover': 0.8 },
		outline: 'none',
	},
	barHeight: (percent: number) => ({ height: `${percent}%` }),
	plot: {
		position: 'relative',
		width: 360,
		height: 120,
		borderRadius: 8,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		cursor: 'crosshair',
	},
	richBody: { display: 'grid', gap: 2 },
	figure: { fontFamily: font.mono, fontVariationSettings: font.semibold },
})
