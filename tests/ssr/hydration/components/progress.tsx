import { createSignal } from 'solid-js'

import {
	Progress,
	ProgressCircle,
	ProgressIndicator,
	ProgressLabel,
	ProgressTrack,
	ProgressValue,
} from '../../../../src/components/progress'

export const claim = '[data-slot^="progress"]'

export function Fixture() {
	// Set 80 moves the first bar and the ring once hydrated: the first value
	// is placed without motion, the next one springs.
	const [value, setValue] = createSignal(40)
	return (
		<div style={{ width: '320px' }}>
			<button type="button" onClick={() => setValue(80)}>
				Set 80
			</button>
			<Progress value={value()}>
				<ProgressLabel>Server upload</ProgressLabel>
				<ProgressValue />
				<ProgressTrack>
					<ProgressIndicator />
				</ProgressTrack>
			</Progress>
			<Progress value={null}>
				<ProgressLabel>Server preparing</ProgressLabel>
				<ProgressTrack>
					<ProgressIndicator />
				</ProgressTrack>
			</Progress>
			<Progress value={value()} inline>
				<ProgressCircle />
				<ProgressLabel>Server ring</ProgressLabel>
				<ProgressValue />
			</Progress>
		</div>
	)
}
