import { Button } from '@celados/glaze/button'
import * as stylex from '@stylexjs/stylex'

import { createTour, Tour } from '~/patterns/blocks/tour'

const c = stylex.create({
	row: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
})

export default function TourBasic() {
	let create: HTMLElement | undefined
	let share: HTMLElement | undefined
	const tour = createTour({
		steps: [
			{
				id: 'intro',
				title: 'Welcome to your workspace',
				description:
					'A quick look at where things live. It takes three steps; skip it any time.',
			},
			{
				id: 'create',
				target: () => create,
				title: 'Create',
				description: 'Start a project from here. Templates are one click away.',
			},
			{
				id: 'share',
				target: () => share,
				align: 'end',
				title: 'Share',
				description: 'Invite people to the project once it is ready.',
			},
		],
	})
	return (
		<div {...stylex.props(c.row)}>
			<Button
				label="Start tour"
				onClick={(event) => {
					tour.start({ returnFocus: event.currentTarget })
				}}
			/>
			<Button
				ref={(element) => (create = element)}
				variant="secondary"
				label="Create project"
			/>
			<Button
				ref={(element) => (share = element)}
				variant="tertiary"
				label="Share"
			/>
			<Tour tour={tour} />
		</div>
	)
}
