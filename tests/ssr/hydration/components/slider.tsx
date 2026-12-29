import { createSignal } from 'solid-js'

import type { SizeName } from '../../../../src/styles/theme-names'

import { Slider } from '../../../../src/components/slider'

export const claim = '[data-slot^="slider"]'

/*
 * Slider (UI SDK): one value, a range, a controlled value and a row look; and a
 * native form that submits before hydration (the server renders the form
 * input) and after it. `outside` joins the form through `form`.
 */
export function Fixture() {
	const [level, setLevel] = createSignal(30)
	// A conditional expression with a call compiles to a memo per read: the
	// row look reads its parts per step dot, so it derives them once.
	const pinned = () => false
	const size = (): SizeName => 'compact'
	return (
		<>
			<section data-testid="sliders">
				<Slider label="Uncontrolled" defaultValue={40} />
				<Slider label="Window" defaultValue={[20, 70]} />
				<Slider
					label="Controlled"
					value={level()}
					onValueChange={setLevel}
					size={pinned() ? size() : undefined}
				/>
				<Slider label="Row" variant="pips" defaultValue={2} max={4} />
			</section>
			<section data-testid="slider-form">
				<form id="slider-prefs" name="slider-prefs" action="/form-echo">
					<Slider label="Gain" name="gain" defaultValue={60} />
					<Slider label="Band" name="band" defaultValue={[10, 90]} step={10} />
					<Slider label="Fixed" name="fixed" defaultValue={5} readOnly />
					<Slider label="Off" name="off" defaultValue={5} disabled />
					<button type="submit">Save levels</button>
				</form>
				<Slider
					label="Outside"
					name="outside"
					defaultValue={8}
					form="slider-prefs"
				/>
			</section>
		</>
	)
}
