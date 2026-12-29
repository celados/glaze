import { Rating } from '@celados/glaze/rating'
import { createSignal } from 'solid-js'

export default function RatingBasic() {
	const [value, setValue] = createSignal<number | null>(3)
	return (
		<>
			<Rating aria-label="Stay" value={value()} onValueChange={setValue} />
			<output>{value() ?? 'No score'}</output>
		</>
	)
}
