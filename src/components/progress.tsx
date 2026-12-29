import type { JSX } from '@solidjs/web'

import * as Sdk from '@ui-sdk/solid/progress'
import {
	createContext,
	createEffect,
	createSignal,
	omit,
	Show,
	untrack,
	useContext,
	type ComponentProps,
} from 'solid-js'

import type { StyleArg } from '../stylex/compose'
import type { ProgressStyleOptions } from '../stylex/progress'

import { withStyleX } from '../stylex/compose'
import { progressStyle } from '../stylex/progress'

// Fluid Functionalism Progress on UI SDK's Progress
// (docs/ui-sdk-migration/components/progress.md). UI SDK owns the value, the
// range, the `progressbar` role and its name and value text, the formatted
// value and the state attributes. Glaze adds the look: the capsule and its
// sliding fill, the vertical capsule, the ring (`ProgressCircle`) and the
// indeterminate sweeps, all CSS on UI SDK's attributes. It also announces
// value changes politely (UI SDK's root reads its value only on demand).
// Built from public layers only: `primitives/progress` and `stylex/progress`.

export type {
	GaugeLabelDetails,
	NumberFormat,
	ProgressState,
	ProgressStatus,
	ProgressValueState,
} from '@ui-sdk/solid/progress'

export type { ProgressOrientation } from '../stylex/progress'

type ProgressLook = {
	vertical: () => boolean
	/** No value: the task is under way, how far is unknown. */
	indeterminate: () => boolean
	/**
	 * A mounted `ProgressValue` asks for its value changes to be announced;
	 * returns the release.
	 */
	announce: () => () => void
}
const ProgressLookContext = createContext<ProgressLook>({
	vertical: () => false,
	indeterminate: () => false,
	announce: () => () => {},
})

/**
 * Renders the indicator anew when the progress turns indeterminate or gets a
 * value: an element's first style never transitions, so the first value after
 * the sweep lands on it at once (as the first value at mount), not sliding from
 * the sweep's pose. Changes between values keep the spring.
 */
function PerState(props: { children: () => JSX.Element }) {
	const look = useContext(ProgressLookContext)
	return (
		<Show when={look.indeterminate()} fallback={props.children()}>
			{props.children()}
		</Show>
	)
}

type Styled = {
	/**
	 * StyleX overrides for the part, composed after Glaze's. A dynamic style's
	 * inline values land beside the app's `style`.
	 */
	styles?: StyleArg
}

type ProgressOwn = Styled & {
	/** Pins the progress to one density step; omitted, it follows the size theme. */
	size?: ProgressStyleOptions['size']
	/**
	 * The accent: a status (`'danger'`, `'success'`, `'warning'`, `'info'`),
	 * `'gray'` (ink) or an imported brand bundle. Omitted, it follows the
	 * region's brand. See `Color`.
	 */
	color?: ProgressStyleOptions['color']
	/** Radix's high contrast: step 12 for the solid fill and text. */
	highContrast?: boolean
	/** Lays the label, ring and value out in a row (a circular progress). */
	inline?: boolean
	/**
	 * `vertical` stands the capsule up between the label and the value and fills
	 * it from the bottom. @default 'horizontal'
	 */
	orientation?: ProgressStyleOptions['orientation']
}

/**
 * UI SDK's `Progress` props verbatim (docs: `@ui-sdk/solid`
 * `components/progress.md`): `value` (`null` while indeterminate), `min`,
 * `max`, `format`, `locale`, `getValueLabel`, `render`, and the root `<div>`'s
 * attributes and handlers. Glaze adds its look.
 */
export type ProgressProps = Omit<
	ComponentProps<typeof Sdk.Progress>,
	keyof ProgressOwn
> &
	ProgressOwn

/**
 * Determinate or indeterminate progress (FF look) on UI SDK's Progress, the
 * `progressbar`: a CarouselDots-style capsule whose fill slides on the
 * `moderate` spring (`ProgressTrack` + `ProgressIndicator`), or a ring on the
 * Spinner's box and motion (`ProgressCircle`). Pass `value={null}` for an
 * unknown amount. Name it with `ProgressLabel` or `aria-label`.
 */
export function Progress(props: ProgressProps) {
	const rest = omit(
		props,
		'size',
		'color',
		'highContrast',
		'inline',
		'orientation',
		'styles',
		'class',
		'style',
		'ref',
	)
	// The polite announcement (R22): the old value text was a polite live
	// region; UI SDK's root is the `progressbar`, whose value is read on demand
	// and whose children are presentational, so the live node is the root's
	// visually hidden sibling. As before, it speaks only for a progress that
	// shows its value (`ProgressValue`, opted out with `aria-live="off"`), on
	// every change after mount, with the value as the root reads it
	// (`aria-valuetext`); an unknown amount clears it.
	const [announcers, setAnnouncers] = createSignal(0)
	const [said, setSaid] = createSignal('')
	let root: HTMLElement | undefined
	const look: ProgressLook = {
		vertical: () => props.orientation === 'vertical',
		indeterminate: () => props.value == null,
		announce: () => {
			setAnnouncers((n) => n + 1)
			return () => setAnnouncers((n) => n - 1)
		},
	}
	const rootStyle = () =>
		progressStyle({
			size: props.size,
			color: props.color,
			highContrast: props.highContrast,
			inline: props.inline,
			orientation: props.orientation,
		}).root(props.styles)
	let mounted = false
	createEffect(
		() => props.value,
		() => {
			// Not at mount (nor at hydration): a static progress says nothing.
			if (!mounted) return void (mounted = true)
			// Who listens now, not a reason to speak: read untracked.
			if (untrack(announcers) > 0)
				setSaid(root?.getAttribute('aria-valuetext') ?? '')
		},
	)
	return (
		<ProgressLookContext value={look}>
			<Sdk.Progress
				{...rest}
				ref={[props.ref, (el: HTMLElement) => (root = el)]}
				{...withStyleX(rootStyle, props)}
			/>
			<span
				aria-live="polite"
				aria-atomic="true"
				data-slot="progress-status"
				{...progressStyle().status()}
			>
				{said()}
			</span>
		</ProgressLookContext>
	)
}

