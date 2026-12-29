import {
	brand,
	colors,
	font,
	motion,
	shape,
	size,
} from '@celados/glaze/tokens.stylex'
import { danger } from '@celados/glaze/tokens/status.stylex'
import * as stylex from '@stylexjs/stylex'

const canHover = '@media (hover: hover) and (pointer: fine)'

// Styles for CodeBlock (code-block.tsx): FF's registry/default/code-block. The
// tint is see-through (7% of the text color, no border), so it holds on a page
// and inside a dialog alike; it is also the markdown code block of the typeset
// sheet, so a fenced block in a reply and a CodeBlock beside it are one design.
export const codeBlockStyles = stylex.create({
	lineNumberWidth: (width: string) => ({ width }),
	root: {
		position: 'relative',
		width: '100%',
		minWidth: 0,
		overflow: 'hidden',
		borderRadius: shape.bg,
		color: colors.foreground,
		backgroundColor: `color-mix(in oklab, currentColor 7%, transparent)`,
	},
	header: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: 8,
		height: 36,
		paddingLeft: '1em',
		paddingRight: 6,
		fontSize: size.caption,
	},
	heading: {
		minWidth: 0,
		overflow: 'hidden',
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
		color: colors.mutedForeground,
	},
	floating: { position: 'absolute', top: 6, right: 6, zIndex: 10 },
	body: {
		boxSizing: 'border-box',
		width: 'max-content',
		minWidth: '100%',
		paddingInline: '1em',
		paddingBlock: '0.75em',
		fontFamily: font.mono,
		fontSize: size.caption,
		lineHeight: 1.6,
	},
	bodyHeader: { paddingTop: 0 },
	bodyFloating: { paddingRight: 40 },
	bodyWrap: { width: '100%' },
	pre: {
		margin: 0,
		padding: 0,
		backgroundColor: 'transparent',
		font: 'inherit',
		whiteSpace: 'pre',
	},
	preWrap: { whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' },
	copy: {
		position: 'relative',
		display: 'inline-grid',
		placeItems: 'center',
		flexShrink: 0,
		width: 24,
		height: 24,
		padding: 0,
		borderWidth: 0,
		borderRadius: shape.button,
		backgroundColor: {
			default: 'transparent',
			':hover': { default: null, [canHover]: colors.hover },
		},
		color: {
			default: colors.mutedForeground,
			':hover': { default: null, [canHover]: colors.foreground },
		},
		cursor: 'pointer',
		outline: 'none',
		boxShadow: {
			default: 'none',
			':focus-visible': `0 0 0 1px ${brand.focusRing}`,
		},
		transitionProperty: 'color, background-color',
		transitionDuration: motion.colorFade,
	},
	glyphCell: {
		display: 'grid',
		placeItems: 'center',
		width: 14,
		height: 14,
	},
	glyph: {
		gridArea: '1 / 1',
		display: 'flex',
		opacity: 1,
		transform: 'scale(1)',
		filter: 'blur(0px)',
		transitionProperty: 'opacity, transform, filter',
		transitionDuration: motion.fastDuration,
		transitionTimingFunction: 'ease-out',
	},
	glyphHidden: {
		opacity: 0,
		transform: 'scale(0.6)',
		filter: 'blur(4px)',
	},
	glyphFailed: { color: danger.text },
	lineRow: { display: 'flex' },
	lineNumber: {
		flexShrink: 0,
		marginRight: 16,
		textAlign: 'right',
		userSelect: 'none',
		fontVariantNumeric: 'tabular-nums',
		color: colors.mutedForeground,
	},
	lineText: { minWidth: 0, flex: 1 },
	srOnly: {
		position: 'absolute',
		width: 1,
		height: 1,
		overflow: 'hidden',
		clipPath: 'inset(50%)',
		whiteSpace: 'nowrap',
	},
})
