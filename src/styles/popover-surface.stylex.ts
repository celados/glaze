import * as stylex from '@stylexjs/stylex'

import { colors, font, shape, size, zIndex } from './tokens.stylex'

// The primitive Popover's panel. FF has no general popover; this is its
// ColorPickerPopover panel (registry/default/color-picker.tsx) without the
// picker: a container-radius surface two levels above where it opens with the
// level-3 shadow (set by the binding from the surface ladder), the 12px (p-3)
// inset, and the portal's own font and ink, since a portal does not inherit
// the page's.
export const popoverSurfaceStyles = stylex.create({
	// Zag copies the content's z-index onto its positioner inline.
	positioner: { zIndex: zIndex.popup },
	// Popover / HoverCard / Tour panels (0.12.0): the frame carries the surface,
	// radius, shadow and the max height from the available space, and `styles`
	// applies to it; the padded body scrolls inside a Glaze ScrollArea and
	// takes `contentStyles`.
	frame: {
		zIndex: zIndex.popup,
		display: 'flex',
		flexDirection: 'column',
		boxSizing: 'border-box',
		minWidth: 0,
		// Set on the element by UI SDK.
		maxWidth: 'min(320px, var(--available-width, 100vw))',
		// Set on the element by UI SDK.
		maxHeight: 'var(--available-height)',
		overflow: 'hidden',
		borderRadius: shape.container,
		fontFamily: font.sans,
		fontSize: size.text,
		lineHeight: size.bodyLine,
		color: colors.foreground,
		// oxlint-disable-next-line glaze-stylex/focus-outline -- popover content, tabIndex=-1 programmatic focus only
		outline: 'none',
	},
	scrollRoot: {
		borderRadius: 'inherit',
		display: 'flex',
		flexDirection: 'column',
		minHeight: 0,
		flexGrow: 1,
		flexShrink: 1,
		flexBasis: 'auto',
		maxHeight: 'inherit',
	},
	viewport: { height: 'auto', maxHeight: 'inherit' },
	body: {
		position: 'relative',
		display: 'flex',
		flexDirection: 'column',
		gap: 4,
		boxSizing: 'border-box',
		minWidth: 0,
		padding: 12,
	},
	title: {
		margin: 0,
		fontSize: size.text,
		fontWeight: 'inherit',
		lineHeight: size.bodyLine,
		color: colors.foreground,
		fontVariationSettings: font.semibold,
	},
	description: {
		margin: 0,
		fontSize: size.text,
		lineHeight: size.bodyLine,
		color: colors.mutedForeground,
		textWrap: 'pretty',
	},
})
