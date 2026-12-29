import {
	Progress,
	ProgressIndicator,
	ProgressTrack,
} from '@celados/glaze/progress'
import { button } from '@celados/glaze/stylex/button'
import { colors, shape, typography } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createEffect, createSignal, For } from 'solid-js'

import { text } from './shared'

const importFiles = [
	{ id: 'dawn', name: 'Dawn chorus, Øresund.wav', size: '212 MB', rate: 3 },
	{ id: 'rain', name: 'Rain on a tin roof.wav', size: '96 MB', rate: 5 },
	{ id: 'photos', name: 'Sleeve photos', size: 'Folder', rate: 6 },
]
const importStart: Record<string, number | null> = {
	dawn: 62,
	rain: 18,
	photos: null,
}

const s = stylex.create({
	root: {
		display: 'flex',
		flexDirection: 'column',
		gap: 10,
		width: '100%',
		maxWidth: 270,
	},
	head: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: 12,
	},
	list: {
		display: 'flex',
		flexDirection: 'column',
		gap: 8,
		margin: 0,
		padding: 10,
		listStyle: 'none',
		borderRadius: shape.panel,
		backgroundColor: colors.card,
	},
	line: {
		display: 'flex',
		justifyContent: 'space-between',
		gap: 12,
		marginBottom: 3,
		fontSize: typography.fontSize3,
		lineHeight: 1.3,
	},
})

/** Known sizes fill; unknown ones pulse. */
export default function FolderImport() {
	const [values, setValues] = createSignal(importStart)
	const [running, setRunning] = createSignal(false)
	const complete = () => importFiles.every((file) => values()[file.id] === 100)

	createEffect(
		() => running(),
		(on) => {
			if (!on) return
			const timer = setInterval(() => {
				setValues((current) => {
					const next = { ...current }
					const audioDone = next.dawn === 100 && next.rain === 100
					for (const file of importFiles) {
						const value = next[file.id]
						if (value === null) next[file.id] = audioDone ? 0 : null
						else next[file.id] = Math.min(100, value + file.rate)
					}
					return next
				})
			}, 140)
			return () => clearInterval(timer)
		},
	)

	const press = () => {
		if (complete()) {
			setValues(importStart)
			setRunning(false)
		} else setRunning((value) => !value)
	}

	return (
		<div {...stylex.attrs(s.root)}>
			<div {...stylex.attrs(s.head)}>
				<span {...stylex.attrs(text.stack)}>
					<span {...stylex.attrs(text.title)}>Field Recordings 2025</span>
					<span {...stylex.attrs(text.sub)}>
						{complete()
							? 'Imported to Library'
							: running()
								? 'Importing…'
								: 'Paused'}
					</span>
				</span>
				<button type="button" onClick={press} {...button({ size: 'compact' })}>
					{complete() ? 'Again' : running() ? 'Pause' : 'Resume'}
				</button>
			</div>
			<ul {...stylex.attrs(s.list)}>
				<For each={importFiles}>
					{(file) => {
						const value = () => (complete() ? 100 : values()[file.id])
						return (
							<li>
								<Progress value={value()} aria-label={file.name}>
									<span {...stylex.attrs(s.line)}>
										<span {...stylex.attrs(text.ellipsis)}>{file.name}</span>
										<span {...stylex.attrs(text.mono)}>
											{value() === null
												? 'Counting files'
												: value() === 100
													? 'Done'
													: `${value()}%`}
										</span>
									</span>
									<ProgressTrack>
										<ProgressIndicator />
									</ProgressTrack>
								</Progress>
							</li>
						)
					}}
				</For>
			</ul>
		</div>
	)
}
