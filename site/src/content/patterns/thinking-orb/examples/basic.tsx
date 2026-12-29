import { button } from '@celados/glaze/stylex/button'
import { colors } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

import { ThinkingOrb, type OrbState } from '~/patterns/effects/thinking-orb'

const s = stylex.create({
	stack: {
		display: 'flex',
		flexDirection: 'column',
		gap: 24,
		width: 'min(100%, 560px)',
	},
	grid: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 },
	orb: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 12,
		padding: 16,
		borderRadius: 16,
		backgroundColor: colors.card,
		color: colors.mutedForeground,
		fontSize: 12,
		textTransform: 'capitalize',
	},
	row: { display: 'flex', justifyContent: 'center', gap: 12 },
})

const states: OrbState[] = [
	'working',
	'searching',
	'solving',
	'listening',
	'connecting',
	'weaving',
	'composing',
	'breathing',
	'shaping',
]

export default function ThinkingOrbBasic() {
	const [paused, setPaused] = createSignal(false)
	const [size, setSize] = createSignal<20 | 64>(64)
	return (
		<div {...stylex.attrs(s.stack)}>
			<div {...stylex.attrs(s.grid)}>
				<For each={states}>
					{(state) => (
						<div {...stylex.attrs(s.orb)}>
							<ThinkingOrb state={state} size={size()} paused={paused()} />
							<span>{state}</span>
						</div>
					)}
				</For>
			</div>
			<div {...stylex.attrs(s.row)}>
				<button
					type="button"
					onClick={() => setPaused(!paused())}
					{...button({ variant: 'secondary' })}
				>
					{paused() ? 'Resume' : 'Pause'}
				</button>
				<button
					type="button"
					onClick={() => setSize(size() === 64 ? 20 : 64)}
					{...button({ variant: 'secondary' })}
				>
					{size() === 64 ? 'Inline size' : 'Avatar size'}
				</button>
			</div>
		</div>
	)
}
