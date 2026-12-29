import { colors, font, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

// Styles for Editable (index.tsx), restored from the deleted
// src/styles/editable.stylex.ts (0b602f58^). The Fluid Functionalism field box
// already is an in-place editor: the hairline at rest (the preview reads as text
// in it), the hover fill (it invites a click), the darker border while editing.
// The box, the bare input, the glyph buttons and the success tick are Glaze's
// control frame (`@celados/glaze/stylex/control-frame`); only what the frame does
// not hold lives here.
export const editableStyles = stylex.create({
	// The value as text, where the input sits while editing. `hidden` while
	// editing: the display below would otherwise win over the attribute.
	preview: {
		display: { default: 'block', ':is([hidden])': 'none' },
		flexGrow: 1,
		minWidth: 0,
		overflow: 'hidden',
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
		fontSize: size.text,
		// The box's height inside its border: the text centers as the input's.
		lineHeight: `calc(${size.control} - 2px)`,
		fontVariationSettings: font.normal,
		color: {
			default: colors.foreground,
			':is([data-placeholder-shown])': colors.mutedForeground,
		},
		cursor: {
			default: 'text',
			':is([data-readonly], [data-disabled])': 'default',
		},
		// oxlint-disable-next-line glaze-stylex/focus-outline -- the frame draws the focus border (`box`, the control's `:focus-visible`)
		outline: 'none',
	},
	// The input keeps its place in the frame while previewing, `hidden`.
	hideable: { display: { default: 'block', ':is([hidden])': 'none' } },
	// The form field: out of sight and out of the pointer's way, still focusable
	// (UI SDK's hidden inputs take the same shape).
	formField: {
		position: 'absolute',
		width: 1,
		height: 1,
		margin: -1,
		padding: 0,
		borderWidth: 0,
		overflow: 'hidden',
		clipPath: 'inset(50%)',
		whiteSpace: 'nowrap',
		opacity: 0,
		pointerEvents: 'none',
	},
	// Edit, then save and cancel, 2px apart at the box's trailing edge.
	triggers: { display: 'flex', flexShrink: 0, alignItems: 'center', gap: 2 },
	// A trigger the state hides keeps hidden: the frame's action sets `display`.
	trigger: { display: { default: 'flex', ':is([hidden])': 'none' } },
	// Save sits before Cancel: only the last button takes the edge offset.
	inner: { marginInlineEnd: 0 },
})
