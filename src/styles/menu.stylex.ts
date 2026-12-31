import * as stylex from '@stylexjs/stylex'

import { danger } from './status.stylex'
import {
	brand,
	colors,
	font,
	layer,
	shadows,
	shape,
	size,
} from './tokens.stylex'

// The Fluid dropdown and context menu on UI SDK's Menu
// (docs/ui-sdk-migration/components/menu.md). Every state is a selector on
// what UI SDK renders: `data-highlighted`, `data-disabled`, `data-destructive`
// and `data-pending` on a row, `data-checked` on a checkbox or radio row and
// its indicator, `data-open` on a submenu's trigger, `data-nested` and
// `data-presentation` on a popup, and `data-modality` on the document while
// the keyboard drives the list. The popup's enter and exit are the shared
// popup recipe (popup.stylex.ts). The rows are Select's (select.stylex.ts):
// muted until highlighted, the soft brand highlight, the keyboard ring.

const forced = '@media (forced-colors: active)'
const tailwindEase = 'cubic-bezier(0.4, 0, 0.2, 1)'
const floating = ':is([data-presentation="popover"])'
const nested = ':is([data-presentation="popover"]):is([data-nested])'
const sheet = ':is([data-presentation="sheet"])'
const inSheet = ':is([data-presentation="sheet"] *)'
// Scoped to the row (`menuitem`, `menuitemcheckbox`, `menuitemradio`, and
// TriggerMenu's `option`): a bare `[data-checked] *` also matched a checked
// ancestor around the menu.
const lit =
	':is(:is([role^="menuitem"], [role="option"]):is([data-highlighted], [data-checked]) *, [data-slot="menu-trigger"][data-open] *)'
const checked = ':is(:is([role^="menuitem"], [role="option"])[data-checked] *)'
const keyboardHighlight =
	':is([data-modality="keyboard"] *):is([data-highlighted])'
const destructive = ':is([data-destructive] *)'
const rtl = ':is([dir="rtl"] *)'

