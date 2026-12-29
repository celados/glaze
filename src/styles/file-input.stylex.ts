import * as stylex from '@stylexjs/stylex'

import { danger } from './status.stylex'
import {
	brand,
	colors,
	font,
	motion,
	shadows,
	shape,
	size,
	surfaces,
} from './tokens.stylex'

// File Input on UI SDK's FileInput
// (docs/ui-sdk-migration/dom-contract.md#file-input). FF has no upload
// component; the look comes from FF InputMessage's attachments
// (registry/default/input-message.tsx): the composer's surface-2 box whose 1px
// edge recolors in place (hover: the border, a file dragged over: the focus
// blue, a file the input refuses: the danger border), a muted glyph, the
// title and hint, and the browse button; under it, a row per file with its
// glyph, name, size and a quiet remove button.
//
// States are UI SDK's: `data-dragging`, `data-drag-accept`,
// `data-drag-reject`, `data-disabled`. A row is the list's focusable item:
// its focus ring is an outline, and nothing on it clips.

const canHover = '@media (hover: hover) and (pointer: fine)'
const forced = '@media (forced-colors: active)'
const edgeDrop = () => `0 1px 1px -0.5px ${shadows.color}`
const edge = (color: string) => `0 0 0 1px ${color}, ${edgeDrop()}`

export const fileInputStyles = stylex.create({
	/** UI SDK's root: the zone, then the list. */
	root: {
		display: 'flex',
		flexDirection: 'column',
		gap: 8,
		minWidth: 0,
		fontFamily: font.sans,
		fontSize: size.text,
		lineHeight: size.bodyLine,
		color: colors.foreground,
		opacity: { default: 1, ':is([data-disabled])': 0.5 },
	},
	/** The drop zone: the composer's box, its edge per state. */
	dropzone: {
		boxSizing: 'border-box',
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 4,
		paddingInline: 16,
		paddingBlock: 20,
		borderRadius: shape.container,
		backgroundColor: surfaces.surface2,
		boxShadow: {
			default: shadows.shadow2,
			':hover': {
				default: null,
				[canHover]: edge(colors.border),
			},
			':is([data-drag-accept])': edge(brand.focusRing),
			':is([data-drag-reject])': edge(danger.border),
			':is([data-disabled])': shadows.shadow2,
		},
		outline: { default: null, [forced]: '1px solid CanvasText' },
		textAlign: 'center',
		transitionProperty: 'box-shadow',
		transitionDuration: motion.colorFade,
	},
	/** The zone's glyph: muted, ink while files are over it. */
	glyph: {
		display: 'block',
		width: 20,
		height: 20,
		marginBottom: 4,
		color: {
			default: colors.mutedForeground,
			':is([data-dragging] > *)': colors.foreground,
		},
		transitionProperty: 'color',
		transitionDuration: motion.colorFade,
	},
	title: {
		fontVariationSettings: font.semibold,
	},
	hint: {
		fontSize: size.caption,
		lineHeight: size.captionLine,
		color: colors.mutedForeground,
	},
	/** The browse button, a step under the hint. */
	trigger: { marginTop: 8 },
	/** The rows; gone while there are no files. */
	list: {
		display: { default: 'flex', ':empty': 'none' },
		flexDirection: 'column',
		gap: 2,
		margin: 0,
		padding: 0,
	},
	/** A file's row: glyph, name, size, remove; the list's focusable item. */
	item: {
		boxSizing: 'border-box',
		display: 'flex',
		alignItems: 'center',
		gap: 8,
		minHeight: size.control,
		paddingInlineStart: 8,
		paddingInlineEnd: 4,
		borderRadius: shape.input,
		backgroundColor: {
			default: 'transparent',
			':hover': { default: null, [canHover]: colors.hover },
		},
		outlineStyle: { default: 'none', ':focus-visible': 'solid' },
		outlineWidth: 2,
		outlineOffset: -2,
		outlineColor: { default: brand.focusRing, [forced]: 'Highlight' },
		transitionProperty: 'background-color',
		transitionDuration: motion.colorFade,
	},
	itemGlyph: {
		flexShrink: 0,
		display: 'block',
		width: size.icon,
		height: size.icon,
		color: colors.mutedForeground,
	},
	name: {
		flexGrow: 1,
		minWidth: 0,
		overflow: 'hidden',
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
	},
	fileSize: {
		flexShrink: 0,
		fontSize: size.caption,
		lineHeight: size.captionLine,
		color: colors.mutedForeground,
		fontVariantNumeric: 'tabular-nums',
	},
	removeIcon: { display: 'block', width: size.icon, height: size.icon },
})
