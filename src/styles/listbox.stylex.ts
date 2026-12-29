import * as stylex from '@stylexjs/stylex'

import { brand, colors, font, shape } from './tokens.stylex'

// The Fluid listbox on UI SDK's Listbox (docs/ui-sdk-migration/components/
// listbox.md): an always-visible list in a hairline box, with the Select's
// rows (select.stylex.ts). What differs from a popup list: options take real
// focus, so the keyboard ring is the option's `:focus-visible` (UI SDK: "Options
// receive real DOM focus, so focus-visible works directly"), and neighbouring
// chosen rows merge into one block. States are UI SDK's attributes:
// `data-disabled`, `data-readonly` and `data-orientation` on the list,
// `data-highlighted`, `data-selected` and `data-disabled` on a row.

const forced = '@media (forced-colors: active)'
const ring = (color: string) => `inset 0 0 0 1px ${color}`

export const listboxStyles = stylex.create({
	// The listbox: the hairline box the options scroll in (Glaze's ScrollArea
	// inside it, so the ring stays put while rows scroll). `maxHeight` caps it.
	box: {
		boxSizing: 'border-box',
		display: 'flex',
		flexDirection: 'column',
		width: '100%',
		minWidth: 0,
		borderRadius: shape.menuContainer,
		boxShadow: ring(colors.border),
		backgroundColor: 'transparent',
		color: colors.foreground,
		fontFamily: font.sans,
		lineHeight: 1.5,
		userSelect: 'none',
		opacity: { default: 1, ':is([data-disabled])': 0.5 },
		// oxlint-disable-next-line glaze-stylex/focus-outline -- the list hands focus to its options; each option draws the keyboard ring
		outline: { default: 'none', [forced]: '1px solid CanvasText' },
	},
	scrollRoot: {
		display: 'flex',
		flexDirection: 'column',
		flexGrow: 1,
		flexShrink: 1,
		minHeight: 0,
		borderRadius: 'inherit',
	},
	// The scroller: it shrinks to the box (flex, as FF's popup lists), and UI
	// SDK keeps the focused option clear of its scroll padding.
	viewport: {
		flexGrow: 1,
		flexShrink: 1,
		minHeight: 0,
		height: 'auto',
		scrollPaddingBlock: 4,
	},
	// The options' box, the sliding highlight's offset parent; a horizontal
	// list lays them in a row.
	rows: {
		position: 'relative',
		boxSizing: 'border-box',
		display: 'flex',
		flexDirection: {
			default: 'column',
			':is([data-orientation="horizontal"] *)': 'row',
		},
		gap: { default: 2, ':is([data-orientation="horizontal"] *)': 4 },
		minWidth: 0,
		padding: 4,
	},
	// The keyboard ring on the focused option; the pointer focuses options too,
	// and draws none (`:focus-visible`).
	row: {
		width: { default: null, ':is([data-orientation="horizontal"] *)': 'auto' },
		boxShadow: {
			default: null,
			':focus-visible': ring(brand.focusRing),
		},
		outline: {
			default: 'none',
			[forced]: { default: 'none', ':focus-visible': '2px solid CanvasText' },
		},
		// Neighbouring chosen rows read as one block.
		borderEndStartRadius: {
			default: null,
			':is([data-selected]):has(+ [data-selected])': 0,
		},
		borderEndEndRadius: {
			default: null,
			':is([data-selected]):has(+ [data-selected])': 0,
		},
		borderStartStartRadius: {
			default: null,
			':is([data-selected] + [data-selected])': 0,
		},
		borderStartEndRadius: {
			default: null,
			':is([data-selected] + [data-selected])': 0,
		},
		cursor: {
			default: 'pointer',
			':is([data-disabled])': 'default',
			':is([data-readonly] *)': 'default',
		},
	},
	fixedHeight: (maxHeight: number) => ({ maxHeight }),
})
