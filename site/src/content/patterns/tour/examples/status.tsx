import { Button } from '@celados/glaze/button'
import { colors, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import { createTour, Tour, type TourStatus } from '~/patterns/blocks/tour'

const c = stylex.create({
	row: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
	status: { fontSize: size.caption, color: colors.mutedForeground },
})

export default function TourStatusExample() {
	let search: HTMLElement | undefined
	const [status, setStatus] = createSignal<TourStatus>('idle')
	const tour = createTour({
		steps: [
			{
				id: 'search',
				target: () => search,
				side: 'right',
				title: 'Search',
				description: 'Find any file, person or setting from here.',
			},
			{
				id: 'done',
				title: 'You are set',
				description: 'Start the tour again from Help whenever you need it.',
			},
		],
		onStatusChange: (next) => {
			setStatus(next)
		},
	})
	return (
		<div {...stylex.props(c.row)}>
			<Button
				variant="secondary"
				label="Show me around"
				onClick={(event) => {
					tour.start({ returnFocus: event.currentTarget })
				}}
			/>
			<Button
				ref={(element) => (search = element)}
				variant="tertiary"
				label="Search"
			/>
			<span {...stylex.props(c.status)}>Tour: {status()}</span>
			<Tour tour={tour} labels={{ finish: 'Done', skip: 'Not now' }} />
		</div>
	)
}
