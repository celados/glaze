import {
	Card,
	CardButton,
	CardDescription,
	CardFooter,
	CardGroup,
	CardHeader,
	CardMedia,
	CardTitle,
} from '@celados/glaze/card'
import { For } from 'solid-js'

const logo =
	"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='64' height='64'%3E%3Crect width='64' height='64' rx='14' fill='%23111827'/%3E%3Cpath d='M20 44 32 18l12 26z' fill='%23fbbf24'/%3E%3C/svg%3E"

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

export default function CardOutlined() {
	return (
		<div style={{ width: '100%', 'max-width': '520px' }}>
			<CardGroup orientation="inline" border="outlined">
				<For each={items}>
					{(item) => (
						<Card onClick={() => {}} label={item.title}>
							<CardMedia logo={logo} logoAlt="" />
							<CardHeader>
								<CardTitle>{item.title}</CardTitle>
								<CardDescription>{item.description}</CardDescription>
							</CardHeader>
							<CardFooter>
								<CardButton variant="primary">Get started</CardButton>
							</CardFooter>
						</Card>
					)}
				</For>
			</CardGroup>
		</div>
	)
}
