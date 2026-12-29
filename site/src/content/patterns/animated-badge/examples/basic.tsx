import * as stylex from '@stylexjs/stylex'
import { createSignal, For, onSettled } from 'solid-js'

import { AnimatedBadge } from '~/patterns/effects/animated-badge'
import type { AnimatedBadgeStatus } from '~/patterns/effects/animated-badge/motion'

const s = stylex.create({
	column: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 24,
	},
	stage: {
		display: 'flex',
		height: 64,
		alignItems: 'center',
		justifyContent: 'center',
	},
	grid: {
		display: 'grid',
		gridTemplateColumns: {
			default: 'repeat(2, minmax(0, 1fr))',
			'@media (min-width: 640px)': 'repeat(3, minmax(0, 1fr))',
		},
		gap: 8,
	},
})

const cycle: { status: AnimatedBadgeStatus; label: string }[] = [
	{ status: 'loading', label: 'Syncing' },
	{ status: 'success', label: 'Synced' },
	{ status: 'warning', label: 'Review' },
	{ status: 'danger', label: 'Failed' },
]
const samples: { status: AnimatedBadgeStatus; label: string }[] = [
	{ status: 'neutral', label: 'Queued' },
	{ status: 'info', label: 'Live' },
	{ status: 'loading', label: 'Indexing' },
	{ status: 'success', label: 'Verified' },
	{ status: 'warning', label: 'Pending' },
	{ status: 'danger', label: 'Blocked' },
]

export default function AnimatedBadgeBasic() {
	const [index, setIndex] = createSignal(0)
	onSettled(() => {
		const timer = setInterval(
			() => setIndex((i) => (i + 1) % cycle.length),
			1600,
		)
		return () => clearInterval(timer)
	})
	return (
		<div {...stylex.attrs(s.column)}>
			<div {...stylex.attrs(s.stage)}>
				<AnimatedBadge
					status={cycle[index()]!.status}
					size="md"
					aria-live="polite"
				>
					{cycle[index()]!.label}
				</AnimatedBadge>
			</div>
			<div {...stylex.attrs(s.grid)}>
				<For each={samples}>
					{(sample) => (
						<AnimatedBadge status={sample.status} size="sm">
							{sample.label}
						</AnimatedBadge>
					)}
				</For>
			</div>
		</div>
	)
}
