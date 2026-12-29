import { colors, typography } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

import { Parallax, ScrollProgress } from '~/patterns/effects/scroll-effects'

const s = stylex.create({
	stage: {
		position: 'relative',
		width: 'min(100%, 420px)',
		height: 220,
		overflow: 'hidden',
		borderRadius: 16,
		backgroundColor: colors.muted,
	},
	layer: {
		position: 'absolute',
		insetInline: 0,
		display: 'flex',
		justifyContent: 'center',
	},
	far: { top: 40 },
	near: { top: 110 },
	sun: {
		width: 72,
		height: 72,
		borderRadius: 999,
		backgroundColor: 'oklch(80% 0.15 70)',
	},
	hill: {
		width: '140%',
		height: 200,
		borderRadius: '50%',
		backgroundColor: colors.foreground,
		opacity: 0.85,
	},
	progress: {
		position: 'absolute',
		top: 12,
		right: 12,
		display: 'flex',
		alignItems: 'center',
		gap: 8,
		fontSize: typography.fontSize2,
		color: colors.mutedForeground,
	},
})

export default function ParallaxExample() {
	return (
		<div {...stylex.props(s.stage)}>
			<Parallax speed={-0.4} styles={[s.layer, s.far]}>
				<div {...stylex.props(s.sun)} />
			</Parallax>
			<Parallax speed={0.15} styles={[s.layer, s.near]}>
				<div {...stylex.props(s.hill)} />
			</Parallax>
			<div {...stylex.props(s.progress)}>
				Page
				<ScrollProgress variant="circle" size={28} thickness={3} />
			</div>
		</div>
	)
}
