import * as stylex from '@stylexjs/stylex'
import { createEffect, createSignal, For, Show } from 'solid-js'

import type { AnimatedBadgeStatus } from '../../patterns/effects/animated-badge/motion'

import { AnimatedBadge } from '../../patterns/effects/animated-badge'
import { loaderVariants } from '../../patterns/effects/loader/motion'
import {
	AnimatedNumber,
	ChromaticTextReveal,
	DigitSwap,
	Loader,
	NumberTicker,
	TextCascade,
	TextReveal,
	TextScramble,
	TextShimmer,
} from '../../patterns/effects/text-motion'
import { textPreviewStyles as s } from './text-previews.stylex'
function cycle(tick: () => void, milliseconds: number) {
	createEffect(
		() => milliseconds,
		(ms) => {
			const timer = window.setInterval(tick, ms)
			return () => clearInterval(timer)
		},
	)
}
export function TextRevealPreview() {
	const [key, setKey] = createSignal(1)
	return (
		<div {...stylex.props(s.reveal)}>
			<Show when={key()} keyed>
				{(_key) => (
					<div {...stylex.props(s.revealText)}>
						<TextReveal
							as="h2"
							text={['Motion that feels', 'considered.']}
							class={stylex.props(s.heading).class}
						/>
						<TextReveal
							text="Word by word, with a soft blur."
							delay={0.9}
							stagger={0.05}
							blur={6}
							yOffset="20%"
							class={stylex.props(s.small).class}
						/>
					</div>
				)}
			</Show>
			<button
				type="button"
				{...stylex.props(s.replay)}
				onClick={() => setKey((k) => k + 1)}
			>
				Replay
			</button>
		</div>
	)
}
export function TextScramblePreview() {
	const phrases = [
			'Inspecting the repository',
			'Running the checks',
			'Preparing the update',
		],
		[index, setIndex] = createSignal(0)
	return (
		<div {...stylex.props(s.reveal)}>
			<TextScramble
				text={phrases[index()]}
				class={stylex.props(s.scramble).class}
			/>
			<button
				type="button"
				{...stylex.props(s.replay)}
				onClick={() => setIndex((i) => (i + 1) % phrases.length)}
			>
				Next phrase
			</button>
		</div>
	)
}
export function TextCascadePreview() {
	const phrases = ['Install skills', 'Open settings', 'Ship updates'],
		[index, setIndex] = createSignal(0)
	cycle(() => setIndex((i) => (i + 1) % phrases.length), 2400)
	return (
		<div {...stylex.props(s.center)}>
			<p {...stylex.props(s.cascade)}>
				<TextCascade text={phrases[index()]} />
			</p>
		</div>
	)
}
export function TextShimmerPreview() {
	return (
		<div {...stylex.props(s.textStack)}>
			<TextShimmer class={stylex.props(s.shimmer).class}>
				Loading projects…
			</TextShimmer>
			<TextShimmer duration={1.5} class={stylex.props(s.shimmerSmall).class}>
				Faster shimmer
			</TextShimmer>
		</div>
	)
}
const chromaticWords = ['natural.', 'intentional.', 'alive.']
export function ChromaticTextRevealPreview() {
	return (
		<div {...stylex.props(s.chromaticContainer)}>
			<ChromaticTextReveal
				prefix="Motion that feels"
				words={chromaticWords}
				startOnView={false}
				class={stylex.props(s.chromatic).class}
			/>
		</div>
	)
}
export function AnimatedNumberPreview() {
	return (
		<div {...stylex.props(s.column)}>
			<p {...stylex.props(s.label)}>Monthly recurring revenue</p>
			<div {...stylex.props(s.number)}>
				<AnimatedNumber
					value={129480}
					format={(n) => `$${Math.round(n).toLocaleString()}`}
				/>
			</div>
			<p {...stylex.props(s.success)}>+12.4% vs last month</p>
		</div>
	)
}
export function NumberTickerPreview() {
	const [value, setValue] = createSignal(48273)
	cycle(() => setValue((v) => v + Math.floor(Math.random() * 50)), 2500)
	return (
		<div {...stylex.props(s.column)}>
			<p {...stylex.props(s.label)}>Active users</p>
			<NumberTicker
				value={value()}
				prefix=""
				class={stylex.props(s.number).class}
				format={(n) => n.toLocaleString()}
			/>
			<p {...stylex.props(s.label)}>live · updates every 2.5s</p>
		</div>
	)
}
export function DigitSwapPreview() {
	const [revealed, setRevealed] = createSignal(false)
	return (
		<div {...stylex.props(s.cardNumber)}>
			<div {...stylex.props(s.revealText)}>
				<span {...stylex.props(s.label)}>Card number</span>
				<DigitSwap
					value={revealed() ? '4242 4242 4242 0806' : '•••• •••• •••• 0806'}
					animationKey={revealed() ? 'revealed' : 'masked'}
					direction={revealed() ? 'up' : 'down'}
					suffixLength={4}
					glyphStyles={revealed() ? s.foreground : s.muted}
					suffixStyles={s.foreground}
					class={stylex.props(s.digits).class}
				/>
			</div>
			<button
				type="button"
				aria-label={
					revealed() ? 'Animate masked number' : 'Animate card number'
				}
				aria-pressed={revealed() ? 'true' : 'false'}
				{...stylex.props(s.animate)}
				onClick={() => setRevealed((v) => !v)}
			>
				Animate
			</button>
		</div>
	)
}
const badgeStates: { status: AnimatedBadgeStatus; label: string }[] = [
	{ status: 'loading', label: 'Syncing' },
	{ status: 'success', label: 'Synced' },
	{ status: 'warning', label: 'Review' },
	{ status: 'danger', label: 'Failed' },
]
const badgeSamples: { status: AnimatedBadgeStatus; label: string }[] = [
	{ status: 'neutral', label: 'Queued' },
	{ status: 'info', label: 'Live' },
	{ status: 'loading', label: 'Indexing' },
	{ status: 'success', label: 'Verified' },
	{ status: 'warning', label: 'Pending' },
	{ status: 'danger', label: 'Blocked' },
]
export function AnimatedBadgePreview() {
	const [index, setIndex] = createSignal(0)
	cycle(() => setIndex((i) => (i + 1) % badgeStates.length), 1600)
	return (
		<div {...stylex.props(s.badges)}>
			<div {...stylex.props(s.badgeStage)}>
				<AnimatedBadge
					status={badgeStates[index()].status}
					size="md"
					aria-live="polite"
				>
					{badgeStates[index()].label}
				</AnimatedBadge>
			</div>
			<div {...stylex.props(s.badgeGrid)}>
				<For each={badgeSamples}>
					{(sample) => (
						<AnimatedBadge status={sample.status} size="sm">
							{sample.label}
						</AnimatedBadge>
					)}
				</For>
			</div>
		</div>
	)
}
const loaderLabels = [
	'Spinner',
	'Dots',
	'Bars',
	'Dot Matrix',
	'Dither',
	'Morph',
	'Comet',
	'Metaballs',
	'Newton',
	'Helix',
	'Scramble',
	'Percent',
	'ASCII',
	'ASCII Line',
	'ASCII Braille',
	'ASCII Blocks',
	'ASCII Bounce',
]
export function LoaderPreview() {
	return (
		<div {...stylex.props(s.loaders)}>
			<For each={loaderVariants}>
				{(variant, index) => (
					<div {...stylex.props(s.loader)}>
						<Loader variant={variant} size={36} />
						<span {...stylex.props(s.label)}>{loaderLabels[index()]}</span>
					</div>
				)}
			</For>
		</div>
	)
}
export const textCandidatePreviews = {
	'text-scramble': TextScramblePreview,
	'chromatic-reveal': ChromaticTextRevealPreview,
	reveal: TextRevealPreview,
	shimmer: TextShimmerPreview,
	cascade: TextCascadePreview,
	'digit-swap': DigitSwapPreview,
	ticker: NumberTickerPreview,
	animated: AnimatedNumberPreview,
	'animated-badge': AnimatedBadgePreview,
	loader: LoaderPreview,
}
const baselineSizes = [14, 32, 64]
/**
 * Number motion inline in running text, at several sizes, to check the shared
 * baseline.
 */
export function InlineNumbersPreview() {
	return (
		<div {...stylex.props(s.textStack)}>
			<For each={baselineSizes}>
				{(size) => (
					<p data-size={size} style={{ 'font-size': `${size}px`, margin: 0 }}>
						<span data-baseline="text">From </span>
						<DigitSwap data-testid="digit-swap" value="$12k" />
						<span data-baseline="text"> a month, </span>
						<NumberTicker
							data-testid="number-ticker"
							value={34}
							prefix="$"
							startOnView={false}
						/>
						<span data-baseline="text"> or </span>
						<AnimatedNumber
							data-testid="animated-number"
							value={56}
							startOnView={false}
							duration={0.1}
						/>
					</p>
				)}
			</For>
		</div>
	)
}
