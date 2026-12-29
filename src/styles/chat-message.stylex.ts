import * as stylex from '@stylexjs/stylex'

import { brand, colors, font, motion, shape, size } from './tokens.stylex'

const canHover = '@media (hover: hover) and (pointer: fine)'

// The Fluid Functionalism ChatMessage (registry/default/chat-message.tsx). Size
// comes from the theme, not a prop branch: FF's compact/default pairs map onto
// the type ladder (subtitle 14/13, caption 12/11) and the item inset (8/6);
// the bubble's inline padding is 2px past the control inset (14/12). Preflight's
// line height and the sans family are stated here.
export const messageMarker = stylex.defineMarker()

const ease = 'cubic-bezier(0.4, 0, 0.2, 1)'

export const chatMessageStyles = stylex.create({
	root: {
		boxSizing: 'border-box',
		display: 'flex',
		flexDirection: 'column',
		gap: 6,
		maxWidth: '80%',
		fontFamily: font.sans,
		lineHeight: 1.5,
	},
	user: {
		alignItems: 'flex-end',
		alignSelf: 'flex-end',
		transformOrigin: 'bottom right',
	},
	assistant: {
		alignItems: 'flex-start',
		alignSelf: 'flex-start',
		transformOrigin: 'bottom left',
	},
	files: { display: 'flex', flexWrap: 'wrap', gap: 6 },
	filesUser: { justifyContent: 'flex-end' },
	filesAssistant: { justifyContent: 'flex-start' },
	body: {
		boxSizing: 'border-box',
		margin: 0,
		paddingBlock: size.itemPx,
		fontSize: size.subtitle,
		lineHeight: size.subtitleLine,
		whiteSpace: 'pre-wrap',
		overflowWrap: 'break-word',
		wordBreak: 'break-word',
		color: colors.foreground,
	},
	// The user keeps the bubble chrome; the assistant reply is flush-left plain
	// text. `text-wrap: pretty` stays off the assistant: it re-balances the last
	// lines on every content change, so a streamed reply would reflow.
	bubble: {
		paddingInline: `calc(${size.px} + 2px)`,
		borderRadius: shape.bg,
		textWrap: 'pretty',
		backgroundColor: `color-mix(in oklab, ${colors.accent}, ${colors.background} 45%)`,
		color: colors.foreground,
	},
	// Always rendered, so it reserves its height; hidden until the message is
	// hovered or an action is focused (and always shown on touch).
	meta: {
		display: 'flex',
		alignItems: 'center',
		gap: 8,
		paddingInline: 4,
		fontSize: size.caption,
		lineHeight: size.captionLine,
		color: colors.mutedForeground,
		userSelect: 'none',
	},
	metaReveal: {
		opacity: {
			default: 1,
			[canHover]: {
				default: 0,
				[stylex.when.ancestor(':hover', messageMarker)]: 1,
				[stylex.when.ancestor(':focus-within', messageMarker)]: 1,
			},
		},
		pointerEvents: {
			default: 'auto',
			[canHover]: {
				default: 'none',
				[stylex.when.ancestor(':hover', messageMarker)]: 'auto',
				[stylex.when.ancestor(':focus-within', messageMarker)]: 'auto',
			},
		},
		transitionProperty: 'opacity',
		transitionDuration: '150ms',
		transitionTimingFunction: ease,
	},
	time: { fontVariantNumeric: 'tabular-nums' },
	actions: { display: 'flex', alignItems: 'center', gap: 2 },
	// One icon-only action in the meta row: FF's 24px square (`size-6`), muted
	// glyph that takes the foreground on hover over the hover wash, a 1px focus
	// ring. FF's color fade is 100ms; Glaze's color-fade token is 80ms.
	action: {
		boxSizing: 'border-box',
		display: 'inline-flex',
		alignItems: 'center',
		justifyContent: 'center',
		flexShrink: 0,
		width: 24,
		height: 24,
		padding: 0,
		margin: 0,
		borderWidth: 0,
		borderRadius: shape.button,
		backgroundColor: {
			default: 'transparent',
			':hover': { default: null, [canHover]: colors.hover },
		},
		color: {
			default: colors.mutedForeground,
			':hover': { default: null, [canHover]: colors.foreground },
		},
		cursor: 'pointer',
		outline: 'none',
		boxShadow: {
			default: null,
			':focus-visible': `0 0 0 1px ${brand.focusRing}`,
		},
		transitionProperty: 'color, background-color',
		transitionDuration: motion.colorFade,
		transitionTimingFunction: ease,
	},
})
