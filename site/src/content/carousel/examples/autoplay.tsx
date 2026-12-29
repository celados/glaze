import {
	Carousel,
	CarouselContent,
	CarouselIndicatorGroup,
	CarouselItem,
	CarouselPlayToggle,
	CarouselViewport,
} from '@celados/glaze/carousel'
import { carouselStyle } from '@celados/glaze/stylex/carousel'
import { colors, shape, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

const s = stylex.create({
	column: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 12,
	},
	// One app screen, 160px square; the slides page through it.
	screen: {
		width: 160,
		overflow: 'hidden',
		borderRadius: shape.panel,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: `color-mix(in oklab, ${colors.border} 60%, transparent)`,
		backgroundColor: colors.background,
	},
	slide: {
		display: 'grid',
		placeItems: 'center',
		height: 158,
		color: colors.foreground,
		fontSize: size.body,
		lineHeight: size.bodyLine,
	},
})

const slides = ['Inbox', 'Drafts', 'Sent', 'Archive']

export default function CarouselAutoplay() {
	return (
		<Carousel
			aria-label="Mailboxes"
			defaultPlaying
			interval={3000}
			styles={s.column}
		>
			<CarouselViewport styles={s.screen}>
				<CarouselContent>
					<For each={slides}>
						{(slide) => (
							<CarouselItem>
								<div {...stylex.props(s.slide)}>{slide}</div>
							</CarouselItem>
						)}
					</For>
				</CarouselContent>
			</CarouselViewport>
			<div {...carouselStyle().controls()}>
				<CarouselPlayToggle />
				<CarouselIndicatorGroup
					aria-label="Choose a mailbox"
					count={slides.length}
					label={(page) => `Show ${slides[page - 1]}`}
				/>
			</div>
		</Carousel>
	)
}