export const menuStyles = stylex.create({
	// The popup (UI SDK's content, the `menu`): elevated, level-3 shadow, at
	// least 160px and the trigger's width, at most 320px wide, and as tall as
	// the room UI SDK measured (#371: a fixed height cap hid rows behind a
	// scroll with room to spare). After `popupStyles.presentation`, whose sizes it narrows.
	surface: {
		display: 'flex',
		flexDirection: 'column',
		minWidth: {
			default: null,
			[floating]: 'max(160px, var(--anchor-width, 0px))',
			[nested]: '160px',
		},
		maxWidth: {
			default: null,
			[floating]: 'min(320px, var(--available-width, 100vw))',
		},
		maxHeight: {
			default: null,
			[floating]: 'var(--available-height)',
		},
		overflow: 'hidden',
		padding: 0,
		borderRadius: shape.menuContainer,
		borderBottomLeftRadius: { default: null, [sheet]: 0 },
		borderBottomRightRadius: { default: null, [sheet]: 0 },
		backgroundColor: layer.popover,
		boxShadow: shadows.shadow3,
		borderWidth: { default: 0, [forced]: 1 },
		borderStyle: 'solid',
		borderColor: { default: 'transparent', [forced]: 'CanvasText' },
		color: colors.foreground,
		fontFamily: font.sans,
		lineHeight: 1.5,
		userSelect: 'none',
		// oxlint-disable-next-line glaze-stylex/focus-outline -- the menu hands real focus to its rows; each row draws the keyboard ring
		outline: 'none',
	},
	scrollRoot: {
		borderRadius: 'inherit',
		position: 'relative',
		overflow: 'hidden',
		minHeight: 0,
		flexGrow: 1,
		flexShrink: 1,
		// `auto`, not `0%`: macOS WKWebView resolves `0%` to 0px inside a
		// column flex popup that only has `max-height` (#441).
		flexBasis: 'auto',
		maxHeight: 'inherit',
	},
	viewport: {
		width: '100%',
		height: 'auto',
		maxHeight: 'inherit',
		borderRadius: 'inherit',
	},
	// The sliding highlight (over `fluidHoverStyles.highlight`): a row's radius.
	highlight: { borderRadius: shape.menuItem },
	scrollContent: {
		// The sliding highlight's box: it is placed among the rows in here.
		position: 'relative',
		display: 'flex',
		flexDirection: 'column',
		gap: 2,
		minWidth: 0,
		padding: 4,
	},
	group: { display: 'flex', flexDirection: 'column', gap: 2 },
	groupLabel: {
		paddingInline: 8,
		paddingBlock: 6,
		flexShrink: 0,
		color: { default: colors.mutedForeground, [forced]: 'GrayText' },
		fontSize: size.caption,
		lineHeight: size.captionLine,
	},
	separator: {
		marginBlock: 4,
		marginInline: -4,
		height: 1,
		flexShrink: 0,
		backgroundColor: {
			default: `color-mix(in oklab, ${colors.border} 60%, transparent)`,
			[forced]: 'CanvasText',
		},
	},
	// A row: muted until highlighted. A row's shortcut (UI SDK's
	// `MenuShortcut`, one FF keycap per key) sits at the end, after the label
	// that grows.
	row: {
		position: 'relative',
		display: 'flex',
		minHeight: { default: size.control, [inSheet]: 44 },
		flexShrink: 0,
		alignItems: 'center',
		gap: size.gap,
		boxSizing: 'border-box',
		borderRadius: shape.menuItem,
		paddingInline: size.itemPx,
		paddingBlock: 6,
		fontSize: size.text,
		lineHeight: size.bodyLine,
		color: {
			default: colors.mutedForeground,
			[forced]: {
				default: 'CanvasText',
				':is([data-highlighted])': 'HighlightText',
				':is([data-disabled])': 'GrayText',
			},
		},
		textDecoration: 'none',
		// The highlight is the list's one sliding surface (`highlight`), not a
		// per-row fill. A submenu's open trigger stays lit while the pointer is in
		// the submenu; a destructive row takes the danger tint over the surface.
		backgroundColor: {
			default: 'transparent',
			':is([data-slot="menu-trigger"][data-open])': colors.hover,
			':is([data-checked])': colors.active,
			':is([data-highlighted]):is([data-destructive])': danger.soft,
			[forced]: {
				default: 'Canvas',
				':is([data-highlighted])': 'Highlight',
			},
		},
		boxShadow: {
			default: null,
			[keyboardHighlight]: `inset 0 0 0 1px ${brand.focusRing}`,
		},
		// oxlint-disable-next-line glaze-stylex/focus-outline -- the keyboard ring is the box-shadow above (an outline under forced colors), keyed on data-modality, not :focus-visible: UI SDK focuses rows for the pointer too
		outline: {
			default: 'none',
			[forced]: {
				default: 'none',
				[keyboardHighlight]: '2px solid CanvasText',
			},
		},
		outlineOffset: -2,
		opacity: { default: 1, ':is([data-disabled])': 0.5 },
		cursor: {
			default: 'pointer',
			':is([data-disabled])': 'default',
			':is([data-pending])': 'progress',
		},
		userSelect: 'none',
		transitionProperty: 'color, background-color, box-shadow',
		transitionDuration: '80ms',
		transitionTimingFunction: tailwindEase,
	},
	rowIcon: {
		display: 'inline-flex',
		flexShrink: 0,
		width: size.icon,
		height: size.icon,
		color: {
			default: null,
			[destructive]: danger.text,
		},
	},
	rowIconGlyph: {
		display: 'block',
		width: size.icon,
		height: size.icon,
		strokeWidth: { default: 1.5, [lit]: 2 },
		transitionProperty: 'color, stroke-width',
		transitionDuration: '80ms',
		transitionTimingFunction: tailwindEase,
	},
	rowText: {
		display: 'flex',
		flexDirection: 'column',
		minWidth: 0,
		flexGrow: 1,
		flexShrink: 1,
		flexBasis: '0%',
	},
	// A row with a trailing hint: the label sizes its cell to its own width
	// (never yielding to the hint, only to the row) and the hint slot takes
	// whatever space remains.
	rowTextHinted: {
		flexGrow: 0,
		flexBasis: 'auto',
	},
	rowLabel: {
		overflow: 'hidden',
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
		color: {
			default: null,
			[lit]: colors.foreground,
			[destructive]: danger.text,
			[forced]: 'inherit',
		},
		transitionProperty: 'color',
		transitionDuration: '80ms',
		transitionTimingFunction: tailwindEase,
	},
	// The shortcut (UI SDK's `MenuShortcut`, Glaze's keycaps inside): at the
	// row's end, after the label that grows.
	rowShortcut: { marginInlineStart: 8 },
	rowDescription: {
		fontSize: size.caption,
		lineHeight: size.captionLine,
		color: { default: colors.mutedForeground, [forced]: 'inherit' },
		textWrap: 'pretty',
	},
	// Trailing secondary text (`hint`): an inline-size container that takes the
	// space left by the label. Its negative start margin and matching padding
	// cancel the row gap so a collapsed slot costs the label nothing; under 3ch
	// the hint hides via container query.
	rowHintSlot: {
		containerType: 'inline-size',
		display: 'flex',
		justifyContent: 'flex-end',
		boxSizing: 'border-box',
		minWidth: 0,
		flexGrow: 1,
		flexShrink: 1,
		flexBasis: 0,
		marginInlineStart: `calc(-1 * ${size.gap})`,
		paddingInlineStart: size.gap,
		fontSize: size.text,
		lineHeight: size.bodyLine,
	},
	rowHint: {
		minWidth: 0,
		overflow: 'hidden',
		whiteSpace: 'nowrap',
		textOverflow: 'ellipsis',
		fontSize: size.caption,
		lineHeight: size.captionLine,
		color: { default: colors.mutedForeground, [forced]: 'inherit' },
		display: {
			default: 'block',
			'@container (width < 3ch)': 'none',
		},
		transitionProperty: 'color',
		transitionDuration: '80ms',
		transitionTimingFunction: tailwindEase,
	},
	// A checkbox or radio row's indicator, kept mounted: a fixed slot at the
	// row's end (FF's trailing check), so checking never shifts the label.
	indicatorSlot: {
		display: 'inline-flex',
		alignItems: 'center',
		justifyContent: 'center',
		flexShrink: 0,
		width: size.icon,
		height: size.icon,
		color: { default: colors.foreground, [forced]: 'currentColor' },
	},
	check: { display: 'block', width: size.icon, height: size.icon },
	// The tick draws in when its row is checked (80ms ease-out) and out when it
	// is not (40ms ease-in), as Select's.
	checkPath: {
		// Gap of 2 keeps the next dash past the endpoint so macOS WKWebView
		// does not paint a round-cap dot at offset 1 (#442).
		strokeDasharray: '1 2',
		strokeDashoffset: { default: 1, [checked]: 0 },
		transitionProperty: 'stroke-dashoffset',
		transitionDuration: { default: '40ms', [checked]: '80ms' },
		transitionTimingFunction: { default: 'ease-in', [checked]: 'ease-out' },
	},
	// A submenu trigger's chevron, at the row's end, pointing the way the
	// submenu opens.
	chevron: {
		display: 'block',
		flexShrink: 0,
		width: size.icon,
		height: size.icon,
		color: { default: colors.mutedForeground, [lit]: colors.foreground },
		transform: { default: null, [rtl]: 'scaleX(-1)' },
	},
})
