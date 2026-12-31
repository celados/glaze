import * as stylex from '@stylexjs/stylex'

import { commandFiltersMarker, selectMarker } from './field-markers.stylex'
import { scrollFade } from './scroll-fade.stylex'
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

// Fluid Functionalism select (registry/radix/select.tsx) on UI SDK's Select
// (docs/ui-sdk-migration/components/select.md). Every state is a selector on what
// UI SDK renders (docs/ui-sdk-migration/dom-contract.md): `data-open`,
// `data-placeholder`, `data-disabled` and `data-readonly` on the trigger,
// `data-highlighted`, `data-selected` and `data-disabled` on a row,
// `data-modality` on the list, `data-presentation` on the popup, ARIA
// (`aria-invalid`) and pseudo-classes. The popup's enter and exit are the
// shared popup recipe (popup.stylex.ts). The popup keeps the rounded menu radii
// under the pill shape theme (FF `popupShape`); the trigger follows the shape
// theme.

const canHover = '@media (hover: hover) and (pointer: fine)'
const forced = '@media (forced-colors: active)'
const tailwindEase = 'cubic-bezier(0.4, 0, 0.2, 1)'
const colorStroke = 'color, stroke-width'
const floating = ':is([data-presentation="popover"])'
const sheet = ':is([data-presentation="sheet"])'
// UI SDK moves real focus to the highlighted row and marks how the list is
// driven on the list (and the document) with `data-modality`. The keyboard
// ring follows the highlight only while the keyboard drives it.
const inSheet = ':is([data-presentation="sheet"] *)'
// A row's parts light from their own row (every list that reuses these rows,
// select, combobox, listbox and command, renders `role="option"`): a bare
// `[data-selected] *` also matched any selected ancestor, so inside a selected
// tab panel every row drew its tick.
const chosen = ':is([role="option"][data-selected] *)'
const lit = ':is([role="option"]:is([data-highlighted], [data-selected]) *)'
const keyboardHighlight =
	':is([data-modality="keyboard"] *):is([data-highlighted])'

