import {
	Progress,
	ProgressCircle,
	ProgressLabel,
	ProgressValue,
} from '@celados/glaze/progress'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: 16 },
})

const files = [
	{ name: 'brand-guide.pdf', value: 25 },
	{ name: 'photos.zip', value: 60 },
	{ name: 'notes.md', value: 100 },
]

export default function ProgressRing() {
	return (
		<div {...stylex.props(s.column)}>
			<For each={files}>
				{(file) => (
					<Progress value={file.value} inline>
						<ProgressCircle />
						<ProgressLabel>{file.name}</ProgressLabel>
						<ProgressValue />
					</Progress>
				)}
			</For>
		</div>
	)
}
