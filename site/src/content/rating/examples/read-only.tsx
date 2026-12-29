import { Rating } from '@celados/glaze/rating'

export default function RatingReadOnly() {
	return (
		<Rating
			readOnly
			defaultValue={4.2}
			getValueLabel={(value, max) => `${value} out of ${max} stars`}
		/>
	)
}
