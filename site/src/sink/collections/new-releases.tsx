import { IconChevronLeft, IconChevronRight } from '@celados/glaze/icons'
import { carouselStyle } from '@celados/glaze/stylex/carousel'
import {
	brand,
	colors,
	font,
	motion,
	typography,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import {
	Carousel,
	CarouselContent,
	CarouselItem,
	CarouselNext,
	CarouselPrevious,
	CarouselViewport,
} from '@ui-sdk/solid/carousel'
import { For } from 'solid-js'

import { Cover, text } from './shared'

const releases = [
	{ title: 'Soft Machinery', artist: 'Lumen Ward', hue: 200 },
	{ title: 'Blue Hour Club', artist: 'Okra & Lime', hue: 245 },
	{ title: 'Northern Rooms', artist: 'Saga Holm', hue: 165 },
	{ title: 'Midnight Bakery', artist: 'The Pastry Saints', hue: 40 },
	{ title: 'Concrete Garden', artist: 'Juno Vale', hue: 120 },
	{ title: 'Heat Haze', artist: 'Marisol', hue: 18 },
	{ title: 'Second Summer', artist: 'Ferris Day', hue: 85 },
	{ title: 'Dial Tone Love', artist: 'Pip Arroyo', hue: 350 },
]

// The shelf is a designed block (docs/sink-porting.md#components):
// upstream's round steps and title, on UI SDK's Carousel parts; the viewport
// keeps Glaze's carousel look (no scrollbar, focus ring).
const look = carouselStyle()

const s = stylex.create({
	carousel: {
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
		alignSelf: 'stretch',
		width: '100%',
		minWidth: 0,
	},
	head: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: 12,
	},
	heading: {
		minWidth: 0,
		overflow: 'hidden',
		fontSize: typography.fontSize4,
		fontVariationSettings: font.semibold,
		lineHeight: 1.3,
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
	},
	nav: { display: 'flex', flex: 'none', gap: 6 },
	round: {
		display: 'grid',
		placeItems: 'center',
		width: 32,
		height: 32,
		padding: 0,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		borderRadius: '50%',
		backgroundColor: colors.card,
		color: colors.cardForeground,
		cursor: { default: 'pointer', ':is([data-disabled])': 'default' },
		opacity: { default: 1, ':is([data-disabled])': 0.4 },
		transform: {
			default: null,
			':active:not([data-disabled])': 'scale(0.94)',
		},
		transitionProperty: 'opacity, transform',
		transitionDuration: motion.fastDuration,
		outline: {
			default: 'none',
			':focus-visible': `2px solid ${brand.focusRing}`,
		},
		outlineOffset: 2,
	},
	content: { display: 'flex', gap: 16 },
	slide: {
		display: 'flex',
		flex: '0 0 108px',
		flexDirection: 'column',
		gap: 2,
		minWidth: 0,
		lineHeight: 1.3,
	},
	slideTitle: {
		marginTop: 6,
		fontSize: typography.fontSize3,
		fontVariationSettings: font.semibold,
		color: colors.cardForeground,
	},
})

/** Swipe, use the arrow keys or the buttons. */
export default function NewReleases() {
	return (
		<Carousel
			aria-label="New releases"
			slidesPerPage="auto"
			{...stylex.props(s.carousel)}
		>
			<div {...stylex.props(s.head)}>
				<span {...stylex.props(text.stack)}>
					<span {...stylex.props(s.heading)}>New this Friday</span>
					<span {...stylex.props(text.sub)}>
						8 albums from artists you follow
					</span>
				</span>
				<span {...stylex.props(s.nav)}>
					<CarouselPrevious
						aria-label="Previous albums"
						{...stylex.props(s.round)}
					>
						<IconChevronLeft size={16} />
					</CarouselPrevious>
					<CarouselNext aria-label="Next albums" {...stylex.props(s.round)}>
						<IconChevronRight size={16} />
					</CarouselNext>
				</span>
			</div>
			<CarouselViewport {...look.viewport()}>
				<CarouselContent {...stylex.props(s.content)}>
					<For each={releases}>
						{(album) => (
							<CarouselItem
								aria-label={`${album.title} by ${album.artist}`}
								{...stylex.props(s.slide)}
							>
								<Cover hue={album.hue} size={108} title={album.title} />
								<span {...stylex.props(text.ellipsis, s.slideTitle)}>
									{album.title}
								</span>
								<span {...stylex.props(text.sub)}>{album.artist}</span>
							</CarouselItem>
						)}
					</For>
				</CarouselContent>
			</CarouselViewport>
		</Carousel>
	)
}
