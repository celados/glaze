import * as stylex from '@stylexjs/stylex'

import { colors, font, shape, size } from './tokens.stylex'

// The Fluid tooltip on UI SDK's Tooltip (docs/ui-sdk-migration/components/tooltip.md):
// a short inverted label (the foreground as its fill, the page as its ink), in
// the caption size, beside its trigger. UI SDK places it in the top layer and
// owns presence; the enter and exit are the anchored popup motion's `fast` tier
// (popup.stylex.ts). The shortcut is the inverted key cap.

const forced = '@media (forced-colors: active)'

export const tooltipStyles = stylex.create({
	label: {
		boxSizing: 'border-box',
		display: 'flex',
		alignItems: 'center',
		gap: 6,
		maxWidth: 'min(240px, var(--available-width, 100vw))',
		paddingBlock: 4,
		paddingInline: 8,
		margin: 0,
		borderWidth: { default: 0, [forced]: 1 },
		borderStyle: 'solid',
		borderColor: { default: 'transparent', [forced]: 'CanvasText' },
		borderRadius: shape.small,
		backgroundColor: colors.foreground,
		color: colors.background,
		fontFamily: font.sans,
		fontSize: size.caption,
		lineHeight: size.captionLine,
		fontVariationSettings: font.normal,
		textAlign: 'start',
		textWrap: 'pretty',
		whiteSpace: 'normal',
		letterSpacing: 'normal',
		textTransform: 'none',
		fontStyle: 'normal',
		fontWeight: 'normal',
		overflowWrap: 'anywhere',
		pointerEvents: 'auto',
	},
	// Composed after the inverted key cap (`kbdStyles`): the cap stays out of
	// the row's height, so it never makes the bubble taller (FF's -my-[5px]).
	shortcut: {
		marginBlock: -5,
	},
})
