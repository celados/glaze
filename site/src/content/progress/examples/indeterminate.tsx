import {
	Progress,
	ProgressCircle,
	ProgressIndicator,
	ProgressLabel,
	ProgressTrack,
} from '@celados/glaze/progress'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	column: {
		display: 'flex',
		flexDirection: 'column',
		gap: 24,
		width: 320,
		maxWidth: '100%',
	},
})

export default function ProgressIndeterminate() {
	return (
		<div {...stylex.attrs(s.column)}>
			<Progress value={null}>
				<ProgressLabel>Preparing export</ProgressLabel>
				<ProgressTrack>
					<ProgressIndicator />
				</ProgressTrack>
			</Progress>
			<Progress value={null} inline>
				<ProgressCircle />
				<ProgressLabel>Connecting</ProgressLabel>
			</Progress>
		</div>
	)
}
