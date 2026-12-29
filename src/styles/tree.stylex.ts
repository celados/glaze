import * as stylex from '@stylexjs/stylex'

import { brand, colors, font, motion, shape, size } from './tokens.stylex'

// The Fluid tree on UI SDK's Tree (docs/ui-sdk-migration/components/tree.md).
// UI SDK's Styling section: style each row through the label (it carries its
// item's state), keep the item's own box bare (its background would cover its
// children), draw the focused row as a label inside a `:focus-visible` item,
// turn the indicator on `data-expanded`, indent with `--tree-level`, and
// animate a group between `--tree-group-height` and zero on
// `data-starting-style` / `data-ending-style`.

const canHover = '@media (hover: hover) and (pointer: fine)'
const forced = '@media (forced-colors: active)'
const tailwindEase = 'cubic-bezier(0.4, 0, 0.2, 1)'
const ring = (color: string) => `inset 0 0 0 1px ${color}`
// The label of the focused item (the item takes focus, the label is its row).
const focusedRow = ':is(:focus-visible > *)'
// Each level steps in by a glyph and a gap.
const indent = () =>
	`calc((var(--tree-level, 1) - 1) * (${size.icon} + ${size.gap}))`

export const treeStyles = stylex.create({
	root: {
		display: 'flex',
		flexDirection: 'column',
		minWidth: 0,
		padding: 4,
		color: colors.foreground,
		fontFamily: font.sans,
		lineHeight: 1.5,
		userSelect: 'none',
		opacity: { default: 1, ':is([data-disabled])': 0.5 },
	},
	// The item is the focus target; its label draws the ring.
	item: {
		display: 'flex',
		flexDirection: 'column',
		// oxlint-disable-next-line glaze-stylex/focus-outline -- the item takes focus and its label draws the keyboard ring (UI SDK tree.md, Styling)
		outline: 'none',
	},
	row: {
		position: 'relative',
		display: 'flex',
		alignItems: 'center',
		gap: size.gap,
		height: size.control,
		paddingInlineStart: `calc(${size.itemPx} + ${indent()})`,
		paddingInlineEnd: size.itemPx,
		borderRadius: shape.menuItem,
		fontSize: size.text,
		lineHeight: size.bodyLine,
		color: {
			default: colors.mutedForeground,
			':is([data-selected], [data-current])': colors.foreground,
			':hover': { default: null, [canHover]: colors.foreground },
			[forced]: {
				default: 'CanvasText',
				':is([data-selected])': 'HighlightText',
				':is([data-disabled])': 'GrayText',
			},
		},
		backgroundColor: {
			default: 'transparent',
			':hover': {
				default: null,
				[canHover]: colors.hover,
			},
			':is([data-selected], [data-current])': colors.active,
			[forced]: {
				default: 'Canvas',
				':is([data-selected])': 'Highlight',
			},
		},
		boxShadow: { default: null, [focusedRow]: ring(brand.focusRing) },
		outline: {
			default: 'none',
			[forced]: { default: 'none', [focusedRow]: '2px solid CanvasText' },
		},
		outlineOffset: -2,
		opacity: { default: 1, ':is([data-disabled])': 0.5 },
		cursor: { default: 'pointer', ':is([data-disabled])': 'default' },
		transitionProperty: 'color, background-color, box-shadow',
		transitionDuration: '80ms',
		transitionTimingFunction: tailwindEase,
	},
	// The chevron of a branch; a leaf keeps the slot, so labels line up.
	indicator: {
		display: 'inline-flex',
		flexShrink: 0,
		width: size.icon,
		height: size.icon,
		// The item (two levels up: item > label > indicator) is the branch.
		visibility: { default: 'hidden', ':is([data-branch] > * > *)': 'visible' },
		color: colors.mutedForeground,
		transform: {
			default: null,
			':is([dir="rtl"] *)': 'scaleX(-1)',
			':is([data-expanded] > * > *)': 'rotate(90deg)',
		},
		transitionProperty: 'transform',
		transitionDuration: motion.fastDuration,
		transitionTimingFunction: tailwindEase,
		cursor: 'pointer',
	},
	glyph: { display: 'block', width: size.icon, height: size.icon },
	// UI SDK's `TreeItemCheckbox`, with `checkable`: the checkbox square
	// (`checkboxStyles.square`, composed before) as the row's pointer target;
	// a disabled item's box takes no press.
	checkbox: {
		cursor: { default: 'pointer', ':is([data-disabled] > * > *)': 'default' },
	},
	// The marks inside the box (checkbox > svg > path): the tick drawn while
	// checked, the dash while mixed; each draws on over `fastDuration`.
	checkPath: {
		// Gap of 2 keeps the next dash past the endpoint so macOS WKWebView
		// does not paint a round-cap dot at offset 1 (#442).
		strokeDasharray: '1 2',
		strokeDashoffset: { default: 1, ':is([data-checked] > * > *)': 0 },
		transitionProperty: 'stroke-dashoffset',
		transitionDuration: motion.fastDuration,
		transitionTimingFunction: 'ease-out',
	},
	dashPath: {
		// Gap of 2 keeps the next dash past the endpoint so macOS WKWebView
		// does not paint a round-cap dot at offset 1 (#442).
		strokeDasharray: '1 2',
		strokeDashoffset: { default: 1, ':is([data-indeterminate] > * > *)': 0 },
		transitionProperty: 'stroke-dashoffset',
		transitionDuration: motion.fastDuration,
		transitionTimingFunction: 'ease-out',
	},
	icon: {
		display: 'block',
		flexShrink: 0,
		width: size.icon,
		height: size.icon,
		strokeWidth: 1.5,
	},
	text: {
		minWidth: 0,
		flexGrow: 1,
		overflow: 'hidden',
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
	},
	// The children of an expanded branch, sliding open and shut on the
	// measured height.
	group: {
		display: 'flex',
		flexDirection: 'column',
		overflow: 'hidden',
		height: {
			default: 'var(--tree-group-height)',
			':is([data-starting-style], [data-ending-style])': 0,
		},
		transitionProperty: 'height',
		transitionDuration: {
			default: motion.moderateDuration,
			':is([data-ending-style])': motion.fastDuration,
			'@media (prefers-reduced-motion: reduce)': '0s',
		},
		transitionTimingFunction: tailwindEase,
	},
})
