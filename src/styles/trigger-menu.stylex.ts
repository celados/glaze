import * as stylex from '@stylexjs/stylex'

import {
	colors,
	font,
	layer,
	motion,
	shadows,
	shape,
	size,
} from './tokens.stylex'

// The Fluid trigger menu on UI SDK's Trigger Menu
// (docs/ui-sdk-migration/components/trigger-menu.md): suggestions that open at
// the caret when a trigger (`@`, `/`, `#`) is typed. The rows, groups and
// scrolling are Menu's (menu.stylex.ts); these are what the trigger menu adds:
// its popup surface, which never presents as a sheet (UI SDK's content carries
// no `data-presentation`), the empty line, the loading fade, the ghost hint at
// the caret and the visually hidden status. States are UI SDK's attributes:
// `data-starting-style` / `data-ending-style` on the content (the anchored
// popup motion, popup.stylex.ts), `data-empty` / `data-loading` on the empty
// part and `aria-busy` on the list.

const forced = '@media (forced-colors: active)'
const busy = ':is([aria-busy="true"])'

export const triggerMenuStyles = stylex.create({
	// The popup: Menu's surface, at least 200px, at most 320px wide and 300px
	// tall, and never more than the room UI SDK measured beside the caret.
	surface: {
		display: 'flex',
		flexDirection: 'column',
		boxSizing: 'border-box',
		minWidth: 'min(200px, var(--available-width, 100vw))',
		maxWidth: 'min(320px, var(--available-width, 100vw))',
		maxHeight: 'min(300px, var(--available-height, 100vh))',
		overflow: 'hidden',
		margin: 0,
		padding: 0,
		borderRadius: shape.menuContainer,
		backgroundColor: layer.popover,
		boxShadow: shadows.shadow3,
		borderWidth: { default: 0, [forced]: 1 },
		borderStyle: 'solid',
		borderColor: { default: 'transparent', [forced]: 'CanvasText' },
		color: colors.foreground,
		fontFamily: font.sans,
		lineHeight: 1.5,
		userSelect: 'none',
		// oxlint-disable-next-line glaze-stylex/focus-outline -- focus stays in the field; the highlighted row draws the keyboard ring
		outline: 'none',
	},
	// The listbox: rows in a column; results about to be replaced fade while a
	// newer query loads.
	list: {
		display: 'flex',
		flexDirection: 'column',
		opacity: { default: 1, [busy]: 0.6 },
		transitionProperty: 'opacity',
		transitionDuration: `calc(${motion.fastExit} * 1s)`,
		transitionTimingFunction: 'ease-out',
	},
	// Shown while nothing matches or items load: one muted line where the rows
	// would be.
	empty: {
		display: {
			default: 'none',
			':is([data-empty], [data-loading])': 'block',
		},
		paddingInline: size.itemPx,
		paddingBlock: 8,
		color: { default: colors.mutedForeground, [forced]: 'GrayText' },
		fontSize: size.text,
		lineHeight: size.bodyLine,
		textAlign: 'center',
	},
	// The arguments still to type, as ghost text at the caret (UI SDK places
	// it); it never takes the pointer.
	hint: {
		color: { default: colors.mutedForeground, [forced]: 'GrayText' },
		fontFamily: 'inherit',
		fontSize: 'inherit',
		lineHeight: 'inherit',
		whiteSpace: 'pre',
		pointerEvents: 'none',
		userSelect: 'none',
	},
	// The polite status (count, keys, loading): heard, not seen.
	status: {
		position: 'absolute',
		width: 1,
		height: 1,
		margin: -1,
		padding: 0,
		overflow: 'hidden',
		clipPath: 'inset(50%)',
		whiteSpace: 'nowrap',
		borderWidth: 0,
	},
})
