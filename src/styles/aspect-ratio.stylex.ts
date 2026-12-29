import * as stylex from '@stylexjs/stylex'

// beUI AspectRatio (components/motion/aspect-ratio.tsx) as style recipes: a
// relatively positioned, clipped frame whose height follows its width, and a
// fill layer for the media or content inside it. beUI's frame element and its
// absolute content layer are the application's own elements here.
export const aspectRatioStyles = stylex.create({
	frame: {
		position: 'relative',
		boxSizing: 'border-box',
		width: '100%',
		minWidth: 0,
		overflow: 'hidden',
	},
	// A dynamic style: the ratio rides on one inline custom property, so any
	// positive number (16 / 9, 1.618) works without a class per value. The
	// property is spelled in lowercase: `stylex.props` kebab-cases the names of
	// generated variables (`--x-aspectRatio`), which then no longer match the
	// rule's `var()`.
	ratio: (ratio: number) => ({
		aspectRatio: 'var(--aspect-ratio)',
		'--aspect-ratio': ratio,
	}),
	cover: { objectFit: 'cover' },
	contain: { objectFit: 'contain' },
	fill: { objectFit: 'fill' },
	none: { objectFit: 'none' },
	layer: {
		position: 'absolute',
		inset: 0,
		display: 'block',
		boxSizing: 'border-box',
		width: '100%',
		height: '100%',
		maxWidth: 'none',
	},
})
