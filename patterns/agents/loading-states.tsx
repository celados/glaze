import type { JSX } from '@solidjs/web'

import * as stylex from '@stylexjs/stylex'
import {
	createEffect,
	createSignal,
	createUniqueId,
	omit,
	Show,
	untrack,
} from 'solid-js'

import { prefersReducedMotion } from '../shared/media-query'
import { agentStyles as s } from './agents-styles'

export type AgentProgressProps = JSX.HTMLAttributes<HTMLSpanElement> & {
	label?: string
	elapsedSeconds?: number
	initialSeconds?: number
	running?: boolean
}

export type ReasoningTextVariant = 'cascade' | 'swap' | 'scramble'

export type ReasoningTextProps = JSX.HTMLAttributes<HTMLSpanElement> & {
	phrases?: string[]
	variant?: ReasoningTextVariant
	interval?: number
	shimmerDuration?: number
	indicator?: JSX.Element
}

const defaultPhrases = [
	'Thinking',
	'Reading the context',
	'Connecting the details',
	'Forming a response',
]
const scrambleCharacters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'

function formatElapsed(totalSeconds: number) {
	const safeSeconds = Math.max(0, totalSeconds)
	const minutes = Math.floor(safeSeconds / 60)
	const seconds = (safeSeconds % 60).toFixed(1)
	return minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`
}

export function AgentProgress(props: AgentProgressProps) {
	const [internalSeconds, setInternalSeconds] = createSignal(
		props.initialSeconds ?? 0,
	)
	createEffect(
		() => ({
			controlled: props.elapsedSeconds !== undefined,
			running: props.running ?? true,
			initialSeconds: props.initialSeconds ?? 0,
		}),
		(value) => {
			if (value.controlled || !value.running) return
			const startedAt = performance.now() - value.initialSeconds * 1000
			const timer = window.setInterval(() => {
				setInternalSeconds((performance.now() - startedAt) / 1000)
			}, 100)
			return () => window.clearInterval(timer)
		},
	)
	const rest = omit(
		props,
		'label',
		'elapsedSeconds',
		'initialSeconds',
		'running',
		'class',
	)
	const attrs = () => stylex.props(s.progressRoot)
	return (
		<span
			role="status"
			aria-label={`${props.label ?? 'Churning'}, in progress`}
			{...rest}
			{...attrs()}
			class={[attrs().class, props.class]}
		>
			<span aria-hidden="true" {...stylex.props(s.progressGrid)}>
				<span {...stylex.props(s.progressCell)} />
				<span {...stylex.props(s.progressCell, s.progressCell1)} />
				<span {...stylex.props(s.progressCell, s.progressCell2)} />
				<span {...stylex.props(s.progressCell, s.progressCell3)} />
				<span {...stylex.props(s.progressCell, s.progressCell4)} />
				<span {...stylex.props(s.progressCell, s.progressCell5)} />
				<span {...stylex.props(s.progressCell, s.progressCell6)} />
				<span {...stylex.props(s.progressCell, s.progressCell7)} />
				<span {...stylex.props(s.progressCell, s.progressCell8)} />
			</span>
			<span {...stylex.props(s.progressLabel)}>
				{props.label ?? 'Churning'}
			</span>
			<span aria-hidden="true" {...stylex.props(s.progressElapsed)}>
				{formatElapsed(props.elapsedSeconds ?? internalSeconds())}
			</span>
		</span>
	)
}

function ScramblePhrase(props: { text: string }) {
	// Seed only; the effect below animates every later text.
	const [output, setOutput] = createSignal(untrack(() => props.text))
	createEffect(
		() => props.text,
		(text) => {
			if (prefersReducedMotion()) {
				setOutput(text)
				return
			}
			let elapsed = 0
			const timer = window.setInterval(() => {
				elapsed += 35
				const settled = Math.floor((elapsed / 300) * text.length)
				setOutput(
					text
						.split('')
						.map((character, index) =>
							index < settled || character === ' '
								? character
								: scrambleCharacters[
										Math.floor(Math.random() * scrambleCharacters.length)
									],
						)
						.join(''),
				)
				if (elapsed >= 300) window.clearInterval(timer)
			}, 35)
			return () => window.clearInterval(timer)
		},
	)
	return <>{output()}</>
}

export function ReasoningText(props: ReasoningTextProps) {
	const safePhrases = () =>
		props.phrases?.length ? props.phrases : defaultPhrases
	const [index, setIndex] = createSignal(0)
	const [indicator, setIndicator] = createSignal('-')
	const statusId = `${createUniqueId()}-status`
	const rest = omit(
		props,
		'phrases',
		'variant',
		'interval',
		'shimmerDuration',
		'indicator',
		'class',
	)
	const attrs = () => stylex.props(s.reasoningRoot)
	const phrase = () => safePhrases()[index() % safePhrases().length]
	const longestPhrase = () =>
		safePhrases().reduce((longest, current) =>
			current.length > longest.length ? current : longest,
		)
	createEffect(
		() => ({
			count: safePhrases().length,
			interval: Math.max(600, props.interval ?? 1800),
		}),
		(current) => {
			const { count, interval } = current
			if (count < 2) return
			const timer = window.setInterval(
				() => setIndex((current) => (current + 1) % count),
				interval,
			)
			return () => window.clearInterval(timer)
		},
	)
	createEffect(
		() => true,
		() => {
			if (prefersReducedMotion()) return
			const frames = ['-', '\\', '|', '/']
			let frame = 0
			const timer = window.setInterval(() => {
				frame = (frame + 1) % frames.length
				setIndicator(frames[frame])
			}, 140)
			return () => window.clearInterval(timer)
		},
	)
	return (
		<span
			role="status"
			aria-live="polite"
			aria-labelledby={statusId}
			{...rest}
			{...attrs()}
			class={[attrs().class, props.class]}
		>
			<span aria-hidden="true" {...stylex.props(s.reasoningIndicator)}>
				{props.indicator ?? indicator()}
			</span>
			<span aria-hidden="true" {...stylex.props(s.reasoningPhraseGrid)}>
				<span {...stylex.props(s.reasoningMeasure)}>{longestPhrase()}…</span>
				<Show when={phrase()} keyed>
					{(current) => (
						<span
							{...stylex.props(
								s.reasoningPhrase,
								s.reasoningPhraseAnimated,
								s.loadingShimmer,
								s.shimmerDuration(`${props.shimmerDuration ?? 2.2}s`),
							)}
						>
							<Show
								when={props.variant === 'scramble'}
								fallback={`${current}…`}
							>
								<ScramblePhrase text={`${current}…`} />
							</Show>
						</span>
					)}
				</Show>
			</span>
			<span id={statusId} {...stylex.props(s.srOnly)}>
				{phrase()}
			</span>
		</span>
	)
}
