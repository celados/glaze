import { colors, font } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

// Geometry shared with the removed FF reference app's fixture.tsx: a stage with the
// theme background and the captured region at an integer offset, so text lands
// on the same pixel grid as the reference.
export const fluidFixtureStyles = stylex.create({
	root: {
		backgroundColor: colors.background,
		scrollbarGutter: 'stable',
		scrollbarWidth: 'thin',
	},
	stage: {
		position: 'fixed',
		inset: 0,
		backgroundColor: colors.background,
		color: colors.foreground,
		colorScheme: colors.scheme,
		fontFamily: font.sans,
		lineHeight: 1.5,
	},
	inline: {
		position: 'relative',
		minHeight: 360,
		width: '100%',
		backgroundColor: colors.background,
		color: colors.foreground,
		colorScheme: colors.scheme,
		fontFamily: font.sans,
		lineHeight: 1.5,
		borderRadius: 12,
		overflow: 'auto',
	},
	region: {
		position: 'absolute',
		left: 40,
		top: 40,
		padding: 24,
	},
	column: { display: 'flex', flexDirection: 'column', gap: 16 },
	row: { display: 'flex', gap: 12, alignItems: 'center' },
	switches: { display: 'flex', flexDirection: 'column', width: 240 },
	dropdown: { width: 312, height: 280 },
	dropdownSearch: { width: 312, height: 440 },
	select: { width: 312, height: 300 },
	combobox: { width: 312, height: 380 },
	// The command menu's inline panel: a bordered card the menu fills, capped so
	// the rows scroll (the reference fixture states the same box).
	commandPanel: {
		width: 520,
		maxHeight: 360,
		overflow: 'hidden',
		borderRadius: 12,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		backgroundColor: colors.card,
	},
	dialogStack: { display: 'flex', flexDirection: 'column', gap: 16 },
	dialogContainer: {
		position: 'relative',
		overflow: 'hidden',
		width: 480,
		height: 320,
		borderRadius: 12,
		boxShadow: '0 0 0 1px ' + colors.border,
	},
	drawerNav: { display: 'flex', flexDirection: 'column', gap: 4 },
	unmount: { position: 'absolute', right: 16, bottom: 16 },
	sliders: {
		display: 'flex',
		flexDirection: 'column',
		gap: 24,
		width: 320,
		paddingTop: 8,
	},
	// Room around the triggers so every tooltip stays inside the capture.
	tooltips: {
		display: 'grid',
		gridTemplateColumns: 'repeat(2, 120px)',
		columnGap: 160,
		rowGap: 96,
		paddingBlock: 56,
		paddingInline: 160,
	},
	follow: {
		display: 'block',
		width: 360,
		height: 44,
		boxSizing: 'border-box',
		borderWidth: 1,
		borderStyle: 'dashed',
		borderColor: 'currentColor',
		borderRadius: 8,
		paddingInline: 12,
		lineHeight: '42px',
		fontSize: 13,
	},
	followStage: { paddingBlock: 56, paddingInline: 40 },
})
