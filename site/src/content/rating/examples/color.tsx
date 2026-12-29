import { Rating } from '@celados/glaze/rating'

export default function RatingColor() {
	return (
		<>
			<Rating aria-label="Brand" defaultValue={4} />
			<Rating aria-label="Gold" color="warning" defaultValue={4} />
		</>
	)
}
