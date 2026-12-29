import { createSignal } from 'solid-js'

import { Rating } from '../../../../src/components/rating'

export const claim = '[data-slot="rating"], [data-slot="rating-item"]'

export function Fixture() {
	const [value, setValue] = createSignal<number | null>(2)
	return (
		<section data-testid="ratings">
			<Rating
				aria-label="Rating controlled"
				value={value()}
				onValueChange={(next) => setValue(next)}
			/>
			<form id="rating-form" name="rating-form" action="/form-echo">
				<Rating aria-label="Rating in form" name="stars" defaultValue={4} />
				<button type="submit">Save rating</button>
			</form>
		</section>
	)
}
