import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

import {
	Carousel,
	CarouselContent,
	CarouselIndicatorGroup,
	CarouselItem,
	CarouselNext,
	CarouselPlayToggle,
	CarouselPrevious,
	CarouselViewport,
	createCarouselController,
} from '../../src/components/carousel'
import { colors, shape, size } from '../../src/styles/tokens.stylex'
import { button } from '../../src/stylex/button'
import { carouselStyle } from '../../src/stylex/carousel'
import { DemoColumn } from '../previews/demo-column'
import { Readout } from './input-story'

// Review states of the UI SDK Carousel (docs/ui-sdk-migration/components/
// carousel.md); the e2e is tests/storybook/carousel.spec.ts and
// tests/conformance/carousel.contract.ts.

const styles = stylex.create({
	tile: {
		display: 'grid',
		placeItems: 'center',
		height: 160,
		borderRadius: shape.panel,
		backgroundColor: colors.muted,
		color: colors.foreground,
		fontSize: size.title,
	},
	column: { display: 'flex', flexDirection: 'column', gap: 12 },
})

const secondary = () => button({ variant: 'secondary' })

export const photos = ['Dunes', 'Forest', 'Glacier', 'Canyon', 'Meadow']

function Slides(props: { items?: string[] }) {
	return (
		<CarouselViewport>
			<CarouselContent>
				<For each={props.items ?? photos}>
					{(photo) => (
						<CarouselItem>
							<div {...stylex.props(styles.tile)}>{photo}</div>
						</CarouselItem>
					)}
				</For>
			</CarouselContent>
		</CarouselViewport>
	)
}

/** Previous and Next around dots; one slide a view. */
export function CarouselDefault(props: {
	slidesPerView?: number
	slidesPerPage?: number
	loop?: boolean
}) {
	const [page, setPage] = createSignal(1)
	const look = carouselStyle()
	return (
		<DemoColumn width={420}>
			<div {...stylex.props(styles.column)}>
				<Carousel
					aria-label="Photos"
					slidesPerView={props.slidesPerView}
					slidesPerPage={props.slidesPerPage}
					loop={props.loop}
					onPageChange={(next) => setPage(next)}
				>
					<Slides />
					<div {...look.controls()}>
						<CarouselPrevious />
						<CarouselIndicatorGroup
							aria-label="Choose a page"
							count={photos.length}
						/>
						<CarouselNext />
					</div>
				</Carousel>
				<Readout name="page" label="Page">
					{page()}
				</Readout>
			</div>
		</DemoColumn>
	)
}

/** `defaultPlaying`: rotation, the play toggle, the dot that fills. */
export function CarouselAutoplay() {
	const [reason, setReason] = createSignal('')
	const look = carouselStyle()
	return (
		<DemoColumn width={420}>
			<div {...stylex.props(styles.column)}>
				<Carousel
					aria-label="Featured"
					defaultPlaying
					interval={1500}
					onPlayingChange={(playing, details) =>
						setReason(`${playing ? 'playing' : 'stopped'}:${details.reason}`)
					}
				>
					<Slides />
					<div {...look.controls()}>
						<CarouselPlayToggle />
						<CarouselIndicatorGroup
							aria-label="Choose a slide"
							count={photos.length}
						/>
					</div>
				</Carousel>
				<Readout name="playing">{reason()}</Readout>
			</div>
		</DemoColumn>
	)
}

/** Steps outside the carousel, through its controller. */
export function CarouselControllerCase() {
	const carousel = createCarouselController()
	const look = carouselStyle()
	return (
		<DemoColumn width={420}>
			<div {...stylex.props(styles.column)}>
				<div {...look.controls()}>
					<button
						type="button"
						onClick={() => carousel.setPage(4)}
						{...secondary()}
					>
						Go to Canyon
					</button>
					<CarouselNext controller={carousel} label="Next photo" />
				</div>
				<Carousel aria-label="Photos" controller={carousel}>
					<Slides />
				</Carousel>
			</div>
		</DemoColumn>
	)
}
