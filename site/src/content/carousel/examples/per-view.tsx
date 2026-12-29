import {
	Carousel,
	CarouselContent,
	CarouselIndicatorGroup,
	CarouselItem,
	CarouselNext,
	CarouselPrevious,
	CarouselViewport,
} from '@celados/glaze/carousel'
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
							<div {...stylex.attrs(s.tile)}>{photo}</div>
						</CarouselItem>
					)}
				</For>
			</CarouselContent>
		</CarouselViewport>
	)
}

export default function CarouselPerView() {
	return (
		<Carousel
			aria-label="Photos"
			slidesPerView={2}
			slidesPerPage={2}
			style={{ width: '100%' }}
		>
			<Slides />
			<div {...carouselStyle().controls()}>
				<CarouselPrevious />
				<CarouselIndicatorGroup
					aria-label="Choose a page"
					count={photos.length}
				/>
				<CarouselNext />
			</div>
		</Carousel>
	)
}
