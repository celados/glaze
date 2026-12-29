import * as stylex from '@stylexjs/stylex'

import { danger } from './status.stylex'
import { colors, font, layer, shadows, shape, size } from './tokens.stylex'

// The Fluid command menu on UI SDK's Command (docs/ui-sdk-migration/
// components/command.md): a raised panel with the search field on top, a
// hairline under it, and the Select's rows (select.stylex.ts) in a list that
// scrolls. Focus stays in the field; the highlighted command is the row with
// `data-highlighted`, and a running one has `data-pending`. A command that
// opens a page ends with a chevron.

const forced = '@media (forced-colors: active)'
// A header row followed by another (`data-command-bar`) leaves the hairline to it.
const underBar = ':has(+ [data-command-bar])'
// A row after the list while the list can still scroll down (its ScrollArea
// overflows and is not at the end): FF's hairline that says the rows go on.
const rowsBelow =
	':is([data-slot="command-list"]:has(> [data-slot="scroll-area"][data-overflow-y]:not([data-at-y-end])) ~ *)'
const hairline = () => `color-mix(in oklab, ${colors.border} 60%, transparent)`

export const commandStyles = stylex.create({
	panel: {
		boxSizing: 'border-box',
		display: 'flex',
		flexDirection: 'column',
		width: '100%',
		minWidth: 0,
		overflow: 'hidden',
		borderRadius: shape.menuContainer,
		backgroundColor: layer.popover,
		boxShadow: shadows.shadow3,
		borderWidth: { default: 0, [forced]: 1 },
		borderStyle: 'solid',
		borderColor: { default: 'transparent', [forced]: 'CanvasText' },
		color: colors.foreground,
		fontFamily: font.sans,
		lineHeight: 1.5,
	},
	// The field row: the glass, then the input; a hairline under it.
	field: {
		display: 'flex',
		alignItems: 'center',
		flexShrink: 0,
		gap: size.commandInputGap,
		height: size.commandInputHeight,
		paddingInline: size.commandInputPx,
		// The whole row is the field: a press anywhere on it focuses the input.
		cursor: 'text',
		// Under the row's own height, as FF's (it tops the list there). A tab row
		// or filter bar under the field takes the hairline instead.
		boxSizing: 'content-box',
		borderBottomWidth: { default: 1, [underBar]: 0 },
		borderBottomStyle: 'solid',
		borderBottomColor: { default: hairline(), [forced]: 'CanvasText' },
	},
	// The tab row under the field (`CommandTabs`): the tabs take the room. The
	// last header row draws the hairline above the list.
	bar: {
		display: 'flex',
		alignItems: 'center',
		flexShrink: 0,
		gap: size.commandTabsGap,
		paddingInline: size.commandTabsPx,
		paddingBottom: size.commandTabsPb,
		borderBottomWidth: { default: 1, [underBar]: 0 },
		borderBottomStyle: 'solid',
		borderBottomColor: { default: hairline(), [forced]: 'CanvasText' },
	},
	barTabs: { display: 'flex', alignItems: 'center', flexGrow: 1, minWidth: 0 },
	// A row of compact controls under the field (`CommandFilters`), on the
	// panel's own surface; it wraps when the controls outgrow the panel.
	filters: { gap: 4, flexWrap: 'wrap' },
	// The controls inside a filter bar: compact, without a box of their own.
	controls: { display: 'contents' },
	// The hint strip under the list: what the keys do here, and at its end
	// what Enter does to the highlighted row. Its top hairline shows only while
	// the list can still scroll down, and goes at the end (FF); the line keeps
	// its pixel so the strip never moves.
	footer: {
		display: 'flex',
		alignItems: 'center',
		flexShrink: 0,
		overflow: 'hidden',
		height: size.commandFooterHeight,
		gap: size.commandFooterGap,
		paddingInline: size.commandFooterPx,
		borderTopWidth: 1,
		borderTopStyle: 'solid',
		borderTopColor: {
			default: 'transparent',
			[rowsBelow]: hairline(),
			[forced]: { default: 'transparent', [rowsBelow]: 'CanvasText' },
		},
		color: { default: colors.mutedForeground, [forced]: 'CanvasText' },
		fontSize: size.caption,
		lineHeight: size.captionLine,
		whiteSpace: 'nowrap',
	},
	footerHint: {
		display: 'flex',
		alignItems: 'center',
		flexShrink: 0,
		gap: 6,
	},
	footerAction: {
		display: 'flex',
		alignItems: 'center',
		minWidth: 0,
		gap: 6,
		marginInlineStart: 'auto',
		color: { default: colors.foreground, [forced]: 'CanvasText' },
	},
	footerActionText: { overflow: 'hidden', textOverflow: 'ellipsis' },
	// A row with a description: the label hugs its text and the description
	// follows it on the same baseline, muted whether or not the row is lit.
	itemLabel: {
		display: 'flex',
		alignItems: 'baseline',
		gap: 8,
		flexGrow: 1,
		flexShrink: 1,
		flexBasis: '0%',
		minWidth: 0,
	},
	itemTextHug: { flexGrow: 0, flexBasis: 'auto' },
	itemDescription: {
		minWidth: 0,
		overflow: 'hidden',
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
		textBoxTrim: 'trim-both',
		textBoxEdge: 'cap alphabetic',
		paddingBlock: 4,
		marginBlock: -4,
		color: { default: colors.mutedForeground, [forced]: 'GrayText' },
	},
	glass: {
		display: 'block',
		flexShrink: 0,
		width: size.icon,
		height: size.icon,
		color: colors.mutedForeground,
		pointerEvents: 'none',
	},
	// FF's line box (24px) is kept, centered in the field row; the input's box
	// stretches to the row's height so a press near its top or bottom edge
	// lands in the input (FF's box is only the line box, a 24px target in a
	// 48px bar).
	input: {
		flexGrow: 1,
		alignSelf: 'stretch',
		minWidth: 0,
		margin: 0,
		padding: 0,
		borderWidth: 0,
		backgroundColor: 'transparent',
		color: colors.foreground,
		fontFamily: font.sans,
		// FF: one notch above the rows, the palette's title line (subtitle,
		// 14px on a 24px line; 13/20 compact).
		fontSize: { default: size.subtitle, '@media (pointer: coarse)': '16px' },
		lineHeight: size.commandInputLeading,
		// oxlint-disable-next-line glaze-stylex/focus-outline -- focus never leaves the field while the menu is used; the caret marks it, as in FF's command menu
		outline: 'none',
		'::placeholder': { color: colors.mutedForeground },
	},
	// The listbox: the box the rows scroll in, under the field, at most 300px
	// tall. Inside it Glaze's ScrollArea (FF's command menu: `flex min-h-0
	// flex-1 flex-col`): the panel's boxes are sized by their rows up to a
	// max-height, so a percentage height never resolves; flex does it, the
	// frame shrinks to what the panel leaves and the viewport with it.
	list: {
		display: 'flex',
		flexDirection: 'column',
		flexGrow: 1,
		flexShrink: 1,
		minHeight: 0,
		maxHeight: 300,
		// oxlint-disable-next-line glaze-stylex/focus-outline -- the list is never focused: focus stays in the field
		outline: 'none',
	},
	scrollRoot: {
		display: 'flex',
		flexDirection: 'column',
		flexGrow: 1,
		flexShrink: 1,
		minHeight: 0,
	},
	// The scroller; UI SDK keeps the highlighted row in view, clear of the
	// scroll padding.
	scrollViewport: {
		flexGrow: 1,
		flexShrink: 1,
		minHeight: 0,
		height: 'auto',
		overscrollBehavior: 'contain',
		scrollPaddingBlock: 4,
	},
	// The rows' box, the sliding highlight's offset parent.
	scrollContent: {
		display: 'flex',
		flexDirection: 'column',
		// Rows sit 2px apart, groups 4px (FF); loose rows beside groups keep 2px.
		gap: {
			default: 2,
			':has(> [role="group"]):not(:has(> [role="option"]))': 4,
		},
		padding: 4,
	},
	empty: {
		display: {
			default: 'none',
			':is([data-empty], [data-loading])': 'block',
		},
		paddingBlock: 24,
		paddingInline: 8,
		color: { default: colors.mutedForeground, [forced]: 'GrayText' },
		fontSize: size.text,
		lineHeight: size.bodyLine,
		textAlign: 'center',
	},
	// A running command dims, and waits.
	// A destructive command (`data-destructive`): its label and glyph read in the
	// danger colour, at 80% until highlighted (FF's text-destructive/80, then
	// text-destructive).
	// The whole color map: a condition map replaces the Select row's, so it
	// restates FF's muted rest and foreground highlight (a `default: null`
	// here left idle rows in the panel's foreground).
	row: {
		color: {
			default: colors.mutedForeground,
			':is([data-highlighted])': colors.foreground,
			':is([data-destructive])': {
				default: `color-mix(in oklab, ${danger.text} 80%, transparent)`,
				':is([data-highlighted])': danger.text,
			},
			[forced]: {
				default: 'CanvasText',
				':is([data-highlighted])': 'HighlightText',
				':is([data-disabled])': 'GrayText',
			},
		},
		opacity: {
			default: 1,
			':is([data-disabled])': 0.5,
			':is([data-pending])': 0.6,
		},
		cursor: {
			default: 'pointer',
			':is([data-disabled])': 'default',
			':is([data-pending])': 'progress',
		},
	},
	shortcut: { marginInlineStart: 'auto' },
	pageGlyph: {
		display: 'block',
		flexShrink: 0,
		width: size.icon,
		height: size.icon,
		color: colors.mutedForeground,
		transform: { default: null, ':is([dir="rtl"] *)': 'scaleX(-1)' },
	},
	// FF's CommandMenuDialog: the command menu is the dialog's whole body. The
	// dialog opens where a panel at its cap, min(440px, 76dvh), sits centered
	// and keeps that top edge, so the field stays put while the rows under it
	// filter down (below 580px of height the top lands on 12dvh).
	dialog: {
		marginTop: 'max(12dvh, calc(50dvh - 220px))',
		marginBottom: 'auto',
		maxHeight: 'min(440px, 76dvh)',
	},
	// The dialog's body: no padding around the menu, and the cap carried down
	// so the list scrolls inside it.
	dialogBody: { padding: 0, gap: 0, maxHeight: 'inherit', overflow: 'hidden' },
	// The menu in the dialog: no panel of its own (the dialog is the surface),
	// as tall as the cap allows.
	dialogRoot: {
		flexGrow: 1,
		minHeight: 0,
		borderRadius: 0,
		backgroundColor: 'transparent',
		boxShadow: 'none',
	},
})