/** UI SDK's `ProgressLabel` props verbatim; its children are the label text. */
export type ProgressLabelProps = Omit<
	ComponentProps<typeof Sdk.ProgressLabel>,
	keyof Styled
> &
	Styled

/** The visible name of the progress (the root's `aria-labelledby`). */
export function ProgressLabel(props: ProgressLabelProps) {
	return (
		<Sdk.ProgressLabel
			{...omit(props, 'styles', 'class', 'style')}
			{...withStyleX(() => progressStyle().label(props.styles), props)}
		/>
	)
}

/**
 * UI SDK's `ProgressValue` props verbatim: without children it shows the
 * formatted value (the root's `format` and `locale`), empty while
 * indeterminate.
 */
export type ProgressValueProps = Omit<
	ComponentProps<typeof Sdk.ProgressValue>,
	keyof Styled
> &
	Styled

/**
 * The formatted value, muted and tabular. Its changes are announced politely
 * (through a live node beside the progressbar, not this text, which the
 * progressbar's role makes presentational); `aria-live="off"` opts out.
 */
export function ProgressValue(props: ProgressValueProps) {
	const look = useContext(ProgressLookContext)
	createEffect(
		() => props['aria-live'] !== 'off',
		(on) => {
			return on ? look.announce() : undefined
		},
	)
	return (
		<Sdk.ProgressValue
			{...omit(props, 'styles', 'class', 'style')}
			{...withStyleX(() => progressStyle().value(props.styles), props)}
		/>
	)
}

/** UI SDK's `ProgressTrack` props verbatim; its child is `ProgressIndicator`. */
export type ProgressTrackProps = Omit<
	ComponentProps<typeof Sdk.ProgressTrack>,
	keyof Styled
> &
	Styled

/** The capsule: 6px, the ink at 15%; standing when the root is vertical. */
export function ProgressTrack(props: ProgressTrackProps) {
	const look = useContext(ProgressLookContext)
	return (
		<Sdk.ProgressTrack
			{...omit(props, 'styles', 'class', 'style')}
			{...withStyleX(
				() =>
					progressStyle({
						orientation: look.vertical() ? 'vertical' : undefined,
					}).track(props.styles),
				props,
			)}
		/>
	)
}

/**
 * UI SDK's `ProgressIndicator` props verbatim but `children`: the fill has no
 * content.
 */
export type ProgressIndicatorProps = Omit<
	ComponentProps<typeof Sdk.ProgressIndicator>,
	keyof Styled | 'children'
> &
	Styled

/**
 * The fill: a full-size pill slid in from the start (never scaled) on the
 * `moderate` spring; vertical, it rises from the bottom. Indeterminate, a 40%
 * pill sweeps the track (reduced motion: a fade). The element is rendered anew
 * when the progress turns indeterminate or gets a value (so that value lands at
 * once): a `ref` receives the new element.
 */
export function ProgressIndicator(props: ProgressIndicatorProps) {
	const look = useContext(ProgressLookContext)
	return (
		<PerState>
			{() => (
				<Sdk.ProgressIndicator
					{...omit(props, 'styles', 'class', 'style')}
					{...withStyleX(
						() =>
							progressStyle({
								orientation: look.vertical() ? 'vertical' : undefined,
							}).indicator(props.styles),
						props,
					)}
				/>
			)}
		</PerState>
	)
}

type ProgressCircleOwn = Styled & {
	/** Box in px; omitted, the density theme's control height (the Spinner's box). */
	size?: number
	/** Ring thickness in px. @default 3 */
	thickness?: number
}

/**
 * UI SDK's `ProgressTrack` props verbatim but `children` (Glaze draws the ring
 * and its arc), for the box that holds the ring.
 */
export type ProgressCircleProps = Omit<
	ComponentProps<typeof Sdk.ProgressTrack>,
	keyof ProgressCircleOwn | 'children'
> &
	ProgressCircleOwn

/**
 * The ring: UI SDK's track as the Spinner's box, holding an svg with the track
 * ring and the arc, UI SDK's indicator drawn as a `<circle>`. The arc's length
 * springs to the value (`moderate`); indeterminate, it travels and breathes
 * like the Spinner (reduced motion: a fade). Inside `Progress inline` it sits
 * beside its label and value.
 */
export function ProgressCircle(props: ProgressCircleProps) {
	const circle = (percent?: number | null) =>
		progressStyle({
			circleSize: props.size,
			circleThickness: props.thickness,
			percent,
		})
	const box = () => circle().circle(props.styles)
	return (
		<Sdk.ProgressTrack
			{...omit(props, 'size', 'thickness', 'styles', 'class', 'style')}
			{...withStyleX(box, props)}
		>
			<svg aria-hidden="true" {...circle().circleSvg()}>
				<circle {...circle().circleTrack()} />
				<PerState>
					{() => (
						<Sdk.ProgressIndicator
							// UI SDK's inline `width` does not apply to a circle; the arc reads
							// the value from the state instead.
							render={(part) => <circle {...part} pathLength={100} />}
							{...withStyleX(
								(state: Sdk.ProgressState) => circle(state.percent).circleArc(),
								{},
							)}
						/>
					)}
				</PerState>
			</svg>
		</Sdk.ProgressTrack>
	)
}
