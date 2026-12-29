import * as stylex from '@stylexjs/stylex'

import {
	brand,
	colors,
	font,
	motion,
	shadows,
	shape,
	size,
	layer,
} from './tokens.stylex'

const canHover = '@media (hover: hover) and (pointer: fine)'
const reduced = '@media (prefers-reduced-motion: reduce)'
// A region panel's hidden pose: its first frame, and all of its exit (UI SDK's
// Collapsible attributes, docs/ui-sdk-migration/dom-contract/input-message.json).
const hidden = ':is([data-starting-style], [data-ending-style])'
const starting = ':is([data-starting-style])'

// Fluid Functionalism InputMessage (registry/default/input-message.tsx): a
// composer one level above the region it sits on (`layer.raised`: surface 2 on
// the page, higher inside a `surfaceScope`). The edge is the box-shadow's hairline ring, recolored
// in place per state (never a second border band), with the drop kept so the
// composer holds its lift. FF resolves drag > focus > hover in JS; the
// component publishes the winner as `data-edge` (`drag` | `focus` | `hover`).
// Motion is CSS on attributes: the regions are UI SDK Collapsible panels
// (height on `--collapsible-panel-height`, the `moderate` spring both ways, as
// FF passes one transition), the send glyphs cross on `data-shown`.
const tailwindEase = 'cubic-bezier(0.4, 0, 0.2, 1)'
const colorTransition =
	'color, background-color, border-color, outline-color, text-decoration-color, fill, stroke'
const drop = () => `0 1px 1px -0.5px ${shadows.color}`
const mix = (color: string, amount: string) =>
	`color-mix(in oklab, ${color} ${amount}, transparent)`
const focusRing = () => `0 0 0 1px ${brand.focusRing}`
const fastExit = () => `calc(${motion.fastExit} * 1s)`

/** Marks a file tile so its remove badge follows the tile's own :hover. */
export const tileMarker = stylex.defineMarker()
/** Marks a queued row so its remove button follows the row's own :hover. */
export const queuedRowMarker = stylex.defineMarker()

