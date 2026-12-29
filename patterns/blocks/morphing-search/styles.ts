import { brand, colors, font, shape, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

const canHover = '@media (hover: hover) and (pointer: fine)'
const reduced = '@media (prefers-reduced-motion: reduce)'
const starting = ':is([data-starting-style])'
const ending = ':is([data-ending-style])'
const open = ':is([data-open])'
// beUI's morph spring (duration 0.58, bounce 0.22), sampled every 25 ms.
const morphSpring =
	'linear(0, .0631, .2044, .3719, .5344, .6756, .789, .8746, .9352, .9754, 1, 1.0133, 1.0189, 1.0198, 1.018, 1.015, 1.0117, 1.0085, 1.0058, 1.0037, 1.0021, 1.0011, 1.0003, .9999, 1)'
const easeOut = 'cubic-bezier(0.16, 1, 0.3, 1)'
// The content folded to the field: its first 48px row, the field's width.
const folded =
	'inset(0 calc(100% - var(--search-anchor-width, 100%)) calc(100% - 48px) 0 round 12px)'

export const morphingSearchStyles = stylex.create({
	root: { display: 'contents' },
	anchor: { position: 'relative', height: 48, width: '100%' },
	iconAnchor: { width: 48, height: 48 },
	trigger: {
		display: 'flex',
		width: '100%',
		height: '100%',
		alignItems: 'center',
		borderRadius: shape.container,
		backgroundColor: `color-mix(in oklch, ${colors.background} 60%, transparent)`,
		textAlign: 'left',
		backdropFilter: 'blur(12px)',
		outline: 'none',
		borderWidth: 0,
		padding: 0,
		boxShadow: {
			default: `inset 0 0 0 1px ${colors.border}`,
			':hover': {
				default: null,
				[canHover]: `inset 0 0 0 1px color-mix(in oklch, ${colors.foreground} 20%, transparent)`,
			},
			':focus-visible': `inset 0 0 0 1px ${colors.border}, 0 0 0 2px ${brand.focusRing}`,
		},
		cursor: 'text',
	},
	iconTrigger: { cursor: 'pointer', justifyContent: 'center' },
	// The glass that grows out of the field: in the page, under the label and
	// the top-layer content; motion.ts sizes it, shows it while it is out and
	// lifts the field over the page meanwhile.
	shell: {
		pointerEvents: 'none',
		position: 'absolute',
		left: 0,
		top: 0,
		zIndex: 1,
		width: '100%',
		height: '100%',
		opacity: 0,
		borderRadius: shape.container,
		backgroundColor: `color-mix(in oklch, ${colors.background} 90%, transparent)`,
		backdropFilter: 'blur(24px)',
		boxShadow: `inset 0 0 0 1px ${colors.border}`,
	},
	label: {
		pointerEvents: 'none',
		position: 'absolute',
		inset: 0,
		zIndex: 2,
		display: 'flex',
		alignItems: 'center',
		gap: 10,
		paddingInline: 14,
		opacity: { default: 1, [open]: 0 },
		transitionProperty: 'opacity',
		transitionDuration: { default: '0.1s', [reduced]: '0s' },
		transitionDelay: { default: '0.12s', [open]: '0.1s', [reduced]: '0s' },
		transitionTimingFunction: easeOut,
	},
	iconLabel: { justifyContent: 'center', padding: 0 },
	placeholder: {
		minWidth: 0,
		flex: 1,
		overflow: 'hidden',
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
		fontSize: size.subtitle,
		lineHeight: '20px',
		color: colors.mutedForeground,
	},
	glyph: {
		width: 16,
		height: 16,
		flexShrink: 0,
		color: colors.mutedForeground,
	},
	// The dialog's popover box, over the field (motion.ts writes the
	// variables): transparent, the shell under it is the surface. Folded to the
	// field's row while it enters and leaves.
	dialog: {
		boxSizing: 'border-box',
		position: 'fixed',
		top: 'var(--search-top, 16px)',
		left: 'var(--search-left, 16px)',
		right: 'auto',
		bottom: 'auto',
		margin: 0,
		width: 'var(--search-width, 288px)',
		maxWidth: 'none',
		maxHeight: 'none',
		padding: 0,
		borderWidth: 0,
		overflow: 'hidden',
		borderRadius: shape.container,
		backgroundColor: 'transparent',
		color: colors.foreground,
		// oxlint-disable-next-line glaze-stylex/focus-outline -- the dialog box is not tabbable; focus is on the combobox input
		outline: 'none',
		clipPath: {
			default: 'inset(0 0 0 0 round 12px)',
			[starting]: folded,
			[ending]: folded,
			[reduced]: 'none',
		},
		opacity: { default: 1, [starting]: 0, [ending]: 0 },
		transitionProperty: 'clip-path, opacity',
		transitionDuration: {
			default: '0.32s, 0.6s',
			[reduced]: '0s',
		},
		transitionTimingFunction: `${easeOut}, ${morphSpring}`,
	},
	header: {
		display: 'flex',
		height: 48,
		alignItems: 'center',
		gap: 10,
		boxSizing: 'border-box',
		borderBottomWidth: 1,
		borderBottomStyle: 'solid',
		borderBottomColor: colors.border,
		paddingInline: 14,
	},
	iconHeader: { paddingInline: 16 },
	input: {
		height: 40,
		minWidth: 0,
		flex: 1,
		padding: 0,
		borderWidth: 0,
		backgroundColor: 'transparent',
		fontFamily: 'inherit',
		fontSize: size.subtitle,
		lineHeight: '20px',
		color: colors.foreground,
		// oxlint-disable-next-line glaze-stylex/focus-outline -- search field auto-focused in its popup; the caret marks focus
		outline: 'none',
		'::placeholder': { color: colors.mutedForeground },
	},
	// The results under the field; motion.ts fades them.
	results: { opacity: 0 },
	list: {
		display: {
			default: 'flex',
			':not(:has([role="option"]:not([hidden])))': 'none',
		},
		flexDirection: 'column',
		maxHeight: 'var(--search-results, 288px)',
		// oxlint-disable-next-line glaze-stylex/focus-outline -- the list is never focused: focus stays in the field
		outline: 'none',
	},
	scroll: {
		display: 'flex',
		flexDirection: 'column',
		flexGrow: 1,
		flexShrink: 1,
		minHeight: 0,
	},
	viewport: {
		flexGrow: 1,
		flexShrink: 1,
		minHeight: 0,
		height: 'auto',
		overscrollBehavior: 'contain',
		scrollPaddingBlock: 8,
	},
	// The rows' box, the sliding highlight's offset parent.
	rows: { position: 'relative', padding: 8 },
	option: {
		position: 'relative',
		display: 'flex',
		width: '100%',
		boxSizing: 'border-box',
		alignItems: 'center',
		gap: 10,
		borderRadius: shape.item,
		paddingInline: 12,
		paddingBlock: 10,
		textAlign: 'left',
		cursor: 'default',
		userSelect: 'none',
	},
	highlight: {
		position: 'absolute',
		pointerEvents: 'none',
		opacity: 0,
		borderRadius: shape.item,
		backgroundColor: `color-mix(in oklch, ${colors.foreground} 5%, transparent)`,
	},
	itemIcon: {
		position: 'relative',
		width: 16,
		height: 16,
		flexShrink: 0,
		color: colors.mutedForeground,
	},
	text: { position: 'relative', minWidth: 0 },
	title: {
		display: 'block',
		overflow: 'hidden',
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
		fontSize: size.subtitle,
		lineHeight: '20px',
		fontVariationSettings: font.semibold,
		color: colors.foreground,
	},
	description: {
		display: 'block',
		overflow: 'hidden',
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
		fontSize: size.caption,
		lineHeight: '16px',
		color: colors.mutedForeground,
	},
	empty: {
		display: { default: 'none', ':is([data-empty])': 'block' },
		paddingInline: 20,
		paddingBlock: 40,
		textAlign: 'center',
		fontSize: size.subtitle,
		lineHeight: '20px',
		color: colors.mutedForeground,
	},
})
