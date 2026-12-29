import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import { Slider } from '../../src/components/slider'
import {
	sliderDocsAmpereRatings,
	sliderDocsFormatted,
	sliderDocsQuality,
	sliderDocsQualityLabels,
	sliderDocsRange,
	sliderDocsRating,
	sliderDocsRoundness,
	sliderDocsSteps,
	sliderDocsValue,
	sliderDocsValueDisplay,
	sliderDocsVolume,
	sliderDocsWidth,
} from '../../verification/fluid/docs-data/slider'

// Every example of the FF Slider docs page (app/docs/slider/page.tsx) above
// "API Reference", on UI SDK's Slider (docs/ui-sdk-migration/components/slider.md):
// the value is a number for one thumb and an array for a range, and
// `onValueChange(value, details)` gets it first. Each example keeps the props
// it had: `size="compact"` and the track-only props draw FF's compact design
// (the `track` look), the rest FF's default-density rows. Thumbs without a
// visible label are named with `aria-label` (no visual change). The data is
// docs-data/slider.ts.

const w = `${sliderDocsWidth}px`

// FF `flex flex-col gap-6`
const s = stylex.create({
	stack: { display: 'flex', flexDirection: 'column', gap: 24 },
})

/** "Compact" */
export function SliderCompact() {
	const [value, setValue] = createSignal(sliderDocsValue)
	return (
		<div style={{ width: w }}>
			<Slider
				size="compact"
				value={value()}
				onValueChange={setValue}
				aria-label="Value"
			/>
		</div>
	)
}

/** "Range" */
export function SliderRange() {
	const [range, setRange] = createSignal<number[]>([...sliderDocsRange])
	return (
		<div style={{ width: w }}>
			<Slider value={range()} onValueChange={setRange} />
		</div>
	)
}

/** "Steps" */
export function SliderSteps() {
	const [first, setFirst] = createSignal(sliderDocsSteps.first)
	const [second, setSecond] = createSignal(sliderDocsSteps.second)
	return (
		<div style={{ width: w }}>
			<Slider
				value={first()}
				onValueChange={setFirst}
				step={sliderDocsSteps.firstStep}
				showSteps
				aria-label="Quarters"
			/>
			<Slider
				value={second()}
				onValueChange={setSecond}
				step={sliderDocsSteps.secondStep}
				showSteps
				aria-label="Tenths"
			/>
		</div>
	)
}

/** "Non-uniform Steps": each rating at its numeric place. */
export function SliderNonUniformSteps() {
	const [rating, setRating] = createSignal(sliderDocsRating)
	return (
		<div style={{ width: w }}>
			<Slider
				value={rating()}
				onValueChange={setRating}
				steps={sliderDocsAmpereRatings}
				showSteps
				label="Rating"
				format={(v) => `${v} A`}
			/>
		</div>
	)
}

/** "Value Display": left, right, tooltip. */
export function SliderValueDisplay() {
	const [left, setLeft] = createSignal(sliderDocsValueDisplay.left)
	const [right, setRight] = createSignal(sliderDocsValueDisplay.right)
	const [tooltip, setTooltip] = createSignal(sliderDocsValueDisplay.tooltip)
	return (
		<div style={{ width: w }} {...stylex.attrs(s.stack)}>
			<Slider
				value={left()}
				onValueChange={setLeft}
				valuePosition="left"
				label="Volume"
			/>
			<Slider
				value={right()}
				onValueChange={setRight}
				valuePosition="right"
				label="Volume"
			/>
			<Slider
				value={tooltip()}
				onValueChange={setTooltip}
				valuePosition="tooltip"
				aria-label="Zoom"
			/>
		</div>
	)
}

/** "Format" */
export function SliderFormat() {
	const [value, setValue] = createSignal(sliderDocsFormatted)
	return (
		<div style={{ width: w }}>
			<Slider
				size="compact"
				value={value()}
				onValueChange={setValue}
				format={(v) => `${v}%`}
				label="Opacity"
			/>
		</div>
	)
}

/** "Disabled" */
export function SliderDisabled() {
	return (
		<div style={{ width: w }}>
			<Slider size="compact" value={50} disabled aria-label="Locked" />
		</div>
	)
}

/** "Default" (the comfortable step) */
export function SliderDefault() {
	const [value, setValue] = createSignal<number>(sliderDocsRoundness.value)
	return (
		<div style={{ width: w }}>
			<Slider
				size="default"
				label="Roundness"
				value={value()}
				onValueChange={setValue}
				min={sliderDocsRoundness.min}
				max={sliderDocsRoundness.max}
			/>
		</div>
	)
}

/** "Default — Scrubber" */
export function SliderDefaultScrubber() {
	const [value, setValue] = createSignal(sliderDocsVolume)
	return (
		<div style={{ width: w }}>
			<Slider
				size="default"
				variant="scrubber"
				label="Volume"
				value={value()}
				onValueChange={setValue}
				min={0}
				max={100}
				format={(v) => `${v}%`}
			/>
		</div>
	)
}

/** "Default — Format" */
export function SliderDefaultFormat() {
	const [value, setValue] = createSignal(sliderDocsQuality)
	return (
		<div style={{ width: w }}>
			<Slider
				size="default"
				label="Quality"
				value={value()}
				onValueChange={setValue}
				min={0}
				max={4}
				format={(v) => sliderDocsQualityLabels[v] ?? String(v)}
			/>
		</div>
	)
}

/** "Default — Disabled" */
export function SliderDefaultDisabled() {
	return (
		<div style={{ width: w }}>
			<Slider
				size="default"
				label="Roundness"
				value={2}
				min={0}
				max={4}
				disabled
			/>
		</div>
	)
}
