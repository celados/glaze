import { colors, font } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
export const bouncyAccordionStyles = stylex.create({
	icon: { width: 16, height: 16 },
	accordion: { width: '100%', lineHeight: 1.5 },
	accordionItem: {
		overflow: 'hidden',
		backgroundColor: colors.card,
		color: colors.cardForeground,
	},
	disabled: { opacity: 0.5 },
	// UI SDK's AccordionHeader is an h3: it holds the trigger and nothing else.
	accordionHeader: { margin: 0, font: 'inherit' },
	accordionTrigger: {
		display: 'flex',
		minHeight: 54,
		width: '100%',
		alignItems: 'center',
		gap: 16,
		paddingInline: 20,
		textAlign: 'left',
		// oxlint-disable-next-line glaze-stylex/focus-outline -- the focused row tints instead (backgroundColor :focus-visible)
		outline: 'none',
		backgroundColor: {
			default: 'transparent',
			':focus-visible': `color-mix(in oklch, ${colors.muted} 25%, transparent)`,
		},
	},
	accordionIcon: {
		display: 'grid',
		width: 28,
		height: 28,
		flexShrink: 0,
		placeItems: 'center',
		color: colors.mutedForeground,
	},
	accordionTitle: {
		minWidth: 0,
		flex: 1,
		overflow: 'hidden',
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
		fontSize: 15,
		fontVariationSettings: font.semibold,
		color: colors.foreground,
	},
	chevron: {
		display: 'grid',
		width: 24,
		height: 24,
		flexShrink: 0,
		placeItems: 'center',
		color: colors.mutedForeground,
	},
	accordionContent: { overflow: 'hidden' },
	accordionInner: { paddingInline: 20, paddingBottom: 20 },
	accordionDescription: {
		fontSize: 15,
		lineHeight: '24px',
		color: colors.mutedForeground,
	},
})
