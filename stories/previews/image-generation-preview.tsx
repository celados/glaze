import * as stylex from '@stylexjs/stylex'
import { createEffect, createSignal, Show } from 'solid-js'

import { agentStyles as s } from '../../patterns/agents/agents-styles'
import {
	ImageGeneration,
	type ImageGenerationStatus,
} from '../../patterns/agents/image-generation'
import { imageGenerationStyles as imageStyles } from '../../patterns/agents/image-generation-styles'
import { ReplayButton } from './replay-button'

// ImageGeneration (patterns/agents) on a scripted run, restored from
// 0b602f58^ stories/previews/agents-media-preview.tsx.

function GeneratedArtwork() {
	return (
		<svg
			viewBox="0 0 800 600"
			aria-hidden="true"
			{...stylex.props(imageStyles.mediaChild)}
			preserveAspectRatio="xMidYMid slice"
		>
			<defs>
				<linearGradient id="image-sky" x1="0" y1="0" x2="1" y2="1">
					<stop offset="0" stop-color="#191b33" />
					<stop offset="0.48" stop-color="#60538d" />
					<stop offset="1" stop-color="#e59b7b" />
				</linearGradient>
				<linearGradient id="image-ground" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stop-color="#314946" />
					<stop offset="1" stop-color="#101817" />
				</linearGradient>
				<radialGradient id="image-glow">
					<stop offset="0" stop-color="#ffe6b2" stop-opacity="0.95" />
					<stop offset="1" stop-color="#efb47e" stop-opacity="0" />
				</radialGradient>
			</defs>
			<rect width="800" height="600" fill="url(#image-sky)" />
			<circle cx="570" cy="210" r="150" fill="url(#image-glow)" />
			<circle cx="570" cy="210" r="54" fill="#ffe5ad" />
			<path
				d="M0 395 120 314l92 54 132-143 116 126 78-66 92 88 170-61v288H0Z"
				fill="#283d43"
				opacity="0.9"
			/>
			<path
				d="M0 432 118 376l99 73 115-97 107 92 112-52 108 68 141-48v188H0Z"
				fill="url(#image-ground)"
			/>
			<path
				d="M0 505c116-44 190-32 280 6 103 44 212 47 330-7 68-31 126-37 190-28v124H0Z"
				fill="#13201f"
			/>
			<g fill="#c9d7c3" opacity="0.65">
				<circle cx="108" cy="142" r="2" />
				<circle cx="168" cy="102" r="1.5" />
				<circle cx="248" cy="154" r="2" />
				<circle cx="332" cy="84" r="1.5" />
				<circle cx="414" cy="138" r="2" />
			</g>
		</svg>
	)
}

function GenerationDemo(props: { replay: () => void; fail?: boolean }) {
	const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
	const [status, setStatus] = createSignal<ImageGenerationStatus>(
		reduced ? (props.fail ? 'error' : 'complete') : 'queued',
	)
	createEffect(
		() => reduced,
		(reduce) => {
			if (reduce) return
			const timers = [
				window.setTimeout(() => setStatus('generating'), 500),
				...(props.fail
					? [window.setTimeout(() => setStatus('error'), 2400)]
					: [
							window.setTimeout(() => setStatus('refining'), 3000),
							window.setTimeout(() => setStatus('complete'), 5200),
						]),
			]
			return () => timers.forEach(window.clearTimeout)
		},
	)
	return (
		<div {...stylex.props(imageStyles.root)}>
			<ImageGeneration
				label="A quiet mountain landscape at sunset"
				prompt="a quiet mountain landscape at sunset"
				resolution="1024 × 1024"
				status={status()}
				onRetry={props.replay}
			>
				<GeneratedArtwork />
			</ImageGeneration>
			<ReplayButton inline onClick={props.replay} />
		</div>
	)
}
/** `fail`: the run errors after generating, and Try again replays it. */
export function ImageGenerationPreview(props: { fail?: boolean }) {
	const [run, setRun] = createSignal(1)
	return (
		<div {...stylex.props(s.mediaPreview)}>
			<Show when={run()} keyed>
				{(_run) => (
					<GenerationDemo fail={props.fail} replay={() => setRun(run() + 1)} />
				)}
			</Show>
		</div>
	)
}
