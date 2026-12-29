import {
	Progress,
	ProgressIndicator,
	ProgressLabel,
	ProgressTrack,
	ProgressValue,
} from '@celados/glaze/progress'
import { button } from '@celados/glaze/stylex/button'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({
	column: {
		display: 'flex',
		flexDirection: 'column',
		gap: 16,
		width: 320,
		maxWidth: '100%',
	},
	row: { display: 'flex', justifyContent: 'space-between' },
	buttons: { display: 'flex', gap: 8 },
})

export default function ProgressBasic() {
	const [value, setValue] = createSignal(40)
	return (
		<div {...stylex.props(s.column)}>
			<Progress value={value()}>
				<div {...stylex.props(s.row)}>
					<ProgressLabel>Uploading</ProgressLabel>
					<ProgressValue />
				</div>
				<ProgressTrack>
					<ProgressIndicator />
				</ProgressTrack>
			</Progress>
			<div {...stylex.props(s.buttons)}>
				<button
					type="button"
					{...button({ variant: 'secondary' })}
					onClick={() => setValue((v) => Math.max(0, v - 20))}
				>
					Back
				</button>
				<button
					type="button"
					{...button({ variant: 'secondary' })}
					onClick={() => setValue((v) => Math.min(100, v + 20))}
				>
					Advance
				</button>
			</div>
		</div>
	)
}
