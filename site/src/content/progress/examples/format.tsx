import {
	Progress,
	ProgressIndicator,
	ProgressLabel,
	ProgressTrack,
	ProgressValue,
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
	row: { display: 'flex', justifyContent: 'space-between' },
})

export default function ProgressFormat() {
	return (
		<div {...stylex.attrs(s.column)}>
			<Progress
				value={3}
				min={1}
				max={5}
				format={(step: number) => `Step ${step} of 5`}
			>
				<div {...stylex.attrs(s.row)}>
					<ProgressLabel>Account setup</ProgressLabel>
					<ProgressValue />
				</div>
				<ProgressTrack>
					<ProgressIndicator />
				</ProgressTrack>
			</Progress>
			<Progress
				value={120}
				max={250}
				format={{ style: 'unit', unit: 'gigabyte' }}
				color="success"
			>
				<div {...stylex.attrs(s.row)}>
					<ProgressLabel>Download</ProgressLabel>
					<ProgressValue />
				</div>
				<ProgressTrack>
					<ProgressIndicator />
				</ProgressTrack>
			</Progress>
		</div>
	)
}
