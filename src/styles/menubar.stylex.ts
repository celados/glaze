import * as stylex from '@stylexjs/stylex'

import { brand, colors, font, shape, size } from './tokens.stylex'

// The Fluid menubar on UI SDK's Menubar
// (docs/ui-sdk-migration/components/menubar.md). FF has no menubar; the bar is
// a quiet row of ghost triggers (muted text, the hover fill under the pointer),
// and the open menu's trigger takes the menu row's soft brand highlight, so the
// trigger and its popup read as one. States are UI SDK's attributes:
// `data-orientation` on the bar, `data-open` and `aria-disabled` on a trigger.
// The popups and their rows are Menu's (menu.stylex.ts).

const forced = '@media (forced-colors: active)'
const canHover = '@media (hover: hover) and (pointer: fine)'
const tailwindEase = 'cubic-bezier(0.4, 0, 0.2, 1)'
const open = ':is([data-open])'
const disabled = ':is([aria-disabled="true"])'
const hover = ':hover:not([aria-disabled="true"])'
const vertical = ':is([data-orientation="vertical"])'

export const menubarStyles = stylex.create({
	/**
	 * UI SDK's `Menubar`: a row, or a column while `data-orientation` is
	 * vertical.
	 */
	bar: {
		display: 'flex',
		flexDirection: { default: 'row', [vertical]: 'column' },
		alignItems: { default: 'center', [vertical]: 'stretch' },
		gap: 2,
		boxSizing: 'border-box',
		fontFamily: font.sans,
		fontSize: size.text,
		lineHeight: size.bodyLine,
		color: colors.foreground,
	},
	/** A `MenuTrigger` in the bar: a ghost button, lit while its menu is open. */
	trigger: {
		display: 'inline-flex',
		flexShrink: 0,
		alignItems: 'center',
		gap: size.gap,
		boxSizing: 'border-box',
		height: size.control,
		margin: 0,
		paddingBlock: 0,
		paddingInline: size.itemPx,
		borderWidth: 0,
		borderRadius: shape.menuItem,
		fontFamily: 'inherit',
		fontSize: 'inherit',
		lineHeight: 'inherit',
		textAlign: 'start',
		whiteSpace: 'nowrap',
		color: {
			default: colors.mutedForeground,
			[open]: colors.foreground,
			[forced]: { default: 'ButtonText', [open]: 'HighlightText' },
		},
		backgroundColor: {
			default: 'transparent',
			[hover]: { default: null, [canHover]: colors.hover },
			[open]: colors.hover,
			[forced]: { default: 'ButtonFace', [open]: 'Highlight' },
		},
		boxShadow: {
			default: null,
			':focus-visible': `inset 0 0 0 1px ${brand.focusRing}`,
		},
		// oxlint-disable-next-line glaze-stylex/focus-outline -- the keyboard ring is the inset box-shadow above (an outline under forced colors)
		outline: {
			default: 'none',
			[forced]: { default: 'none', ':focus-visible': '2px solid CanvasText' },
		},
		outlineOffset: -2,
		opacity: { default: 1, [disabled]: 0.5 },
		cursor: { default: 'pointer', [disabled]: 'default' },
		userSelect: 'none',
		transitionProperty: 'color, background-color, box-shadow',
		transitionDuration: '80ms',
		transitionTimingFunction: tailwindEase,
	},
})
