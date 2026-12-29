import type { Meta } from 'storybook-solidjs-vite'

import {
	CarouselAutoplay,
	CarouselControllerCase,
	CarouselDefault,
} from './carousel-cases'
import { CarouselComposedLayers } from './carousel-composed'
import { reviewStory } from './review-stage'

// Carousel on UI SDK (docs/ui-sdk-migration/components/carousel.md).
const meta = { title: 'Fluid/Carousel' } satisfies Meta

export default meta

/** Previous, Next and dots; one slide a view. */
export const Default = reviewStory(() => <CarouselDefault />, {
	case: 'carousel-default',
})
/** Two slides a view and a page: a dot per page. */
export const TwoPerPage = reviewStory(
	() => <CarouselDefault slidesPerView={2} slidesPerPage={2} />,
	{ case: 'carousel-two-per-page' },
)
/** `loop`: the ends wrap, the steps never disable. */
export const Loop = reviewStory(() => <CarouselDefault loop />, {
	case: 'carousel-loop',
})
/** Rotation with the play toggle; the current dot fills. */
export const Autoplay = reviewStory(() => <CarouselAutoplay />, {
	case: 'carousel-autoplay',
})
/** A step outside the carousel, through its controller. */
export const Controller = reviewStory(() => <CarouselControllerCase />, {
	case: 'carousel-controller',
})
/** Composed from the layers, beside the pre-bound one. */
export const ComposedFromTheLayers = reviewStory(
	() => <CarouselComposedLayers />,
	{
		case: 'carousel-composed-layers',
		name: 'Composed from the layers',
	},
)
