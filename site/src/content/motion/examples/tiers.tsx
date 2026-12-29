import { text } from '@celados/glaze/stylex/text'
import {
	colors,
	font,
	media,
	motion,
	shape,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For, onSettled } from 'solid-js'

const s = stylex.create({
	demo: {
		display: 'flex',
		flexDirection: 'column',
		gap: 20,
		width: '100%',
		maxWidth: 448,
	},
	tier: { display: 'flex', flexDirection: 'column', gap: 6 },
	head: { display: 'flex', alignItems: 'baseline', gap: 8 },
	meta: { fontFamily: font.mono, fontSize: 11, lineHeight: '14px' },
	usage: {
		display: { default: 'none', '@media (min-width: 640px)': 'inline' },
		marginInlineStart: 'auto',
	},
	track: {
		display: 'flex',
		alignItems: 'center',
		width: '100%',
		height: 40,
		paddingInline: 4,
		boxSizing: 'border-box',
		borderWidth: 0,
		borderRadius: shape.round,
		backgroundColor: colors.muted,
		cursor: 'pointer',
		outline: 'none',
		boxShadow: { default: null, ':focus-visible': `0 0 0 1px ${colors.ring}` },
	},
	// The runner is the track minus one ball: translating it by its own width
	// carries the ball to the far end on a transform alone.
	runner: {
		display: 'block',
		width: 'calc(100% - 32px)',
		transitionProperty: { default: 'transform', [media.reduced]: 'none' },
	},
	end: { transform: 'translateX(100%)' },
	ball: {
		display: 'block',
		width: 32,
		height: 32,
		borderRadius: shape.round,
		backgroundColor: colors.foreground,
	},
	// Each tier's spring, as CSS runs it: its settle time and linear() curve.
	fast: {
		transitionDuration: motion.fastSpringDuration,
		transitionTimingFunction: motion.fastSpringEasing,
	},
	moderate: {
		transitionDuration: motion.moderateSpringDuration,
		transitionTimingFunction: motion.moderateSpringEasing,
	},
	slow: {
		transitionDuration: motion.slowSpringDuration,
		transitionTimingFunction: motion.slowSpringEasing,
	},
	hint: { margin: 0, textAlign: 'center' },
})

const tiers = [
	{
		name: 'fast',
		meta: '0.08s · bounce 0',
		usage: 'hover, fades',
		spring: s.fast,
	},
	{
		name: 'moderate',
		meta: '0.16s · bounce 0',
		usage: 'dropdowns, tabs',
		spring: s.moderate,
	},
	{
		name: 'slow',
		meta: '0.24s · bounce 0.12',
		usage: 'dialogs, drawers',
		spring: s.slow,
	},
]

export default function MotionTiers() {
	// The balls start at the end and spring home on mount, so the frame's
	// Replay (a fresh mount) fires all three again and they rest at the start.
	const [atEnd, setAtEnd] = createSignal(true)
	onSettled(() => {
		const frame = requestAnimationFrame(() => setAtEnd(false))
		return () => cancelAnimationFrame(frame)
	})
	return (
		<div {...stylex.attrs(s.demo)}>
			<For each={tiers}>
				{(tier) => (
					<div {...stylex.attrs(s.tier)}>
						<div {...text({}, s.head)}>
							<span {...text({ weight: 'semibold' })}>{tier.name}</span>
							<span {...text({ tone: 'muted' }, s.meta)}>{tier.meta}</span>
							<span {...text({ role: 'caption', tone: 'muted' }, s.usage)}>
								{tier.usage}
							</span>
						</div>
						<button
							type="button"
							aria-label={`Run the ${tier.name} spring`}
							onClick={() => setAtEnd((value) => !value)}
							{...stylex.attrs(s.track)}
						>
							<span {...stylex.attrs(s.runner, tier.spring, atEnd() && s.end)}>
								<span {...stylex.attrs(s.ball)} />
							</span>
						</button>
					</div>
				)}
			</For>
			<p {...text({ role: 'caption', tone: 'muted' }, s.hint)}>
				Click a track (or replay) to fire all three springs.
			</p>
		</div>
	)
}
