import {
	colors,
	font,
	motion,
	shadows,
	shape,
	size,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

const reduced = '@media (prefers-reduced-motion: reduce)'
const starting = ':is([data-starting-style])'
const ending = ':is([data-ending-style])'
// beUI's panel spring (560 / 40 / 0.5), sampled every 25 ms; it settles in
// about 440 ms.
const panelSpring =
	'linear(0, .1981, .4549, .6447, .7711, .8531, .9058, .9396, .9613, .9752, .9841, .9898, .9935, .9958, .9973, .9983, .9989, 1)'
const easeOut = 'cubic-bezier(0.16, 1, 0.3, 1)'

export const commandPaletteStyles = stylex.create({
	backdrop: {
		position: 'fixed',
		inset: 0,
		backgroundColor: `color-mix(in oklch, ${colors.background} 5%, transparent)`,
		backdropFilter: 'blur(12px) saturate(140%)',
		WebkitBackdropFilter: 'blur(12px) saturate(140%)',
		opacity: { default: 1, [starting]: 0, [ending]: 0 },
		transitionProperty: 'opacity',
		transitionDuration: { default: '180ms', [ending]: '120ms' },
		transitionTimingFunction: easeOut,
	},
	// The dialog's popover box, placed where beUI's layer put the panel: 18vh
	// from the top, centered, 16px clear of the edges.
	panel: {
		boxSizing: 'border-box',
		position: 'fixed',
		top: '18vh',
		left: 0,
		right: 0,
		bottom: 'auto',
		margin: '0 auto',
		width: 'calc(100% - 32px)',
		maxWidth: 576,
		maxHeight: 'calc(82vh - 16px)',
		display: 'flex',
		flexDirection: 'column',
		overflow: 'hidden',
		padding: 0,
		color: colors.foreground,
		borderRadius: shape.panel,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		backgroundColor: colors.card,
		boxShadow: shadows.shadow7,
		// oxlint-disable-next-line glaze-stylex/focus-outline -- the field inside takes focus; the dialog box itself only on touch open
		outline: 'none',
		opacity: { default: 1, [starting]: 0, [ending]: 0 },
		transform: {
			default: 'none',
			[starting]: 'translateY(-8px) scale(.97)',
			[ending]: 'translateY(-8px) scale(.97)',
			[reduced]: 'none',
		},
		transitionProperty: 'opacity, transform',
		transitionDuration: {
			default: '440ms',
			[ending]: '120ms',
			[reduced]: '100ms',
		},
		transitionTimingFunction: {
			default: panelSpring,
			[ending]: easeOut,
			[reduced]: 'ease-out',
		},
	},
	header: {
		display: 'flex',
		alignItems: 'center',
		gap: 12,
		flexShrink: 0,
		borderBottomWidth: 1,
		borderBottomStyle: 'solid',
		borderBottomColor: colors.border,
		paddingInline: 16,
	},
	search: {
		height: 16,
		width: 16,
		color: colors.mutedForeground,
		flexShrink: 0,
	},
	input: {
		height: 48,
		minWidth: 0,
		flex: 1,
		padding: 0,
		backgroundColor: 'transparent',
		borderWidth: 0,
		fontFamily: 'inherit',
		fontSize: {
			default: size.subtitle,
			'@media (any-pointer: coarse)': size.title,
		},
		lineHeight: { default: '20px', '@media (any-pointer: coarse)': '24px' },
		color: colors.foreground,
		// oxlint-disable-next-line glaze-stylex/focus-outline -- search field auto-focused in its palette; the caret marks focus
		outline: 'none',
		'::placeholder': { color: colors.mutedForeground },
	},
	// Keycaps are `kbd()`; the Esc cap only shows from the sm breakpoint.
	escape: { display: { default: 'none', '@media (min-width:640px)': 'flex' } },
	empty: {
		display: { default: 'none', ':is([data-empty])': 'block' },
		// beUI's 32px plus the list's 8px it sat in.
		paddingBlock: 40,
		paddingInline: 32,
		textAlign: 'center',
		fontSize: size.subtitle,
		lineHeight: '20px',
		color: colors.mutedForeground,
	},
	// Out of the layout while the search hides every row, so the empty line
	// sits alone under the field.
	list: {
		display: {
			default: 'flex',
			':not(:has([role="option"]:not([hidden])))': 'none',
		},
		flexDirection: 'column',
		minHeight: 0,
		maxHeight: '60vh',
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
	// A column with a 4px gap between groups: a group the search hides drops
	// out of the gap, where beUI's `:last-child` margin would stay.
	rows: {
		position: 'relative',
		display: 'flex',
		flexDirection: 'column',
		gap: 4,
		padding: 8,
	},
	groupLabel: {
		paddingInline: 8,
		paddingBlock: 6,
		fontSize: size.micro,
		lineHeight: '15px',
		fontVariationSettings: font.semibold,
		textTransform: 'uppercase',
		letterSpacing: '.05em',
		color: colors.mutedForeground,
	},
	option: {
		position: 'relative',
		display: 'flex',
		width: '100%',
		boxSizing: 'border-box',
		alignItems: 'center',
		gap: 12,
		borderRadius: shape.small,
		padding: 8,
		textAlign: 'left',
		fontSize: size.subtitle,
		lineHeight: '20px',
		cursor: 'default',
		userSelect: 'none',
		color: {
			default: colors.mutedForeground,
			':is([data-highlighted])': colors.foreground,
		},
		transitionProperty: 'color',
		transitionDuration: motion.colorFade,
	},
	highlight: {
		position: 'absolute',
		pointerEvents: 'none',
		opacity: 0,
		borderRadius: shape.small,
		backgroundColor: colors.hover,
	},
	icon: {
		position: 'relative',
		zIndex: 10,
		height: 16,
		width: 16,
		flexShrink: 0,
	},
	label: {
		position: 'relative',
		zIndex: 10,
		flex: 1,
		overflow: 'hidden',
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
	},
	badge: { position: 'relative', zIndex: 10, flexShrink: 0 },
	hint: { position: 'relative', zIndex: 10 },
})
