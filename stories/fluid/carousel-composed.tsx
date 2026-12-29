import {
	Carousel as GlazeCarousel,
	CarouselContent as GlazeCarouselContent,
	CarouselItem as GlazeCarouselItem,
	CarouselNext as GlazeCarouselNext,
	CarouselViewport as GlazeCarouselViewport,
} from '@celados/glaze/carousel'
import { carouselStyle } from '@celados/glaze/stylex/carousel'
import {
	Carousel,
	CarouselContent,
	CarouselItem,
	CarouselNext,
	CarouselViewport,
} from '@ui-sdk/solid/carousel'
import { For } from 'solid-js'

import { DemoColumn } from '../previews/demo-column'

// "Composed from the layers": a Carousel from `primitives/carousel` and
// `stylex/carousel` only, beside the pre-bound one
// (tests/storybook/carousel.spec.ts).

const slides = ['One', 'Two', 'Three']

function ComposedSlides() {
	const look = carouselStyle()
	return (
		<Carousel aria-label="Composed slides" {...look.root()}>
			<CarouselViewport {...look.viewport()}>
				<CarouselContent {...look.content()}>
					<For each={slides}>
						{(slide) => <CarouselItem {...look.item()}>{slide}</CarouselItem>}
					</For>
				</CarouselContent>
			</CarouselViewport>
			<div {...look.controls()}>
				<CarouselNext aria-label="Next slide" {...look.step()}>
					<svg
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						stroke-linecap="round"
						stroke-linejoin="round"
						aria-hidden="true"
						{...look.glyph()}
					>
						<path d="m9 18 6-6-6-6" />
					</svg>
				</CarouselNext>
			</div>
		</Carousel>
	)
}

export function CarouselComposedLayers() {
	const look = carouselStyle()
	return (
		<DemoColumn width={420}>
			<ComposedSlides />
			<GlazeCarousel aria-label="Pre-bound slides">
				<GlazeCarouselViewport>
					<GlazeCarouselContent>
						<For each={slides}>
							{(slide) => <GlazeCarouselItem>{slide}</GlazeCarouselItem>}
						</For>
					</GlazeCarouselContent>
				</GlazeCarouselViewport>
				<div {...look.controls()}>
					<GlazeCarouselNext />
				</div>
			</GlazeCarousel>
		</DemoColumn>
	)
}
