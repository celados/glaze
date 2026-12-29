import { brand, colors, font, shape, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

// Steps in Fluid Functionalism's language (index.tsx). FF has no stepper; the
// look is derived from its nearest parts and restored whole from Glaze's
// deleted `src/styles/steps.stylex.ts` (0b602f58^): a step is the
// accordion/ThinkingSteps trigger row (hover fill on `shape.item`, muted →
// foreground label, 1px focus ring), the indicator borrows the Button's fills
// (upcoming = tertiary ring, current = the foreground ring the focus ring
// draws, complete = primary's ink disc), the separator is ThinkingSteps'
// connector hairline, and Back/Next are Glaze Buttons.
//
// Every step part carries `data-current`, `data-complete` or `data-upcoming`
// (UI SDK Timeline's status words) and the styles key on them. Only a step
// that can be pressed (a non-linear flow) gets `pressable`: the hover fill,
// label shift and hand cursor. A step not yet reached keeps the muted label;
// it is not dimmed, which stays for a step that is disabled.
const canHover = '@media (hover: hover) and (pointer: fine)'
const tailwindEase = 'cubic-bezier(0.4, 0, 0.2, 1)'
const colorTransition =
	'color, background-color, border-color, outline-color, text-decoration-color, fill, stroke, box-shadow'
const current = ':is([data-current])'
const complete = ':is([data-complete])'
const upcoming = ':is([data-upcoming])'
const disabled = ':is(:disabled, [data-disabled])'
// A brand role with its FF fallback inside a composed value (a shadow), where
// `stylex.firstThatWorks` cannot reach: `var(--role, fallback)`.
const or = (role: string, fallback: string) =>
	`${role.slice(0, -1)}, ${fallback})`

export const stepsStyles = stylex.create({
	root: {
		display: 'flex',
		flexDirection: 'column',
		gap: 16,
		width: '100%',
		fontFamily: font.sans,
		lineHeight: 1.5,
		color: colors.foreground,
	},
	// Vertical: the list is a column beside the body.
	rootVertical: { flexDirection: 'row' },
	list: {
		display: 'flex',
		flexDirection: 'row',
		alignItems: 'center',
		gap: 4,
		margin: 0,
		padding: 0,
		listStyle: 'none',
	},
	listVertical: { flexDirection: 'column', alignItems: 'stretch' },
	item: {
		position: 'relative',
		display: 'flex',
		flexDirection: 'row',
		alignItems: 'center',
		gap: 4,
		flexGrow: { default: 1, ':last-child': 0 },
		minWidth: 0,
	},
	itemVertical: { flexDirection: 'column', alignItems: 'flex-start' },
	trigger: {
		position: 'relative',
		display: 'inline-flex',
		alignItems: 'center',
		flexShrink: 0,
		gap: size.gap,
		height: size.control,
		paddingInline: size.itemPx,
		margin: 0,
		borderWidth: 0,
		borderRadius: shape.item,
		backgroundColor: 'transparent',
		color: {
			default: colors.foreground,
			[upcoming]: colors.mutedForeground,
		},
		font: 'inherit',
		fontSize: size.text,
		fontVariationSettings: { default: font.normal, [current]: font.semibold },
		whiteSpace: 'nowrap',
		cursor: 'default',
		userSelect: 'none',
		transitionProperty: colorTransition,
		transitionDuration: '80ms',
		transitionTimingFunction: tailwindEase,
	},
	// A step the reader can press (non-linear flows).
	pressable: {
		backgroundColor: {
			default: 'transparent',
			':hover': { default: null, [canHover]: colors.hover },
		},
		color: {
			default: colors.foreground,
			[upcoming]: colors.mutedForeground,
			':hover': { default: null, [canHover]: colors.foreground },
		},
		cursor: { default: 'pointer', ':disabled': 'default' },
		// FF Button's disabled convention (docs/fluid-port.md#disabled).
		opacity: { default: 1, [disabled]: 0.5 },
		pointerEvents: { default: 'auto', [disabled]: 'none' },
		outline: 'none',
		boxShadow: {
			default: null,
			':focus-visible': `0 0 0 1px ${brand.focusRing}`,
		},
		WebkitTapHighlightColor: 'transparent',
	},
	indicator: {
		boxSizing: 'border-box',
		display: 'inline-flex',
		alignItems: 'center',
		justifyContent: 'center',
		flexShrink: 0,
		width: 20,
		height: 20,
		borderRadius: 'calc(infinity * 1px)',
		fontSize: size.footnote,
		fontVariantNumeric: 'tabular-nums',
		fontVariationSettings: font.normal,
		lineHeight: size.footnoteLine,
		color: {
			default: colors.mutedForeground,
			[current]: stylex.firstThatWorks(brand.text, colors.foreground),
			[complete]: stylex.firstThatWorks(
				brand.primaryForeground,
				colors.background,
			),
		},
		backgroundColor: {
			default: 'transparent',
			[complete]: stylex.firstThatWorks(brand.primary, colors.foreground),
		},
		boxShadow: {
			default: `inset 0 0 0 1px ${colors.border}`,
			[current]: `inset 0 0 0 1px ${or(brand.primary, colors.foreground)}`,
			// The fill is the ring: complete discs follow `brand.primary`.
			[complete]: 'inset 0 0 0 1px transparent',
		},
		transitionProperty: colorTransition,
		transitionDuration: '160ms',
		transitionTimingFunction: tailwindEase,
	},
	separator: {
		flexGrow: 1,
		minWidth: 12,
		minHeight: 0,
		width: 'auto',
		height: 1,
		backgroundColor: {
			default: colors.border,
			[complete]: colors.mutedForeground,
		},
		transitionProperty: 'background-color',
		transitionDuration: '160ms',
		transitionTimingFunction: tailwindEase,
	},
	separatorVertical: {
		minWidth: 0,
		minHeight: 12,
		width: 1,
		height: 'auto',
		// Under the indicator's center: trigger padding + half the disc.
		marginInlineStart: `calc(${size.itemPx} + 9.5px)`,
	},
	// The content, the progress track and Back/Next, in one column.
	body: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'flex-start',
		gap: 12,
		minWidth: 0,
	},
	panel: {
		color: colors.foreground,
		fontSize: size.text,
		// oxlint-disable-next-line glaze-stylex/focus-outline -- the panel takes focus only from script, when the step moves from inside the panel it hides (tabindex -1, never a tab stop); its controls ring themselves
		outline: 'none',
	},
	progress: { alignSelf: 'stretch' },
	track: {
		position: 'relative',
		overflow: 'hidden',
		height: 4,
		width: '100%',
		borderRadius: 'calc(infinity * 1px)',
		backgroundColor: colors.muted,
	},
	// UI SDK's indicator sets its width inline, as a percentage of the track.
	fill: {
		display: 'block',
		height: '100%',
		borderRadius: 'inherit',
		backgroundColor: stylex.firstThatWorks(brand.primary, colors.foreground),
		transitionProperty: 'width',
		transitionDuration: '240ms',
		transitionTimingFunction: 'cubic-bezier(0.23, 1, 0.32, 1)',
	},
	nav: { display: 'flex', alignItems: 'center', gap: 8 },
	// Said to a screen reader only: a step's completion, the step reached.
	srOnly: {
		position: 'absolute',
		width: 1,
		height: 1,
		overflow: 'hidden',
		clipPath: 'inset(50%)',
		whiteSpace: 'nowrap',
	},
})
