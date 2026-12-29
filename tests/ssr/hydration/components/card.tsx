import {
	Card,
	CardGroup,
	CardHeader,
	CardImage,
	CardMedia,
	CardTitle,
} from '../../../../src/components/card'
import { IconShield } from '../../../../src/components/icons'

const pixel =
	'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/%3E'

// Not rebuilt on UI SDK yet: every server element (each card's image and
// header column included) must survive hydration.
export const claim = '*'

export function Fixture() {
	return (
		<CardGroup orientation="inline">
			<Card href="#paperplane" label="Paperplane">
				<CardImage src={pixel} />
				<CardHeader data-testid="paperplane-header">
					<CardTitle>Paperplane CRM</CardTitle>
				</CardHeader>
			</Card>
			<Card data-testid="bakery" href="#bakery" label="Bakery">
				<CardMedia icon={IconShield} accent />
				<CardHeader>
					<CardTitle>Bakery</CardTitle>
				</CardHeader>
			</Card>
		</CardGroup>
	)
}
