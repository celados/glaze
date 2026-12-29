import {
	brand,
	colors,
	font,
	motion,
	shadows,
	shape,
	size,
	surfaces,
	zIndex,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

const coarse = '@media (pointer: coarse)'
const canHover = '@media (hover: hover) and (pointer: fine)'
const ease = 'cubic-bezier(0.4, 0, 0.2, 1)'

export const dataTableStyles = stylex.create({
	root: { display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0 },
	// The table scrolls sideways inside its own box (a ScrollArea); the page
	// never does.
	scroll: { display: 'flex', flexDirection: 'column', minWidth: 0 },
	// The viewport shrinks to the frame (flex: a capped frame's height is not
	// definite for a percentage).
	viewport: { flexGrow: 1, flexShrink: 1, minHeight: 0, height: 'auto' },
	// A capped height: rows scroll under the sticky header.
	maxHeight: (maxHeight: string) => ({ maxHeight }),
	// The row's rule stays behind with the row, so a stuck header draws its own.
	stickyHead: {
		position: 'sticky',
		top: 0,
		zIndex: 3,
		backgroundImage: `linear-gradient(to top, color-mix(in oklab, ${colors.accent} 40%, transparent) 1px, transparent 1px)`,
	},
	// The header and frozen cells cover what passes under them.
	headBackdrop: { backgroundColor: colors.background },
	pinnedBackdrop: { backgroundColor: colors.background },
	pinnedSelected: {
		backgroundImage: `linear-gradient(${colors.selectedFill}, ${colors.selectedFill})`,
	},
	// The hairline on a frozen edge, while content passes under it.
	edgeStart: { boxShadow: `inset -1px 0 0 0 ${colors.border}` },
	edgeEnd: { boxShadow: `inset 1px 0 0 0 ${colors.border}` },
	resizableHead: { position: 'relative' },
	resizeHandle: {
		position: 'absolute',
		top: 0,
		bottom: 0,
		insetInlineEnd: -4,
		zIndex: 4,
		width: 8,
		cursor: 'col-resize',
		touchAction: 'none',
		userSelect: 'none',
		outline: 'none',
		backgroundImage: {
			default: 'none',
			':hover': {
				default: null,
				[canHover]: `linear-gradient(to right, transparent 3px, ${brand.focusRing} 3px, ${brand.focusRing} 4px, transparent 4px)`,
			},
			':focus-visible': `linear-gradient(to right, transparent 3px, ${brand.focusRing} 3px, ${brand.focusRing} 4px, transparent 4px)`,
		},
	},
	// A 1px rule down the strip's middle on hover, focus and drag.
	resizeHandleActive: {
		backgroundImage: `linear-gradient(to right, transparent 3px, ${brand.focusRing} 3px, ${brand.focusRing} 4px, transparent 4px)`,
	},
	// The row holding the tab stop: a ring for the keyboard only.
	rowFocus: {
		outlineStyle: { default: 'none', ':focus-visible': 'solid' },
		outlineWidth: 1,
		outlineColor: brand.focusRing,
		outlineOffset: -1,
	},

	toolbar: {
		display: 'flex',
		flexWrap: 'wrap',
		alignItems: 'center',
		gap: 4,
		minWidth: 0,
	},
	spacer: { marginInlineStart: 'auto' },
	title: {
		margin: 0,
		// 8px in, on the selection boxes' line, like the search icon.
		paddingInlineStart: 8,
		fontSize: '1.25rem',
		lineHeight: 1.4,
		fontVariationSettings: font.semibold,
		color: colors.foreground,
	},

	// ── Header ──
	headerTrigger: {
		display: 'inline-flex',
		maxWidth: '100%',
		verticalAlign: 'top',
	},
	headerButton: {
		position: 'relative',
		display: 'inline-flex',
		alignItems: 'center',
		gap: 4,
		maxWidth: '100%',
		margin: 0,
		padding: 0,
		borderWidth: 0,
		backgroundColor: 'transparent',
		fontFamily: 'inherit',
		fontSize: 'inherit',
		lineHeight: 'inherit',
		fontVariationSettings: 'inherit',
		color: 'inherit',
		cursor: 'pointer',
		// The ring is the ::after around the header cell, lit by --ring on
		// :focus-visible (a pseudo-class on the host, read by its ::after).
		outline: 'none',
		'--ring': { default: 0, ':focus-visible': 1 },
		textAlign: 'start',
		transitionProperty: 'color',
		transitionDuration: '80ms',
		transitionTimingFunction: ease,
		// Keyboard focus rings the header cell, not only its label. The same box
		// is the hit area, 44px tall at least under a coarse pointer.
		'::after': {
			content: '""',
			position: 'absolute',
			inset: { default: -6, [coarse]: 'min(-6px, calc((100% - 44px) / 2))' },
			insetInline: -8,
			borderRadius: shape.small,
			borderWidth: 1,
			borderStyle: 'solid',
			borderColor: brand.focusRing,
			opacity: 'var(--ring)',
		},
	},
	headerLabel: {
		minWidth: 0,
		overflow: 'hidden',
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
	},
	// A 14px slot, empty until the column sorts, so the label never shifts.
	sortSlot: {
		display: 'grid',
		width: 14,
		height: 14,
		flexShrink: 0,
		color: colors.foreground,
	},
	sortArrow: {
		display: 'flex',
		transitionProperty: 'opacity, transform',
		transitionDuration: motion.fastDuration,
		transitionTimingFunction: motion.fastSpringEasing,
	},
	sortHidden: { opacity: 0, transform: 'scale(0.6)' },
	sortDesc: { transform: 'rotate(180deg)' },

	// ── Cells ──
	alignEnd: { textAlign: 'end' },
	lines1: { whiteSpace: 'nowrap' },
	lines2: {
		display: '-webkit-box',
		WebkitLineClamp: 2,
		WebkitBoxOrient: 'vertical',
		overflow: 'hidden',
	},
	width: (width: string) => ({ width, minWidth: width }),
	// The selection column: the 16px box, 8px before it so its ring never
	// meets the row's edge, 4px after.
	selectCell: { width: 0, paddingInlineStart: 8, paddingInlineEnd: 4 },
	selectHit: { display: 'flex', alignItems: 'center', height: '1lh' },
	/** A row's box: a touch on it drags down the boxes; the rest of the row still scrolls. */
	dragHit: { touchAction: 'none' },
	actionsCell: {
		width: 0,
		paddingBlock: 0,
		paddingInline: 4,
		textAlign: 'end',
	},
	clickable: { cursor: 'pointer' },

	// Selected rows share one fill; touching rows merge into one block.
	selectedCell: { backgroundColor: colors.selectedFill },
	selectedFirst: {
		borderStartStartRadius: shape.small,
		borderEndStartRadius: shape.small,
	},
	selectedLast: {
		borderStartEndRadius: shape.small,
		borderEndEndRadius: shape.small,
	},
	joinTop: { borderStartStartRadius: 0, borderStartEndRadius: 0 },
	// The fill also covers the row's 1px rule, so the block has no seam.
	joinBottom: { borderEndStartRadius: 0, borderEndEndRadius: 0 },

	skeletonBar: { display: 'block', height: '0.75lh', marginBlock: '0.125lh' },
	skeletonWidth: (width: number) => ({ width: `${width}%` }),

	// ── Editors ──
	// The editor is the cell itself: a bare field pulled out over the cell's
	// padding, so the row keeps its height and a click anywhere in it edits.
	cellField: {
		boxSizing: 'border-box',
		display: 'flex',
		alignItems: 'center',
		width: `calc(100% + 2 * ${size.px})`,
		minWidth: 0,
		height: 'auto',
		minHeight: 0,
		marginBlock: `calc(-1 * ${size.cellPy})`,
		marginInline: `calc(-1 * ${size.px})`,
		paddingBlock: size.cellPy,
		paddingInline: size.px,
		borderWidth: 0,
		borderRadius: shape.small,
		backgroundColor: {
			default: 'transparent',
			':hover': { default: null, [canHover]: colors.hover },
			':focus': colors.hover,
		},
		boxShadow: {
			default: 'none',
			':focus-visible': `inset 0 0 0 1px ${brand.focusRing}`,
		},
		outline: 'none',
		color: { default: 'inherit', ':focus': colors.foreground },
		fontFamily: 'inherit',
		fontSize: 'inherit',
		lineHeight: 'inherit',
		fontVariationSettings: 'inherit',
		textAlign: 'inherit',
		cursor: 'text',
	},
	cellFieldButton: {
		position: 'relative',
		cursor: 'pointer',
		textAlign: 'start',
	},
	cellFieldFocus: { backgroundColor: colors.hover },
	cellFieldText: {
		minWidth: 0,
		overflow: 'hidden',
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
	},
	cellPlaceholder: { color: colors.mutedForeground },

	// ── Search ──
	search: {
		position: 'relative',
		display: 'block',
		flexShrink: 1,
		minWidth: 0,
		maxWidth: '100%',
		transitionProperty: 'width',
		transitionDuration: motion.moderateSpringDuration,
		transitionTimingFunction: motion.moderateSpringEasing,
	},
	searchWidth: (width: number) => ({ width }),
	searchIcon: {
		position: 'absolute',
		insetInlineStart: 10,
		top: '50%',
		transform: 'translateY(-50%)',
		zIndex: 1,
		pointerEvents: 'none',
		color: colors.mutedForeground,
	},
	searchButton: { position: 'absolute', inset: 0 },
	searchInput: {
		width: '100%',
		paddingInlineStart: 34,
		borderColor: { default: 'transparent', ':focus': 'transparent' },
		backgroundColor: { default: 'transparent', ':focus': colors.hover },
	},
	searchFolded: { opacity: 0, pointerEvents: 'none' },

	// ── Footer ──
	footer: {
		display: 'flex',
		flexWrap: 'wrap',
		alignItems: 'center',
		justifyContent: 'space-between',
		columnGap: 16,
		rowGap: 8,
		fontSize: size.text,
		fontVariantNumeric: 'tabular-nums',
		color: colors.mutedForeground,
	},
	// The count's place while rows are unknown: one skeleton bar.
	footerPlaceholder: { display: 'block', width: 96 },
	footerCount: { paddingInlineStart: 8 },
	footerGroup: {
		display: 'flex',
		flexWrap: 'wrap',
		alignItems: 'center',
		columnGap: 16,
		rowGap: 8,
		whiteSpace: 'nowrap',
	},
	footerItem: { display: 'flex', alignItems: 'center', gap: 4 },

	// ── Selection bar ──
	// A zero-height sticky line under the table: the bar hangs above it, at
	// the table's foot or, while the foot is below the fold, the viewport's.
	barAnchor: {
		position: 'sticky',
		bottom: 20,
		zIndex: zIndex.sticky,
		height: 0,
		display: 'flex',
		alignItems: 'flex-start',
		justifyContent: 'center',
		pointerEvents: 'none',
	},
	bar: {
		display: 'flex',
		alignItems: 'center',
		gap: 4,
		padding: 4,
		paddingInlineStart: 20,
		transform: 'translateY(-100%)',
		whiteSpace: 'nowrap',
		borderRadius: shape.container,
		// Two levels above the page and FF's third shadow step (Elevated offset 2).
		backgroundColor: surfaces.surface3,
		color: colors.foreground,
		fontSize: size.text,
		boxShadow: shadows.shadow3,
		pointerEvents: 'auto',
		transitionProperty: 'opacity, transform, visibility',
		transitionDuration: motion.moderateSpringDuration,
		transitionTimingFunction: motion.moderateSpringEasing,
	},
	barHidden: {
		opacity: 0,
		visibility: 'hidden',
		transform: 'translateY(calc(-100% + 8px)) scale(0.96)',
		pointerEvents: 'none',
	},
	// The dialog is the panel; the command inside it drops its own.
	dialogBody: { padding: 0 },
	commandFlat: {
		boxShadow: 'none',
		backgroundColor: 'transparent',
		borderRadius: 0,
	},
	barCount: { fontVariantNumeric: 'tabular-nums' },
	barKbd: { marginInlineStart: 4 },
	srOnly: {
		position: 'absolute',
		width: 1,
		height: 1,
		overflow: 'hidden',
		clipPath: 'inset(50%)',
		whiteSpace: 'nowrap',
	},
})
