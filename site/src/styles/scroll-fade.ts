import * as stylex from '@stylexjs/stylex'

/**
 * FF's scroll-fade on a Glaze ScrollArea root: the clipped edges dissolve over
 * up to 24px, each fade only as tall as the content past that edge, from the
 * root's `--scroll-area-overflow-y-*` (UI SDK), so a list at rest at the top
 * has no top fade. UI SDK registers those variables non-inheriting, so the
 * fade takes them with `inherit`: on the root its own inline values win, and
 * on a viewport (a child of the root) it reads the root's.
 */
export const scrollFade = stylex.create({
	y: {
		'--scroll-area-overflow-y-start': 'inherit',
		'--scroll-area-overflow-y-end': 'inherit',
		maskImage:
			'linear-gradient(to bottom, transparent, #000 min(24px, var(--scroll-area-overflow-y-start, 0px)), #000 calc(100% - min(24px, var(--scroll-area-overflow-y-end, 0px))), transparent)',
	},
})
