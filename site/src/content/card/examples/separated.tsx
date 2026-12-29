import {
	Card,
	CardButton,
	CardDescription,
	CardFooter,
	CardGroup,
	CardHeader,
	CardImage,
	CardTitle,
} from '@celados/glaze/card'
import { For } from 'solid-js'

const banner =
	"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='640' height='360'%3E%3Cdefs%3E%3ClinearGradient id='a' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='%23c7d2fe'/%3E%3Cstop offset='1' stop-color='%23fbcfe8'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='640' height='360' fill='url(%23a)'/%3E%3Ccircle cx='320' cy='180' r='72' fill='%23ffffff' fill-opacity='.6'/%3E%3C/svg%3E"

const items = [
	{
		title: 'Fluid motion',
		description: 'Spring-tuned transitions calibrated across three tiers',
	},
	{
		title: 'Accessible by default',
		description: 'Focus-visible rings and ARIA roles in every part',
	},
	{
		title: 'Yours to theme',
		description: 'Swap radius, icons and density at runtime',
	},
	{
		title: 'Dark mode ready',
		description: 'Tokens adapt to light and dark automatically',
	},
]

export default function CardSeparated() {
	return (
		<div style={{ width: '100%', 'max-width': '560px' }}>
			<CardGroup orientation="inline" separated>
				<For each={items}>
					{(item) => (
						<Card onClick={() => {}} label={item.title}>
							<CardImage src={banner} />
							<CardHeader>
								<CardTitle>{item.title}</CardTitle>
								<CardDescription>{item.description}</CardDescription>
							</CardHeader>
							<CardFooter>
								<CardButton variant="primary">Get started</CardButton>
								<CardButton variant="secondary">Learn more</CardButton>
								<CardButton>Connect</CardButton>
							</CardFooter>
						</Card>
					)}
				</For>
			</CardGroup>
		</div>
	)
}