export const inputMessageStyles = stylex.create({
	root: {
		display: 'flex',
		flexDirection: 'column',
		gap: 4,
		boxSizing: 'border-box',
		padding: 8,
		backgroundColor: layer.raised,
		boxShadow: {
			default: shadows.shadow2,
			'[data-edge="drag"]': `${focusRing()}, ${drop()}`,
			'[data-edge="focus"]': `0 0 0 1px ${mix(colors.foreground, '20%')}, ${drop()}`,
			'[data-edge="hover"]': `0 0 0 1px ${colors.border}, ${drop()}`,
		},
		borderRadius: shape.container,
		fontFamily: font.sans,
		lineHeight: 1.5,
		color: colors.foreground,
		transitionProperty: 'box-shadow, color',
		transitionDuration: motion.colorFade,
		transitionTimingFunction: tailwindEase,
	},
	// FF: `cursor-text` while a click anywhere focuses the textarea.
	clickable: { cursor: 'text' },
	disabled: { opacity: 0.5, pointerEvents: 'none' },
	srOnly: {
		position: 'absolute',
		width: 1,
		height: 1,
		padding: 0,
		margin: -1,
		overflow: 'hidden',
		clipPath: 'inset(50%)',
		whiteSpace: 'nowrap',
		borderWidth: 0,
	},
	hiddenInput: { display: 'none' },

	// Collapsible regions. The Collapsible root takes no box, so a closed region
	// (its panel unmounted) adds no gap to the column.
	region: { display: 'contents' },
	// UI SDK's panel: the height runs between 0 and the measured
	// `--collapsible-panel-height` on the `moderate` spring with bounce 0, enter
	// and exit alike (FF passes one transition); opacity rides the same curve.
	// A region open on the first paint does not animate (UI SDK).
	panel: {
		overflow: 'hidden',
		flexShrink: 0,
		height: {
			default: 'var(--collapsible-panel-height)',
			[hidden]: { default: 0, [reduced]: 'var(--collapsible-panel-height)' },
		},
		opacity: { default: 1, [hidden]: 0 },
		transitionProperty: { default: 'height, opacity', [reduced]: 'opacity' },
		transitionDuration: motion.moderateSpringDuration,
		transitionTimingFunction: {
			default: motion.moderateSpringEasing,
			[reduced]: 'linear',
		},
	},
	// The suggestions exit is height only: the divider holds its place until the
	// space actually closes (it still fades in).
	panelHeightOnly: {
		opacity: { default: 1, [starting]: 0 },
	},
	// The suggestions region cancels the composer's padding so the divider runs
	// the full width, and its top gap (-mt-1 cancels the container's gap-1).
	regionBleed: { marginInline: -8, marginTop: -4 },

	// Attached files.
	files: {
		position: 'relative',
		display: 'flex',
		flexWrap: 'wrap',
		gap: 8,
		paddingBottom: 4,
	},
	tile: {
		position: 'relative',
		flexShrink: 0,
		cursor: 'default',
	},
	// The tile sits 8px inside the composer's edge: its curve is the container's
	// minus that inset (FF nestedRadius, clamped at zero).
	tileThumb: { borderRadius: `max(0px, calc(${shape.container} - 8px))` },
	// Black and white in every theme: the badge reads as a delete affordance
	// over arbitrary image content, which has no theme.
	tileRemove: {
		position: 'absolute',
		top: 4,
		right: 4,
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		boxSizing: 'border-box',
		width: 20,
		height: 20,
		padding: 0,
		margin: 0,
		borderWidth: 0,
		borderRadius: 'calc(infinity * 1px)',
		backgroundColor: 'rgb(0 0 0 / 0.9)',
		color: '#FFFFFF',
		opacity: {
			default: 1,
			[canHover]: {
				default: 0,
				[stylex.when.ancestor(':hover', tileMarker)]: 1,
				':focus-visible': 1,
			},
		},
		// Hidden, it takes no taps meant for the thumbnail; touch has no hover, so
		// there it stays visible and live.
		pointerEvents: {
			default: 'auto',
			[canHover]: {
				default: 'none',
				[stylex.when.ancestor(':hover', tileMarker)]: 'auto',
				':focus-visible': 'auto',
			},
		},
		cursor: 'pointer',
		outline: 'none',
		boxShadow: { default: null, ':focus-visible': focusRing() },
		// The 20px badge takes taps across a 32px square (a pseudo-element that
		// stays inside the tile's corner).
		'::before': { content: '""', position: 'absolute', inset: -6 },
		transitionProperty: 'opacity',
		transitionDuration: motion.colorFade,
		transitionTimingFunction: tailwindEase,
	},
	glyph: { display: 'block', flexShrink: 0 },

	// Queued rows.
	queue: {
		display: 'flex',
		flexDirection: 'column',
		gap: 4,
		paddingBottom: 4,
		paddingTop: 0,
		paddingInline: 0,
		margin: 0,
		listStyle: 'none',
		position: 'relative',
	},
	row: {
		display: 'flex',
		alignItems: 'center',
		gap: 8,
		boxSizing: 'border-box',
		// A fixed height keeps the trimmed label from shrinking the row.
		height: size.composerRow,
		paddingInline: size.composerRowPx,
		borderRadius: shape.item,
		backgroundColor: colors.muted,
		fontSize: size.body,
		lineHeight: size.bodyLine,
		color: colors.foreground,
		fontVariationSettings: font.normal,
		userSelect: 'none',
		outline: 'none',
		cursor: { default: 'grab', ':active': 'grabbing' },
		touchAction: 'none',
		boxShadow: { default: null, ':focus-visible': focusRing() },
	},
	rowFiles: {
		display: 'flex',
		flexShrink: 0,
		alignItems: 'center',
		gap: 2,
		color: colors.mutedForeground,
	},
	count: { fontVariantNumeric: 'tabular-nums' },
	// py/-my keep truncate's overflow from clipping ascenders and descenders
	// outside the text-box-trimmed line.
	label: {
		minWidth: 0,
		flexGrow: 1,
		overflow: 'hidden',
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
		textBoxTrim: 'trim-both',
		textBoxEdge: 'cap alphabetic',
		paddingBlock: 4,
		marginBlock: -4,
	},
	rowRemove: {
		position: 'relative',
		// A 32px target that stays inside the row's padding.
		'::before': { content: '""', position: 'absolute', inset: -6 },
		display: 'flex',
		flexShrink: 0,
		alignItems: 'center',
		justifyContent: 'center',
		boxSizing: 'border-box',
		width: 20,
		height: 20,
		padding: 0,
		margin: 0,
		borderWidth: 0,
		borderRadius: 'calc(infinity * 1px)',
		backgroundColor: {
			default: 'transparent',
			':hover': { default: null, [canHover]: colors.hover },
		},
		color: {
			default: colors.mutedForeground,
			':hover': { default: null, [canHover]: colors.foreground },
		},
		// Hover devices reveal the × on row hover; touch has no hover, so it
		// stays visible there.
		opacity: {
			default: 1,
			[canHover]: {
				default: 0,
				[stylex.when.ancestor(':hover', queuedRowMarker)]: 1,
				':focus-visible': 1,
			},
		},
		cursor: 'pointer',
		outline: 'none',
		boxShadow: { default: null, ':focus-visible': focusRing() },
		transitionProperty: `opacity, ${colorTransition}`,
		transitionDuration: motion.colorFade,
		transitionTimingFunction: tailwindEase,
	},

	// Textarea and its ghost placeholder.
	field: { position: 'relative' },
	// FF's textarea keeps its inline-block default: the line box under it adds the
	// 6px descender gap that is part of the composer's look.
	textarea: {
		boxSizing: 'border-box',
		width: '100%',
		margin: 0,
		padding: size.composerPad,
		resize: 'none',
		borderWidth: 0,
		borderRadius: 0,
		backgroundColor: 'transparent',
		// oxlint-disable-next-line glaze-stylex/focus-outline -- composer root ring via data-edge="focus" boxShadow in input-message.stylex
		outline: 'none',
		fontFamily: 'inherit',
		// iOS Safari zooms into a focused field under 16px (FF fieldTouchClass).
		fontSize: {
			default: size.composerText,
			'@media (pointer: coarse)': '16px',
		},
		lineHeight: size.composerLeading,
		color: colors.foreground,
		fontVariationSettings: font.normal,
		'::placeholder': { color: colors.mutedForeground, opacity: 1 },
	},
	// UI SDK's autoResize grows the field between CSS min-height and max-height:
	// `rows * line + padding` (FF's autosize rule), written by
	// `inputMessageStyle({ minRows, maxRows })`.
	rows: (minHeight: string, maxHeight: string) => ({ minHeight, maxHeight }),
	// The token editor (`triggers`): UI SDK's contenteditable in the textarea's
	// place, the same padding, size and growth. The placeholder is its `::before`
	// while UI SDK marks it `data-empty`.
	tokenEditor: {
		display: 'block',
		// oxlint-disable-next-line glaze-repo/native-scroll -- editing surface (contenteditable): FF's composer textarea stays a native scroller (input-message.tsx autosize)
		overflowY: 'auto',
		whiteSpace: 'pre-wrap',
		overflowWrap: 'anywhere',
		cursor: 'text',
		'::before': {
			content: { default: null, ':is([data-empty])': 'attr(aria-placeholder)' },
			color: colors.mutedForeground,
			pointerEvents: 'none',
		},
	},
	// A token in the prose: Glaze's token chip at the composer's text size,
	// neutral; it sits on the line without growing it. The selected one keeps the
	// token input's ring (its own style).
	mention: {
		height: 18,
		marginInline: 1,
		paddingInline: 5,
		verticalAlign: 'middle',
		fontSize: size.composerText,
		lineHeight: '18px',
		backgroundColor: {
			default: colors.hover,
			':is([data-selected])': colors.active,
		},
	},
	mentionIcon: { width: 13, height: 13 },
	ghost: {
		pointerEvents: 'none',
		position: 'absolute',
		inset: 0,
		overflow: 'hidden',
		boxSizing: 'border-box',
		padding: size.composerPad,
		fontSize: size.composerText,
		lineHeight: size.composerLeading,
		color: colors.mutedForeground,
		fontVariationSettings: font.normal,
	},
	// One flex line: a long suggestion truncates instead of wrapping into the
	// clip, and the Tab chip is never cut.
	ghostLine: {
		display: 'flex',
		maxWidth: '100%',
		alignItems: 'center',
		gap: 6,
	},
	ghostText: {
		minWidth: 0,
		overflow: 'hidden',
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
	},
	// The ghost suggestion's Tab hint is FF's KeyCap (input-message.tsx:1286),
	// lifted 1px onto the text's line; the cap itself is kbdStyles.cap.
	kbdNudge: { transform: 'translateY(-1px)' },

	// Action bar.
	footer: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: size.composerGap,
	},
	slot: { display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 },
	slotEnd: { flexShrink: 0 },
	// The send button is FF's icon-sm Button (28px), 24px on the compact step.
	send: { [size.control]: size.composerSend },
	// Both glyphs share one grid cell; `data-shown` marks the visible one. The
	// leaving glyph fades and shrinks to 0.6 on the `fast` exit tween; the
	// entering one waits for it, then grows in on the `fast` spring (FF
	// `AnimatePresence mode="wait"`). Reduced motion keeps the fade.
	sendCell: {
		display: 'grid',
		placeItems: 'center',
		lineHeight: 1,
	},
	sendGlyph: {
		gridArea: '1 / 1',
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		lineHeight: 1,
		opacity: { default: 0, ':is([data-shown])': 1 },
		scale: { default: 0.6, ':is([data-shown])': 1, [reduced]: 1 },
		transitionProperty: 'opacity, scale',
		transitionDuration: {
			default: fastExit(),
			':is([data-shown])': motion.fastSpringDuration,
		},
		transitionTimingFunction: {
			default: 'ease-out',
			':is([data-shown])': motion.fastSpringEasing,
		},
	},
	sendIcon: {
		display: 'block',
		width: size.composerSendIcon,
		height: size.composerSendIcon,
	},
	stopSquare: {
		width: 12,
		height: 12,
		borderRadius: 3,
		backgroundColor: 'currentColor',
	},

	// Suggestions listbox.
	suggestions: {
		position: 'relative',
		display: 'flex',
		flexDirection: 'column',
		marginTop: 8,
		paddingInline: 6,
		paddingTop: 6,
		borderTopWidth: 1,
		borderTopStyle: 'solid',
		borderTopColor: mix(colors.border, '60%'),
	},
	// Over the fluid hover's highlight (`fluidHoverHighlight`): FF's neutral
	// hover tint at the background radius.
	highlight: {
		backgroundColor: colors.hover,
		borderRadius: shape.bg,
	},
	suggestion: {
		position: 'relative',
		display: 'flex',
		alignItems: 'center',
		gap: 8,
		boxSizing: 'border-box',
		height: size.composerRow,
		paddingInline: size.composerRowPx,
		fontSize: size.composerText,
		lineHeight: size.composerLeading,
		fontVariationSettings: font.normal,
		color: {
			default: colors.mutedForeground,
			':is([data-highlighted])': colors.foreground,
		},
		cursor: 'pointer',
		transitionProperty: colorTransition,
		transitionDuration: motion.colorFade,
		transitionTimingFunction: tailwindEase,
	},
	suggestionIcon: {
		display: 'block',
		flexShrink: 0,
		width: 13,
		height: 13,
		opacity: { default: 0, ':is([data-shown])': 1 },
		transitionProperty: 'opacity',
		transitionDuration: motion.colorFade,
		transitionTimingFunction: tailwindEase,
	},
	suggestionHint: { color: colors.mutedForeground, opacity: 1 },
})
