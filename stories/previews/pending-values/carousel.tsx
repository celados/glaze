import type { PendingCase } from '../pending-case'

import {
	Carousel,
	CarouselContent,
	CarouselIndicatorGroup,
	CarouselItem,
	CarouselViewport,
} from '../../../src/components/carousel'
import { pendingCase } from '../pending-case'

/**
 * The probe's cases for this component
 * (stories/previews/pending-values-probe.tsx): the page.
 */
export const cases: PendingCase[] = [
	pendingCase({
		name: 'carousel',
		resolved: 2,
		next: 1,
		editor: (p) => {
			const page = p.source()
			return (
				<div ref={p.mount}>
					<Carousel aria-label="Pick carousel" page={page()}>
						<CarouselViewport>
							<CarouselContent>
								<CarouselItem>Alpha</CarouselItem>
								<CarouselItem>Beta</CarouselItem>
							</CarouselContent>
						</CarouselViewport>
						<CarouselIndicatorGroup aria-label="Pages" count={2} />
					</Carousel>
				</div>
			)
		},
	}),
]
