import * as stylex from '@stylexjs/stylex'

import { colors, font, size } from './tokens.stylex'

// Separator in the Fluid Functionalism look on UI SDK's Separator
// (docs/ui-sdk-migration/components/separator.md): FF's hairline (the menu's
// and the card's divider), the border ink at 60%. UI SDK's `data-orientation`
// picks the axis; a vertical line takes its row's height (`align-self:
// stretch`, the page's Styling section). Forced colors draw it in CanvasText.

const forced = '@media (forced-colors: active)'
const vertical = ':is([data-orientation="vertical"])'

export const separatorStyles = stylex.create({
	root: {
		flexShrink: 0,
		alignSelf: { default: null, [vertical]: 'stretch' },
		boxSizing: 'border-box',
		width: { default: 'auto', [vertical]: 1 },
		height: { default: 1, [vertical]: 'auto' },
		margin: 0,
		borderWidth: 0,
		backgroundColor: {
			default: `color-mix(in oklab, ${colors.border} 60%, transparent)`,
			[forced]: 'CanvasText',
		},
	},
	// `inset`: the line keeps one gap from the ends of its axis.
	inset: {
		marginInline: { default: 8, [vertical]: 0 },
		marginBlock: { default: 0, [vertical]: 4 },
	},
	// `label` (FF's FieldSeparator with text): a 20px row, the label centered
	// between two full-ink rules 8px from it. The rules are the row's own
	// pseudo-elements, so the label masks nothing and sits on any surface.
	labelled: {
		display: 'flex',
		alignItems: 'center',
		gap: 8,
		width: 'auto',
		height: 20,
		backgroundColor: 'transparent',
		'::before': {
			content: '""',
			flexGrow: 1,
			height: 1,
			backgroundColor: { default: colors.border, [forced]: 'CanvasText' },
		},
		'::after': {
			content: '""',
			flexGrow: 1,
			height: 1,
			backgroundColor: { default: colors.border, [forced]: 'CanvasText' },
		},
	},
	label: {
		flexShrink: 0,
		fontFamily: font.sans,
		fontSize: size.caption,
		lineHeight: size.captionLine,
		fontVariationSettings: font.normal,
		whiteSpace: 'nowrap',
		color: { default: colors.mutedForeground, [forced]: 'CanvasText' },
	},
	// `strong`: the full border ink.
	strong: {
		backgroundColor: { default: colors.border, [forced]: 'CanvasText' },
	},
})
