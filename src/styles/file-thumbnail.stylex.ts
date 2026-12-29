import * as stylex from '@stylexjs/stylex'

import { colors, shape } from './tokens.stylex'

// Fluid Functionalism FileThumbnail (registry/default/file-thumbnail.tsx): a
// read-only square preview with a painted hairline, a spinner while a preview
// resolves and a document glyph when none can be made.
const spin = stylex.keyframes({ to: { transform: 'rotate(360deg)' } })

export const fileThumbnailStyles = stylex.create({
	// The hairline is painted over the preview: unlike a border it costs no
	// space, and pure neutral ink stays clean over every surface tint (black in
	// light, white in dark: `colors.overlayInk` is the tint direction), mixed in
	// oklab as Tailwind's `outline-black/10` is: white is not exactly L=1 there.
	root: {
		position: 'relative',
		flexShrink: 0,
		overflow: 'hidden',
		boxSizing: 'border-box',
		backgroundColor: colors.accent,
		outlineStyle: 'solid',
		outlineWidth: 1,
		outlineOffset: -1,
		outlineColor: `color-mix(in oklab, ${colors.overlayInk} 10%, transparent)`,
		borderRadius: shape.bg,
	},
	// Preflight gives `img { display: block; max-width: 100%; height: auto }`.
	image: {
		position: 'absolute',
		inset: 0,
		display: 'block',
		width: '100%',
		height: '100%',
		maxWidth: '100%',
		objectFit: 'cover',
	},
	center: {
		position: 'absolute',
		inset: 0,
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
	},
	glyph: { color: colors.mutedForeground },
	// The thin ring is mostly subtle with one quadrant accented, so the rotation
	// reads as a moving arc.
	spinner: {
		boxSizing: 'border-box',
		width: 24,
		height: 24,
		borderRadius: 'calc(infinity * 1px)',
		borderStyle: 'solid',
		borderWidth: 2,
		borderColor: colors.border,
		borderTopColor: colors.mutedForeground,
		animationName: spin,
		animationDuration: '1s',
		animationTimingFunction: 'linear',
		animationIterationCount: 'infinite',
	},
	// Preflight: `svg { display: block }` and the glyph inherits the muted color.
	svg: { display: 'block' },
	// The box and corner radius come from props; undefined adds nothing.
	sized: (px: number) => ({ width: `${px}px`, height: `${px}px` }),
	rounded: (px: number) => ({ borderRadius: `${px}px` }),
})
