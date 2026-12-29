import * as stylex from '@stylexjs/stylex'
import { createEffect, createSignal } from 'solid-js'

import {
	ImageGeneration,
	type ImageGenerationStatus,
} from '~/patterns/agents/image-generation'

const s = stylex.create({ root: { width: '100%', maxWidth: 240 } })

// A run that fails after a moment; Try again starts it over.
export default function ImageGenerationFailed() {
	const [run, setRun] = createSignal(0)
	const [status, setStatus] = createSignal<ImageGenerationStatus>('generating')
	createEffect(run, () => {
		setStatus('generating')
		const timer = setTimeout(() => setStatus('error'), 2200)
		return () => clearTimeout(timer)
	})
	return (
		<div {...stylex.attrs(s.root)}>
			<ImageGeneration
				prompt="a lighthouse in a storm, oil painting"
				status={status()}
				onRetry={() => setRun(run() + 1)}
			/>
		</div>
	)
}
