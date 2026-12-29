import { createSliderPointer } from '@celados/glaze/motion/slider'
import { toSolid } from '@celados/glaze/stylex/compose'
import { sliderStepAt, sliderStyle } from '@celados/glaze/stylex/slider'
import * as stylex from '@stylexjs/stylex'
import {
	Slider,
	SliderControl,
	SliderIndicator,
	SliderThumb,
	SliderTrack,
	SliderValue,
} from '@ui-sdk/solid/slider'
import { createSignal, For, onCleanup } from 'solid-js'

import { Slider as GlazeSlider } from '../../src/components/slider'

// "Composed from the layers": a `pips` slider built the way an app builds its
// own, from the public layers only (docs/ui-sdk-migration/utilisation-layer.md):
// UI SDK's parts (`primitives/slider`), the look (`stylex/slider`) and the
// hover preview and track press (`motion/slider`), imported through the
// package subpaths. The pre-bound `Slider` sits beside it;
// tests/storybook/slider.spec.ts checks that both behave alike (the thumb's
// role, name and value, the keys, a press on the row, the hover preview).

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: 24, width: 320 },
})

const min = 0
const max = 100
const step = 10
const pips = Array.from({ length: 11 }, (_, i) => i / 10)

function ComposedSlider(props: { label: string }) {
	const [value, setValue] = createSignal(40)
	const [root, setRoot] = createSignal<HTMLElement>()
	const [surface, setSurface] = createSignal<HTMLElement>()
	const [preview, setPreview] = createSignal<HTMLElement>()
	const [tip, setTip] = createSignal<HTMLElement>()
	const [tipText, setTipText] = createSignal<HTMLElement>()
	const pointer = createSliderPointer({
		look: () => 'pips',
		min: () => min,
		max: () => max,
		step: () => step,
		list: () => null,
		values: () => [value()],
		format: String,
		thumbTips: () => false,
		root,
		surface,
		preview,
		tip,
		tipText,
	})
	onCleanup(pointer.dispose)
	const sl = () => {
		const at = (value() - min) / (max - min)
		return sliderStyle({
			look: 'pips',
			valueChars: String(max).length,
			fraction: { first: at, last: at, atMin: value() === min },
		})
	}
	return (
		<Slider
			ref={setRoot}
			value={value()}
			onValueChange={(next) => setValue(next)}
			min={min}
			max={max}
			step={step}
			{...sl().root()}
		>
			<SliderControl
				ref={setSurface}
				{...sl().control()}
				onPointerDown={pointer.onPointerDown}
				onPointerMove={pointer.onPointerMove}
				onPointerLeave={pointer.onPointerLeave}
				onPointerUp={pointer.onPointerUp}
				onPointerCancel={pointer.onPointerCancel}
			>
				<div
					ref={setTip}
					aria-hidden="true"
					data-slot="slider-tooltip"
					{...sl().tip()}
				>
					<div {...sl().tipInner()}>
						<span ref={setTipText} {...sl().bubble()} />
					</div>
				</div>
				<div {...sl().rail()}>
					<div
						ref={setPreview}
						data-slot="slider-preview"
						{...sl().preview()}
					/>
					<div aria-hidden="true" {...sl().steps()}>
						<For each={pips}>
							{(at) => (
								<div {...sl().stepCell(sliderStepAt(at))}>
									<div data-slot="slider-step" {...sl().step()} />
								</div>
							)}
						</For>
					</div>
					<div aria-hidden="true" {...sl().occluders()}>
						<span {...sl().occluder()}>{props.label}</span>
						<span {...sl().occluderValue()}>{value()}</span>
					</div>
					<SliderTrack {...sl().track()}>
						<SliderIndicator {...sl().fill()} />
						<SliderThumb aria-label={props.label} {...sl().thumb()} />
					</SliderTrack>
					<div {...sl().labels()}>
						<span data-slot="slider-label" {...sl().label()}>
							{props.label}
						</span>
						<SliderValue {...sl().value()} />
					</div>
				</div>
			</SliderControl>
		</Slider>
	)
}

export function SliderComposed() {
	return (
		<div {...toSolid(stylex.props(s.column))}>
			<ComposedSlider label="Composed" />
			<GlazeSlider defaultValue={40} step={step} label="Pre-bound" />
		</div>
	)
}
