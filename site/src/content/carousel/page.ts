import type { DocPageData } from '../types'

import Autoplay from './examples/autoplay'
import autoplay from './examples/autoplay.tsx?code'
import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Controller from './examples/controller'
import controller from './examples/controller.tsx?code'
import PerView from './examples/per-view'
import perView from './examples/per-view.tsx?code'

const page: DocPageData = {
	intro:
		"UI SDK's Carousel with FF's carousel dots: a viewport of slides, Previous and Next, and a row of dots whose current one stretches into a pill. Name the region with `aria-label`. The slides are yours; `carouselStyle().controls()` lays the controls out in a row.",
	sections: [
		{
			title: 'Static',
			text: 'Hover a dot to see its click area, then click it. The highlight glides from dot to dot.',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'Autoplay',
			text: 'Add `defaultPlaying` and the pill fills, then the next slide comes in. Hover the slide to pause. Reduced motion turns the timer off. `CarouselPlayToggle` starts and stops it; the user paging stops it too.',
			example: { Component: Autoplay, code: autoplay },
		},
		{
			title: 'Slides per view',
			text: '`slidesPerView` sets how many slides one view shows; `slidesPerPage` how far a step moves. `CarouselIndicatorGroup` writes one dot per slide and hides those past the page count, so the same markup fits any page size.',
			example: { Component: PerView, code: perView },
		},
		{
			title: 'Controller',
			text: '`createCarouselController()` drives the carousel from outside: `setPage`, or a `CarouselNext` placed elsewhere with the same `controller`.',
			example: { Component: Controller, code: controller },
		},
	],
	design: `- Each dot is 8px, 6px apart, on a track of foreground at 20%; the current one stretches into a 20px pill, its width easing over the moderate duration.
- One hover halo glides between the dots on the fast spring, so the highlight never drops out between them.
- While the carousel rotates, the current pill fills over the interval: a full-strength foreground layer scaled in from its leading edge, paused when the carousel pauses. A change of page restarts it.
- Reduced motion drops the fill animation.
- Previous and Next are the button recipe with a chevron; at the ends (without \`loop\`) they are marked disabled. Right to left, the chevrons and the fill's origin flip.
- Under forced colors the dots use system colors, so the current one stays distinguishable.`,
	api: [
		{
			name: 'Carousel',
			sdk: 'carousel',
			props: [
				{
					name: 'slidesPerView',
					type: 'number',
					default: '1',
					description: "How many slides one view shows: each slide's width.",
				},
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						"Pins one density step; omitted, the region's size theme.",
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description: "StyleX overrides for the root, composed after Glaze's.",
				},
			],
		},
		{
			name: 'CarouselViewport, CarouselContent, CarouselItem',
			sdk: 'carousel',
			description:
				'The scroll area, the track and one slide; `children` are yours.',
			props: [
				{
					name: 'styles',
					type: 'StyleArg',
					description: "StyleX overrides, composed after Glaze's.",
				},
			],
		},
		{
			name: 'CarouselPrevious, CarouselNext',
			sdk: 'carousel',
			props: [
				{
					name: 'label',
					type: 'string',
					default: "'Previous slide' / 'Next slide'",
					description: "The button's name.",
				},
				{
					name: 'children',
					type: '—',
					description: 'Withheld: Glaze draws the chevron.',
				},
			],
		},
		{
			name: 'CarouselIndicatorGroup',
			sdk: 'carousel',
			props: [
				{
					name: 'count',
					type: 'number',
					description:
						'How many dots to write: one per slide (those past the page count are hidden).',
				},
				{
					name: 'label',
					type: '(page: number) => string',
					default: '`Page ${page}`',
					description: "A dot's name from its page.",
				},
				{
					name: 'children',
					type: '—',
					description: 'Withheld: Glaze writes the dots.',
				},
			],
		},
		{
			name: 'CarouselPlayToggle',
			sdk: 'carousel',
			props: [
				{
					name: 'playLabel',
					type: 'string',
					default: "'Start rotation'",
					description: 'The name while stopped.',
				},
				{
					name: 'pauseLabel',
					type: 'string',
					default: "'Stop rotation'",
					description: 'The name while rotating.',
				},
			],
		},
	],
}

export default page
