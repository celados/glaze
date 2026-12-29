import {
	Card,
	CardButton,
	CardContent,
	CardFeature,
	CardFooter,
	CardHeader,
	CardImage,
	CardTitle,
} from '@celados/glaze/card'
import { IconPaintbrush, IconSquareLibrary } from '@celados/glaze/icons'
import { button } from '@celados/glaze/stylex/button'
import { createSignal, Show } from 'solid-js'

const banner =
	"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='640' height='360'%3E%3Cdefs%3E%3ClinearGradient id='a' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='%23c7d2fe'/%3E%3Cstop offset='1' stop-color='%23fbcfe8'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='640' height='360' fill='url(%23a)'/%3E%3Ccircle cx='320' cy='180' r='72' fill='%23ffffff' fill-opacity='.6'/%3E%3C/svg%3E"

export default function CardCompose() {
	const [dismissed, setDismissed] = createSignal(false)
	return (
		<Show
			when={!dismissed()}
			fallback={
				<button
					type="button"
					onClick={() => setDismissed(false)}
					{...button({ variant: 'secondary', size: 'compact' })}
				>
					Restore card
				</button>
			}
		>
			<Card
				dismissible
				onDismiss={() => setDismissed(true)}
				style={{ width: '300px' }}
			>
				<CardImage src={banner} />
				<CardHeader>
					<CardTitle>Meet the new Card component</CardTitle>
				</CardHeader>
				<CardContent>
					<CardFeature
						icon={IconPaintbrush}
						title="Always pixel-perfect"
						description="Renders your design exactly — token-driven and crisp in light and dark, at any radius"
					/>
					<CardFeature
						icon={IconSquareLibrary}
						title="Stacked, inline, or grid"
						description="One compositional API — borderless by default, with separated tiles or a shared frame"
					/>
				</CardContent>
				<CardFooter>
					<CardButton variant="primary">Get started</CardButton>
					<CardButton variant="ghost">Learn more</CardButton>
				</CardFooter>
			</Card>
		</Show>
	)
}
