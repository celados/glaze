import * as stylex from '@stylexjs/stylex'

import { danger } from './status.stylex'
import { colors, font, shape, size } from './tokens.stylex'

// The Fluid Functionalism ThinkingSteps (registry/radix/thinking-steps.tsx;
// `shimmer-text` and `shimmer` in app/globals.css). The disclosure (the header
// row and the nested details) is UI SDK's Collapsible; its recipes that select
// on UI SDK's attributes (trigger, label, chevron, panel) are
// `thinkingDisclosureStyles` in src/styles/collapsible.stylex.ts, beside
// Collapsible's own. Only what ThinkingSteps adds lives here. The elements
// that animate in (the step body, a source, an image) start transparent so the
// first frame never flashes; src/motion/fluid/thinking-steps.ts takes it from
// there. Preflight's `img { display: block }` and `svg { display: block }`, the
// line heights and the sans family are stated here.
const shimmer = stylex.keyframes({
	'0%': { backgroundPosition: '0% 0' },
	'100%': { backgroundPosition: '100% 0' },
})

const ink = 'light-dark(#a3a3a3, #525252)'
const bright = 'light-dark(#525252, #a3a3a3)'
export const thinkingStepsStyles = stylex.create({
	/** UI SDK's root `<div>`: a column that hugs its row. */
	disclosure: {
		position: 'relative',
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'flex-start',
		maxWidth: '100%',
		fontFamily: font.sans,
		lineHeight: 1.5,
	},
	root: { width: '100%' },
	// The header's label: an invisible semibold copy reserves the width, the
	// visible one takes the weight when open (FF's dual-layer text).
	labelGrid: { display: 'inline-grid', textAlign: 'left' },
	stack: { gridColumnStart: 1, gridRowStart: 1 },
	ghost: { visibility: 'hidden', fontVariationSettings: font.semibold },
	// The header's `meta`: muted, tabular, after the label (`text-muted-foreground`
	// `tabular-nums`, the row's text size).
	meta: {
		flexShrink: 0,
		fontSize: size.text,
		lineHeight: size.bodyLine,
		color: colors.mutedForeground,
		fontVariantNumeric: 'tabular-nums',
	},
	// The chevron sits 10px after the header label (`gap-2.5`); the label cell
	// keeps 8px.
	headerChevron: { marginLeft: 2 },
	// `px-3 pb-3 pt-1 text-muted-foreground text-[13px]`.
	inner: {
		paddingTop: 4,
		paddingInline: 12,
		paddingBottom: 12,
		color: colors.mutedForeground,
		fontSize: size.text,
		lineHeight: size.bodyLine,
	},
	content: { display: 'flex', flexDirection: 'column' },
	// A nested disclosure: `mt-1 -ml-3`, its row `py-1 px-3 gap-1.5`.
	details: { marginTop: 4, marginLeft: -12 },
	detailsTrigger: { paddingBlock: 4, paddingInline: 12, gap: 6 },
	detailsChevron: { marginLeft: -2 },
	detailsBody: {
		display: 'flex',
		flexDirection: 'column',
		gap: 2,
		paddingTop: 2,
	},
	detail: {
		color: colors.mutedForeground,
		fontSize: size.caption,
		lineHeight: size.captionLine,
	},
	step: {
		position: 'relative',
		zIndex: 10,
		overflow: 'hidden',
		height: 0,
	},
	stepBody: { opacity: 0 },
	row: {
		display: 'flex',
		gap: 10,
		paddingBlock: 6,
		paddingInline: 8,
		borderRadius: shape.item,
	},
	iconColumn: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		flexShrink: 0,
		width: 14,
	},
	iconBox: { paddingTop: 2 },
	icon: {
		display: 'block',
		// FF 14px, compact 12px: two below the control icon.
		width: `calc(${size.icon} - 2px)`,
		height: `calc(${size.icon} - 2px)`,
		color: colors.mutedForeground,
	},
	dotBox: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		width: 14,
		height: 14,
	},
	dot: {
		width: 6,
		height: 6,
		borderRadius: 9999,
		backgroundColor: `color-mix(in oklab, ${colors.mutedForeground} 60%, transparent)`,
	},
	line: {
		flexGrow: 1,
		flexShrink: 1,
		flexBasis: '0%',
		width: 1,
		marginTop: 4,
		backgroundColor: `color-mix(in oklab, ${colors.border} 60%, transparent)`,
	},
	text: {
		display: 'flex',
		flexDirection: 'column',
		flexGrow: 1,
		flexShrink: 1,
		flexBasis: '0%',
		gap: 4,
		minWidth: 0,
	},
	// The label and the step's `meta` on one baseline, 8px apart.
	labelRow: {
		display: 'flex',
		alignItems: 'baseline',
		gap: 8,
		minWidth: 0,
	},
	label: {
		minWidth: 0,
		fontSize: size.text,
		lineHeight: size.bodyLine,
		color: colors.foreground,
		fontVariationSettings: font.semibold,
	},
	// `error`: the label and the glyph in the danger color.
	labelError: { color: danger.text },
	iconError: { color: danger.text },
	// `upcoming`: planned, not started; shown, but quiet (a muted label at the
	// normal weight, the glyph at 60%).
	labelUpcoming: {
		color: colors.mutedForeground,
		fontVariationSettings: font.normal,
	},
	iconUpcoming: { opacity: 0.6 },
	// Transparent text over a 300%-wide gradient clipped to the letters, sweeping
	// every 1.5s; the bright band inverts per theme.
	shimmer: {
		color: 'transparent',
		backgroundImage: `linear-gradient(90deg, ${ink} 0%, ${ink} 35%, ${bright} 50%, ${ink} 65%, ${ink} 100%)`,
		backgroundSize: '300% 100%',
		backgroundClip: 'text',
		WebkitBackgroundClip: 'text',
		animationName: shimmer,
		animationDuration: '1.5s',
		animationTimingFunction: 'ease-in-out',
		animationIterationCount: 'infinite',
	},
	description: {
		fontSize: size.text,
		lineHeight: size.bodyLine,
		color: colors.mutedForeground,
	},
	sources: { display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 },
	source: { opacity: 0 },
	image: { marginTop: 6, opacity: 0 },
	picture: {
		display: 'block',
		width: '100%',
		maxWidth: 200,
		objectFit: 'cover',
		borderRadius: shape.container,
		outlineWidth: 1,
		outlineStyle: 'solid',
		outlineOffset: -1,
		outlineColor: `color-mix(in srgb, ${colors.overlayInk} 10%, transparent)`,
	},
	caption: {
		display: 'block',
		marginTop: 4,
		fontSize: size.caption,
		lineHeight: size.captionLine,
		color: colors.mutedForeground,
	},
})