export const selectStyles = stylex.create({
	// FF `flex flex-col gap-1` around the trigger and its error text. A Glaze
	// wrapper with no attribute of its own; the trigger is the host.
	field: {
		display: 'inline-flex',
		flexDirection: 'column',
		gap: 4,
		minWidth: 0,
	},
	trigger: {
		position: 'relative',
		display: 'inline-flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		height: size.control,
		minWidth: {
			default: size.fieldMinWidth,
			[stylex.when.ancestor(':is(*)', commandFiltersMarker)]: 0,
		},
		paddingInline: size.px,
		gap: size.gap,
		borderWidth: 1,
		borderStyle: 'solid',
		borderRadius: shape.input,
		backgroundColor: 'transparent',
		color: colors.foreground,
		fontFamily: font.sans,
		fontSize: size.text,
		lineHeight: size.bodyLine,
		letterSpacing: 'inherit',
		textAlign: 'start',
		cursor: {
			default: 'pointer',
			':is([data-readonly])': 'default',
		},
		// The ring is an outline under forced colors (box-shadow is dropped).
		outline: {
			default: 'none',
			[forced]: { default: null, ':focus-visible': '2px solid Highlight' },
		},
		outlineOffset: { default: null, [forced]: 2 },
		// Listed, never `all`: a size change snaps instead of easing the trigger's
		// height and padding.
		transitionProperty:
			'color, background-color, border-radius, box-shadow, opacity',
		transitionDuration: '80ms',
		transitionTimingFunction: tailwindEase,
		// `data-disabled` covers the select's own `disabled` and a disabling
		// `<fieldset>`.
		opacity: { default: 1, ':is([data-disabled])': 0.5 },
		pointerEvents: { default: 'auto', ':is([data-disabled])': 'none' },
		boxShadow: {
			default: null,
			':focus-visible': `0 0 0 1px ${brand.focusRing}`,
		},
	},
	// Invalid (the app's or the Field's `aria-invalid`, or Glaze's `error`)
	// turns the border to the danger color.
	bordered: {
		borderColor: {
			default: colors.border,
			':is([aria-invalid="true"])': {
				default: danger.border,
				':hover': { default: null, [canHover]: danger.border },
			},
			[forced]: {
				default: 'ButtonBorder',
				':is([aria-invalid="true"])': 'Mark',
			},
		},
		backgroundColor: {
			default: 'transparent',
			':hover': { default: null, [canHover]: colors.hover },
			// FF holds the fill while the popup is open (`data-[state=open]:bg-active`).
			':is([data-open])': {
				default: colors.active,
				':hover': { default: null, [canHover]: colors.active },
			},
		},
	},
	// A toolbar or filter-bar trigger sizes to its value, never the field
	// minimum (#372). `max-content`, not 0: the value is a `flex: 1 1 0%`
	// child, so 0 would collapse the trigger to its padding.
	borderless: {
		minWidth: 'max-content',
		borderColor: {
			default: 'transparent',
			':is([aria-invalid="true"])': danger.border,
			[forced]: {
				default: 'transparent',
				':is([aria-invalid="true"])': 'Mark',
			},
		},
		backgroundColor: {
			default: 'transparent',
			':hover': { default: null, [canHover]: colors.hover },
			':is([data-open])': {
				default: colors.active,
				':hover': { default: null, [canHover]: colors.active },
			},
		},
	},
	// Editorial underline trigger (`variant: 'underline'`): bottom 1px rule
	// only, no rounded box or hover fill, darkened to foreground ink on focus or
	// while the list is open (forced colors keeps the Highlight outline from
	// `trigger`).
	underline: {
		borderWidth: 0,
		borderBottomWidth: 1,
		borderRadius: 0,
		paddingInline: 0,
		backgroundColor: 'transparent',
		boxShadow: 'none',
		transitionProperty: 'color, background-color, border-color, opacity',
		borderColor: {
			default: colors.border,
			':is([aria-invalid="true"])': danger.border,
			':focus': colors.foreground,
			':focus-visible': colors.foreground,
			':is([data-open])': colors.foreground,
			[canHover]: {
				default: colors.border,
				':not([data-open], [aria-invalid="true"], :focus, :focus-visible):hover':
					colors.borderStrong,
				':is([aria-invalid="true"])': danger.border,
				':focus': colors.foreground,
				':focus-visible': colors.foreground,
				':is([data-open])': colors.foreground,
			},
			[forced]: {
				default: 'ButtonBorder',
				':is([aria-invalid="true"])': 'Mark',
			},
		},
	},
	// Inside a Field (src/primitives/control-frame.tsx): the control
	// frame around the trigger is the box (ring, fill, invalid tint, disabled
	// look); the trigger fills it, keeps its inset and takes every press.
	framed: {
		flexGrow: 1,
		alignSelf: 'stretch',
		height: 'auto',
		borderWidth: 0,
		borderRadius: 'inherit',
		backgroundColor: 'transparent',
		boxShadow: 'none',
		// oxlint-disable-next-line glaze-stylex/focus-outline -- the control frame draws the focus ring (and its forced-colors outline) from the trigger's `:focus-visible`
		outline: 'none',
		opacity: 1,
	},
	// Framed inside an editorial underline Field: drop horizontal padding so
	// value and chevron align flush with the bottom rule and label.
	framedUnderline: {
		paddingInline: 0,
		borderRadius: 0,
	},
	errorText: {
		fontSize: 12,
		lineHeight: '16px',
		color: danger.text,
		paddingInlineStart: 12,
	},
	errorTextUnderline: { paddingInlineStart: 0 },
	// FF preflight: svg { display: block }.
	icon: {
		display: 'block',
		flexShrink: 0,
		width: size.icon,
		height: size.icon,
		color: {
			default: colors.mutedForeground,
			[stylex.when.ancestor(':hover', selectMarker)]: {
				default: null,
				[canHover]: colors.foreground,
			},
		},
		strokeWidth: {
			default: 1.5,
			[stylex.when.ancestor(':hover', selectMarker)]: {
				default: null,
				[canHover]: 2,
			},
		},
		transitionProperty: colorStroke,
		transitionDuration: '80ms',
		transitionTimingFunction: tailwindEase,
	},
	// UI SDK's copy of the chosen row's icon in the trigger (`SelectValueIcon`).
	valueIcon: {
		display: 'inline-flex',
		flexShrink: 0,
		color: colors.mutedForeground,
	},
	chevron: {
		display: 'block',
		flexShrink: 0,
		width: size.icon,
		height: size.icon,
		color: {
			default: colors.mutedForeground,
			[stylex.when.ancestor(':hover', selectMarker)]: {
				default: null,
				[canHover]: colors.foreground,
			},
		},
		transitionProperty: 'color',
		transitionDuration: '80ms',
		transitionTimingFunction: tailwindEase,
	},
	// `py-1 -my-1` keeps truncate's overflow from clipping ascenders outside the
	// trimmed box. Muted while it shows the placeholder.
	value: {
		minWidth: 0,
		flexGrow: 1,
		flexShrink: 1,
		flexBasis: '0%',
		textAlign: 'start',
		overflow: 'hidden',
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
		textBoxTrim: 'trim-both',
		textBoxEdge: 'cap alphabetic',
		paddingBlock: 4,
		marginBlock: -4,
		pointerEvents: 'none',
		color: {
			default: null,
			':is([data-placeholder])': colors.mutedForeground,
		},
	},
	// Glaze addition: an icon-only trigger for narrow
	// layouts, the square of FF's icon Button. The chosen label stays in the
	// trigger, visually hidden, so it is still the control's value.
	iconOnly: {
		justifyContent: 'center',
		width: size.control,
		minWidth: 0,
		paddingInline: 0,
	},
	visuallyHidden: {
		position: 'absolute',
		width: 1,
		height: 1,
		margin: -1,
		padding: 0,
		overflow: 'hidden',
		clipPath: 'inset(50%)',
		whiteSpace: 'nowrap',
		borderWidth: 0,
		flexGrow: 0,
	},

	// The popup (UI SDK's content, the listbox): elevated, level 3 shadow, at
	// least as wide as the trigger, at most 300px tall and the room UI SDK
	// measured below (or above) the trigger. Applied after
	// `popupStyles.presentation`, whose sizes it narrows for a list.
	surface: {
		display: 'flex',
		flexDirection: 'column',
		minWidth: { default: null, [floating]: 'var(--anchor-width)' },
		maxWidth: { default: null, [floating]: 'var(--available-width)' },
		maxHeight: {
			default: null,
			[floating]: 'min(300px, var(--available-height))',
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
		// oxlint-disable-next-line glaze-stylex/focus-outline -- the list hands real focus to its rows; each row draws the keyboard ring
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
	// Popup lists scroll in Glaze's ScrollArea (FF `popupScrollAreaClass`): the
	// hover-revealed thumb, not the platform scrollbar.
	scrollContent: {
		// The sliding highlight's box: it is placed among the rows in here.
		position: 'relative',
		display: 'flex',
		flexDirection: 'column',
		gap: 2,
		minWidth: 0,
		padding: 4,
	},
	// FF's DropdownSearch (registry/default/dropdown-search.tsx): the field a
	// row's height at the top of the popup, the popup's 4px above and below it,
	// a 60% hairline under it running edge to edge; the rows scroll under it.
	search: {
		display: 'flex',
		alignItems: 'center',
		gap: size.gap,
		flexShrink: 0,
		boxSizing: 'content-box',
		height: size.control,
		paddingBlock: 4,
		paddingInline: size.px,
		borderBottomWidth: 1,
		borderBottomStyle: 'solid',
		borderBottomColor: {
			default: `color-mix(in oklab, ${colors.border} 60%, transparent)`,
			[forced]: 'CanvasText',
		},
		cursor: 'text',
	},
	searchIcon: {
		flexShrink: 0,
		width: size.icon,
		height: size.icon,
		color: { default: colors.mutedForeground, [forced]: 'CanvasText' },
	},
	searchInput: {
		flexGrow: 1,
		minWidth: 0,
		margin: 0,
		padding: 0,
		borderWidth: 0,
		borderRadius: 0,
		backgroundColor: 'transparent',
		color: colors.foreground,
		fontFamily: 'inherit',
		fontSize: size.text,
		lineHeight: size.bodyLine,
		// oxlint-disable-next-line glaze-stylex/focus-outline -- the caret is the focus; the band is the field
		outline: 'none',
		'::placeholder': { color: colors.mutedForeground },
	},
	// The part of a row's label a search matched: the row's text, bolder.
	mark: {
		backgroundColor: 'transparent',
		color: { default: colors.foreground, [forced]: 'inherit' },
		fontWeight: 600,
		textDecorationLine: { default: null, [forced]: 'underline' },
	},
	// The rows under a search field (UI SDK's `SelectList`), spaced as the
	// popup's rows.
	list: { display: 'flex', flexDirection: 'column', gap: 2 },
	// FF's DropdownEmpty: the line shown while the search matches nothing.
	empty: {
		display: {
			default: 'none',
			':is([data-empty], [data-loading])': 'block',
		},
		paddingInline: 8,
		paddingBlock: 24,
		color: { default: colors.mutedForeground, [forced]: 'GrayText' },
		fontSize: size.text,
		lineHeight: size.bodyLine,
		textAlign: 'center',
	},
	// FF `popupViewportClass`: `[--scroll-fade-size:32px]` beside `scroll-fade`.
	fadeSize: { [scrollFade.size]: '32px' },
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
	group: { display: 'flex', flexDirection: 'column', gap: 2 },
	// The sliding highlight (over `fluidHoverStyles.highlight`): a row's radius.
	highlight: { borderRadius: shape.menuItem },
	// A row: muted until lit (highlighted or chosen). The highlight is the soft
	// brand surface sliding under the rows, the chosen row the stronger fill, and
	// the keyboard draws the ring on the highlighted row.
	row: {
		position: 'relative',
		display: 'flex',
		// A sheet gives each row a finger's height (UI SDK: "give sheet items
		// more space").
		height: { default: size.control, [inSheet]: 44 },
		flexShrink: 0,
		alignItems: 'center',
		gap: size.gap,
		borderRadius: shape.menuItem,
		paddingInline: size.itemPx,
		fontSize: size.text,
		lineHeight: size.bodyLine,
		color: {
			default: colors.mutedForeground,
			':is([data-highlighted], [data-selected])': colors.foreground,
			[forced]: {
				default: 'CanvasText',
				':is([data-highlighted])': 'HighlightText',
				':is([data-disabled])': 'GrayText',
			},
		},
		// The highlight (pointer and keyboard) is one surface that slides under
		// the rows (`highlight`, attachFluidHover following `data-highlighted`),
		// not a per-row fill; the row keeps the chosen fill.
		backgroundColor: {
			default: 'transparent',
			':is([data-selected])': colors.active,
			[forced]: {
				default: 'Canvas',
				':is([data-highlighted])': 'Highlight',
			},
		},
		// The keyboard ring (FF's focus ring layer): a 1px inset ring on the
		// highlighted row while the keyboard drives the list.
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
		cursor: { default: 'pointer', ':is([data-disabled])': 'default' },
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
	},
	rowIconGlyph: {
		display: 'block',
		width: size.icon,
		height: size.icon,
		strokeWidth: {
			default: 1.5,
			[lit]: 2,
		},
		transitionProperty: colorStroke,
		transitionDuration: '80ms',
		transitionTimingFunction: tailwindEase,
	},
	rowText: {
		minWidth: 0,
		flexGrow: 1,
		flexShrink: 1,
		flexBasis: '0%',
		overflow: 'hidden',
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
		textBoxTrim: 'trim-both',
		textBoxEdge: 'cap alphabetic',
		paddingBlock: 4,
		marginBlock: -4,
	},
	// UI SDK's indicator, kept mounted: a fixed slot, so the tick appearing
	// never resizes the popup.
	checkSlot: {
		display: 'inline-flex',
		flexShrink: 0,
		width: size.icon,
		height: size.icon,
	},
	check: {
		display: 'block',
		width: size.icon,
		height: size.icon,
		color: { default: colors.foreground, [forced]: 'currentColor' },
	},
	// The tick draws in when its row is chosen (80ms ease-out) and draws out
	// when it is not (40ms ease-in), FF's check motion as a CSS transition.
	checkPath: {
		// Gap of 2 keeps the next dash past the endpoint so macOS WKWebView
		// does not paint a round-cap dot at offset 1 (#442).
		strokeDasharray: '1 2',
		strokeDashoffset: {
			default: 1,
			[chosen]: 0,
		},
		transitionProperty: 'stroke-dashoffset',
		transitionDuration: {
			default: '40ms',
			[chosen]: '80ms',
		},
		transitionTimingFunction: {
			default: 'ease-in',
			[chosen]: 'ease-out',
		},
	},
})
