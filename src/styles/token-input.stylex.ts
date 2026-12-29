import * as stylex from '@stylexjs/stylex'

import { danger } from './status.stylex'
import { brand, colors, font, motion, shape, size } from './tokens.stylex'

// The Fluid token input on UI SDK's TokenInput (docs/ui-sdk-migration/
// components/token-input.md): a multi-line text field whose tokens (people,
// files, tags) are chips in the text. The editor is the field box (the control
// frame's 1px border, hover fill, neutral focus border, invalid border and
// disabled look), growing from one line to eight; the placeholder is its `::before`
// while UI SDK marks it `data-empty` (UI SDK's Styling section). A token is
// the tag chip, ringed while `data-selected`, faint while `data-pending`,
// dashed while `data-unresolved`.

const canHover = '@media (hover: hover) and (pointer: fine)'
const forced = '@media (forced-colors: active)'
const tailwindEase = 'cubic-bezier(0.4, 0, 0.2, 1)'
const mix = (color: string, amount: string) =>
	`color-mix(in oklab, ${color} ${amount}, transparent)`
const ring = (color: string) => `inset 0 0 0 1px ${color}`
// The block padding that centers one line in the control height inside the
// editor's 1px border.
const pad = () => `calc((${size.control} - 2px - ${size.bodyLine}) / 2)`

export const tokenInputStyles = stylex.create({
	editor: {
		boxSizing: 'border-box',
		display: 'block',
		width: '100%',
		minWidth: size.fieldMinWidth,
		minHeight: size.control,
		maxHeight: `calc(${size.bodyLine} * 8 + ${pad()} * 2 + 2px)`,
		// oxlint-disable-next-line glaze-repo/native-scroll -- editing surface (contenteditable), as FF's textarea
		overflowY: 'auto',
		paddingBlock: pad(),
		paddingInline: size.px,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: {
			default: colors.border,
			':is([aria-invalid="true"]):not(:focus)': danger.border,
			':focus': mix(colors.foreground, '40%'),
		},
		borderRadius: shape.input,
		color: colors.foreground,
		fontFamily: font.sans,
		fontSize: { default: size.text, '@media (pointer: coarse)': '16px' },
		lineHeight: size.bodyLine,
		whiteSpace: 'pre-wrap',
		overflowWrap: 'anywhere',
		cursor: { default: 'text', ':is([data-disabled])': 'default' },
		backgroundColor: {
			default: 'transparent',
			':hover': {
				default: null,
				[canHover]: {
					default: colors.hover,
					':is(:focus, [data-disabled])': 'transparent',
				},
			},
		},
		opacity: { default: 1, ':is([data-disabled])': 0.5 },
		// oxlint-disable-next-line glaze-stylex/focus-outline -- a token is never focused: the caret moves past it in the editor, whose border shows focus
		outline: {
			default: 'none',
			[forced]: { default: null, ':focus': '2px solid Highlight' },
		},
		outlineOffset: { default: null, [forced]: -1 },
		transitionProperty: 'background-color, border-color',
		transitionDuration: motion.colorFade,
		transitionTimingFunction: tailwindEase,
		'::before': {
			content: { default: null, ':is([data-empty])': 'attr(aria-placeholder)' },
			color: colors.mutedForeground,
			pointerEvents: 'none',
		},
	},
	token: {
		display: 'inline-flex',
		alignItems: 'center',
		gap: 4,
		maxWidth: '100%',
		height: 22,
		marginInline: 1,
		paddingInline: 6,
		verticalAlign: 'baseline',
		borderRadius: shape.small,
		backgroundColor: {
			default: colors.muted,
			':is([data-selected])': colors.active,
		},
		color: colors.foreground,
		fontSize: size.caption,
		lineHeight: '16px',
		boxShadow: {
			default: null,
			':is([data-selected])': ring(brand.focusRing),
		},
		// oxlint-disable-next-line glaze-stylex/focus-outline -- a token is never focused: the caret moves past it in the editor, whose ring shows focus
		outline: {
			default: 'none',
			[forced]: {
				default: '1px solid CanvasText',
				':is([data-unresolved])': '1px dashed CanvasText',
			},
		},
		borderWidth: 0,
		opacity: { default: 1, ':is([data-pending])': 0.6 },
		textDecorationLine: {
			default: null,
			':is([data-unresolved])': 'underline',
		},
		textDecorationStyle: { default: null, ':is([data-unresolved])': 'dashed' },
		cursor: 'default',
		userSelect: 'none',
	},
	tokenIcon: { display: 'block', flexShrink: 0, width: 12, height: 12 },
	tokenText: {
		minWidth: 0,
		overflow: 'hidden',
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
	},
	// Read-only and disabled tokens keep their text and lose the remove glyph.
	remove: {
		display: {
			default: 'grid',
			':is([data-readonly], [data-disabled])': 'none',
		},
		placeItems: 'center',
		width: 16,
		height: 16,
		marginInlineEnd: -3,
		borderRadius: shape.small,
		color: {
			default: colors.mutedForeground,
			':hover': { default: null, [canHover]: colors.foreground },
		},
		backgroundColor: {
			default: 'transparent',
			':hover': { default: null, [canHover]: mix(colors.foreground, '10%') },
		},
		cursor: 'pointer',
	},
	removeIcon: { display: 'block', width: 12, height: 12 },
})
