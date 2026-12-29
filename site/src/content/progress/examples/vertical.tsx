import {
	Progress,
	ProgressIndicator,
	ProgressLabel,
	ProgressTrack,
	ProgressValue,
} from '@celados/glaze/progress'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

const s = stylex.create({
	tall: { height: 160 },
})

const days = [
	{ day: 'Mon', value: 30 },
	{ day: 'Tue', value: 70 },
	{ day: 'Wed', value: 55 },
	{ day: 'Thu', value: 90 },
]

export default function ProgressVertical() {
	return (
		<For each={days}>
			{(item) => (
				<Progress value={item.value} orientation="vertical" styles={s.tall}>
					<ProgressLabel>{item.day}</ProgressLabel>
					<ProgressTrack>
						<ProgressIndicator />
					</ProgressTrack>
					<ProgressValue />
				</Progress>
			)}
		</For>
	)
}
