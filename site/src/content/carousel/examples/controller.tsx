import {
	Carousel,
	CarouselContent,
	CarouselItem,
	CarouselNext,
	CarouselViewport,
	createCarouselController,
} from '@celados/glaze/carousel'
import { button } from '@celados/glaze/stylex/button'
import { carouselStyle } from '@celados/glaze/stylex/carousel'
import { colors, shape, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

const s = stylex.create({
	tile: {
		display: 'grid',
		placeItems: 'center',
		height: 160,
		borderRadius: shape.panel,
		backgroundColor: colors.muted,
		color: colors.foreground,
		fontSize: size.title,
	},
})

const photos = ['Dunes', 'Forest', 'Glacier', 'Canyon', 'Meadow']

function Slides() {
	return (
		<CarouselViewport>
			<CarouselContent>
				<For each={photos}>
					{(photo) => (
						<CarouselItem>
							<div {...stylex.props(s.tile)}>{photo}</div>
						</CarouselItem>
					)}
				</For>
			</CarouselContent>
		</CarouselViewport>
	)
}

export default function CarouselController() {
	const carousel = createCarouselController()
	return (
		<div style={{ display: 'grid', gap: '12px', width: '420px' }}>
			<div {...carouselStyle().controls()}>
				<button
					type="button"
					onClick={() => carousel.setPage(4)}
					{...button({ variant: 'secondary', size: 'compact' })}
				>
					Go to Canyon
				</button>
				<CarouselNext controller={carousel} label="Next photo" />
			</div>
			<Carousel aria-label="Photos" controller={carousel}>
				<Slides />
			</Carousel>
		</div>
	)
}
