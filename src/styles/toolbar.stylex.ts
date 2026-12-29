import * as stylex from '@stylexjs/stylex'

import { buttonVars as v } from './button-vars.stylex'
import { colors, shadows, shape, size } from './tokens.stylex'

// Toolbar in the Fluid Functionalism look on UI SDK's Toolbar
// (docs/ui-sdk-migration/components/toolbar.md; FF registry/default/toolbar.tsx
// and craft.md#toolbar at 80c6f1f). The items are FF's ghost buttons, 2px
// apart, under one fluid hover fill that glides along the toolbar
// (`highlight`, attachFluidHover); the button's own hover fill steps aside
// inside a toolbar (its press stays), so the pointer never meets two fills.
// `outline` (FF's default) frames the items 4px in with a hairline, its corners
// the items' plus 5px; `ghost` draws nothing; `surface` raises it on the card
// surface instead (Glaze's own). The separator is FF's: a 1px hairline 20px
// long (16px compact), 4px from the items on either side.
//
// The buttons and links wear `stylex/button` (ghost); the field wears
// `stylex/input`; the separator wears `stylex/separator`. These are only the
// toolbar's own additions. UI SDK's `data-orientation` lays a vertical toolbar
// out as a column; `data-disabled` dims a field (buttons dim on their
// `aria-disabled`, from `stylex/button`).

const forced = '@media (forced-colors: active)'
const canHover = '@media (hover: hover) and (pointer: fine)'
const vertical = ':is([data-orientation="vertical"])'
// `stylex/button`'s press: the fill a button keeps under the toolbar's hover.
const active =
	':is(:active,[aria-expanded=true][aria-haspopup]:not([aria-haspopup=dialog],[aria-haspopup=false])):not([aria-disabled=true],[aria-busy=true])'

/**
 * Marks the toolbar, so the controls that join it as they are (Glaze's
 * `Toggle`) leave their hover fill to the toolbar's.
 */
export const toolbarMarker = stylex.defineMarker()

// The items' corners pushed out by the 4px inset and the 1px hairline; none
// stays none, a capsule stays a capsule (FF frameRadius).
const frameRadius = () =>
	`calc(${shape.button} + min(${shape.button} * 100, 5px))`
// FF's separator: h-5 / h-4, the segment item less 8px on either ladder step.
const separatorLength = () => `calc(${size.segmentItem} - 8px)`

export const toolbarStyles = stylex.create({
	root: {
		// The fluid hover's box: the fill is placed among the items in here.
		position: 'relative',
		display: 'flex',
		flexDirection: { default: 'row', [vertical]: 'column' },
		alignItems: { default: 'center', [vertical]: 'stretch' },
		// 2px between items: the seam the fill holds across.
		gap: 2,
		// Never narrower than its items: the frame overflows a tight parent whole.
		width: 'fit-content',
		boxSizing: 'border-box',
	},
	outline: {
		padding: 4,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: { default: colors.border, [forced]: 'CanvasText' },
		borderRadius: frameRadius(),
	},
	surface: {
		padding: 4,
		borderRadius: shape.container,
		backgroundColor: colors.card,
		boxShadow: shadows.shadow2,
		borderWidth: { default: 0, [forced]: 1 },
		borderStyle: 'solid',
		borderColor: { default: 'transparent', [forced]: 'CanvasText' },
		color: colors.foreground,
	},
	// The fill under the lit item, in the items' corners.
	highlight: { borderRadius: shape.button },
	group: {
		display: 'flex',
		flexDirection: { default: 'row', [vertical]: 'column' },
		alignItems: { default: 'center', [vertical]: 'stretch' },
		gap: 2,
	},
	// The button's own hover fill steps aside for the toolbar's; its press
	// stays. Toolbar buttons sit 2px apart: keep `::after` inside the box so
	// coarse touch targets do not overlap adjacent controls (busy spinner uses
	// 0 too).
	button: {
		[v.bg]: {
			default: 'transparent',
			[active]: { default: colors.active, [canHover]: colors.active },
		},
		[v.ringColor]: {
			default: 'transparent',
			[active]: { default: colors.active, [canHover]: colors.active },
		},
		'::after': { inset: 0 },
	},
	// A button's label beside its glyph.
	label: { minWidth: 0 },
	// A field in a toolbar: as tall as the buttons, a fixed share of the row,
	// dimmed while disabled (it stays focusable with `aria-disabled`).
	input: {
		width: 160,
		minWidth: 0,
		height: size.control,
		opacity: { default: 1, ':is([data-disabled])': 0.5 },
	},
	// UI SDK's separator says which way its line runs: across a row (vertical
	// line) or across a column. 1px, 20px long (16 compact), centered, 4px
	// from the items on either side (on top of their 2px seam).
	separator: {
		alignSelf: 'center',
		width: { default: separatorLength(), [vertical]: 1 },
		height: { default: 1, [vertical]: separatorLength() },
		marginInline: { default: 0, [vertical]: 4 },
		marginBlock: { default: 4, [vertical]: 0 },
	},
})
