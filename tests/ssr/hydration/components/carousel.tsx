import {
	Carousel,
	CarouselContent,
	CarouselIndicatorGroup,
	CarouselItem,
	CarouselNext,
	CarouselViewport,
} from '../../../../src/components/carousel'

export const claim =
	'[data-slot="carousel"], [data-slot="carousel-item"], [data-slot="carousel-indicator"]'

export function Fixture() {
	return (
		<Carousel aria-label="Server slides">
			<CarouselViewport>
				<CarouselContent>
					<CarouselItem>One</CarouselItem>
					<CarouselItem>Two</CarouselItem>
					<CarouselItem>Three</CarouselItem>
				</CarouselContent>
			</CarouselViewport>
			<CarouselNext />
			<CarouselIndicatorGroup aria-label="Server pages" count={3} />
		</Carousel>
	)
}
