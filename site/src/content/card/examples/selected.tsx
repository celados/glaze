import {
	Card,
	CardDescription,
	CardGroup,
	CardHeader,
	CardMedia,
	CardTitle,
} from '@celados/glaze/card'
import {
	IconCircle,
	IconMoon,
	IconPalette,
	IconShield,
} from '@celados/glaze/icons'
import { createSignal, For } from 'solid-js'

const items = [
	{
		icon: IconCircle,
		title: 'Fluid motion',
		description: 'Spring-tuned transitions calibrated across three tiers',
	},
	{
		icon: IconShield,
		title: 'Accessible by default',
		description: 'Focus-visible rings and ARIA roles in every part',
	},
	{
		icon: IconPalette,
		title: 'Yours to theme',
		description: 'Swap radius, icons and density at runtime',
	},
	{
		icon: IconMoon,
		title: 'Dark mode ready',
		description: 'Tokens adapt to light and dark automatically',
	},
]

export default function CardSelected() {
	const [selected, setSelected] = createSignal(1)
	return (
		<div style={{ width: '100%', 'max-width': '520px' }}>
			<CardGroup orientation="inline">
				<For each={items}>
					{(item, index) => (
						<Card
							label={item.title}
							selected={selected() === index()}
							onClick={() => setSelected(index())}
						>
							<CardMedia icon={item.icon} />
							<CardHeader>
								<CardTitle>{item.title}</CardTitle>
								<CardDescription>{item.description}</CardDescription>
							</CardHeader>
						</Card>
					)}
				</For>
			</CardGroup>
		</div>
	)
}
