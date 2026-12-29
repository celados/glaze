import { Rating } from '@celados/glaze/rating'

export default function RatingMax() {
	return (
		<Rating
			aria-label="Difficulty"
			max={10}
			defaultValue={6}
			getValueLabel={(value, max) => `${value} of ${max}`}
		/>
	)
}
