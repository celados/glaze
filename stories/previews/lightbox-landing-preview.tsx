/**
 * The ramka.dev landing demo, rebuilt on Glaze's Lightbox primitive: a
 * masonry wall whose tiles morph into a fullscreen viewer, with swipe, pinch /
 * wheel / double-tap zoom, pull to dismiss, a scroll-linked thumbnail strip
 * and a Peek / Theater layout toggle.
 *
 * Ported from ramka's docs app (`landing-demo.tsx`, `lightbox-chrome.tsx`,
 * MIT). Photos: ramka's landing set (Lorem Picsum / Unsplash).
 */
import type { JSX } from '@solidjs/web'

import { createSignal, flush, For, Show } from 'solid-js'

import {
	IconGalleryHorizontal,
	IconRectangleHorizontal,
	IconX,
	IconZoomIn,
	IconZoomOut,
} from '../../src/components/icons'
import {
	Lightbox,
	LightboxBackdrop,
	LightboxCaption,
	LightboxClose,
	LightboxContent,
	LightboxCounter,
	LightboxItem,
	LightboxMedia,
	LightboxPortal,
	LightboxSlide,
	LightboxSlides,
	LightboxThumbnail,
	LightboxThumbnailStrip,
	LightboxThumbnailStripTrack,
	LightboxTrigger,
	LightboxZoom,
	LightboxZoomIn,
	LightboxZoomOut,
} from '../../src/primitives/lightbox'
import ramkaA from '../assets/lightbox/ramka-a.webp'
import ramkaB from '../assets/lightbox/ramka-b.webp'
import ramkaC from '../assets/lightbox/ramka-c.webp'
import ramkaD from '../assets/lightbox/ramka-d.webp'
import ramkaE from '../assets/lightbox/ramka-e.webp'
import ramkaF from '../assets/lightbox/ramka-f.webp'
import ramkaG from '../assets/lightbox/ramka-g.webp'
import ramkaH from '../assets/lightbox/ramka-h.webp'
import ramkaI from '../assets/lightbox/ramka-i.webp'
import ramkaJ from '../assets/lightbox/ramka-j.webp'
import ramkaK from '../assets/lightbox/ramka-k.webp'
import ramkaL from '../assets/lightbox/ramka-l.webp'
import ramkaM from '../assets/lightbox/ramka-m.webp'
import ramkaN from '../assets/lightbox/ramka-n.webp'

import './lightbox-landing.css'

type Photo = {
	id: string
	src: string
	alt: string
	caption: string
	width: number
	height: number
}

type Tile = Photo & {
	/** The tile's own aspect, often across the photo's (the morph reshapes it). */
	aspect: string
	/** The 4-column wall's aspect, when it differs. */
	aspectMd?: string
	/** Column breaks: `lb-break-sm` (3 columns) and `lb-break-md` (4 columns). */
	breaks: string
}

/*
 * Column math (as on ramka.dev): every column holds the same number of tiles
 * per breakpoint and their height ratios sum equally, so the wall is a
 * rectangle. Most tiles are cross-aspect (portrait photo in a wide tile and
 * the reverse), so opening visibly reshapes the frame.
 */
const tiles: Tile[] = [
	{
		id: 'meadow',
		src: ramkaA,
		width: 1200,
		height: 1600,
		alt: 'Person standing in a sunlit meadow at golden hour',
		caption: 'Golden hour in the meadow',
		aspect: '3 / 2',
		breaks: '',
	},
	{
		id: 'seashells',
		src: ramkaB,
		width: 1600,
		height: 1067,
		alt: 'Seashells scattered along the shoreline',
		caption: 'Seashells on the shore',
		aspect: '4 / 5',
		breaks: '',
	},
	{
		id: 'beach-walk',
		src: ramkaJ,
		width: 1600,
		height: 900,
		alt: 'Father carrying a child along a sandy beach',
		caption: 'Beach walk, kid in tow',
		aspect: '12 / 7',
		breaks: '',
	},
	{
		id: 'curved-facade',
		src: ramkaC,
		width: 1600,
		height: 1000,
		alt: 'Curved building facade in black and white',
		caption: 'Curved facade, in monochrome',
		aspect: '1 / 1',
		breaks: 'lb-break-md',
	},
	{
		id: 'above-the-clouds',
		src: ramkaD,
		width: 1200,
		height: 1600,
		alt: 'Airplane crossing a purple sky above the clouds',
		caption: 'Above the clouds at dusk',
		aspect: '16 / 9',
		breaks: 'lb-break-sm',
	},
	{
		id: 'concrete-tower',
		src: ramkaK,
		width: 1200,
		height: 1600,
		alt: 'Brutalist concrete tower against a pale sky',
		caption: 'Concrete against a pale sky',
		aspect: '1 / 1',
		aspectMd: '16 / 15',
		breaks: '',
	},
	{
		id: 'valley-fog',
		src: ramkaE,
		width: 1200,
		height: 1600,
		alt: 'Fog rolling over dark hills',
		caption: 'Fog rolling over the valley',
		aspect: '16 / 11',
		aspectMd: '5 / 3',
		breaks: 'lb-break-md',
	},
	{
		id: 'twin-tunnels',
		src: ramkaF,
		width: 1600,
		height: 1000,
		alt: 'Aerial view of a road entering twin forest tunnels',
		caption: 'Twin tunnels from above',
		aspect: '4 / 5',
		aspectMd: '5 / 6',
		breaks: '',
	},
	{
		id: 'wedding-car',
		src: ramkaG,
		width: 1600,
		height: 1000,
		alt: 'Bride seen through the windows of a vintage car',
		caption: 'Through the wedding car window',
		aspect: '4 / 3',
		aspectMd: '10 / 7',
		breaks: 'lb-break-sm',
	},
	{
		id: 'city-lights',
		src: ramkaL,
		width: 1600,
		height: 1600,
		alt: 'Out-of-focus city lights glowing at dusk',
		caption: 'City lights, out of focus',
		aspect: '16 / 9',
		breaks: 'lb-break-md',
	},
	{
		id: 'husky',
		src: ramkaN,
		width: 1200,
		height: 1600,
		alt: 'Husky dog in a harness looking into the distance',
		caption: 'Husky on the lookout',
		aspect: '4 / 5',
		breaks: '',
	},
	{
		id: 'hoodoos',
		src: ramkaH,
		width: 1200,
		height: 1500,
		alt: 'Sandstone hoodoos under a summer sky',
		caption: 'Hoodoos under a summer sky — Bryce Canyon',
		aspect: '16 / 15',
		aspectMd: '16 / 11',
		breaks: '',
	},
]

/** Behind the "+2" tile: no triggers of their own; closes land on the stack. */
const hidden: Photo[] = [
	{
		id: 'first-snow',
		src: ramkaM,
		width: 1600,
		height: 1000,
		alt: 'Patches of snow on a mossy forest floor',
		caption: 'First snow in the forest',
	},
	{
		id: 'pisa',
		src: ramkaI,
		width: 1600,
		height: 1600,
		alt: 'The Leaning Tower of Pisa at dusk',
		caption: 'The leaning arches of Pisa',
	},
]

const photos: Photo[] = [...tiles, ...hidden]
const ratio = (photo: Photo) => photo.width / photo.height

type SlidesLayout = 'bleed' | 'snug'
const LAYOUT_KEY = 'glaze-lightbox-demo-layout'

function readLayout(): SlidesLayout {
	try {
		const value = window.localStorage.getItem(LAYOUT_KEY)
		return value === 'bleed' ? 'bleed' : 'snug'
	} catch {
		return 'snug'
	}
}

function Wall(): JSX.Element {
	const last = tiles.length - 1
	return (
		<div class="lb-wall">
			<For each={tiles}>
				{(tile, i) => (
					<LightboxTrigger
						itemId={tile.id}
						crossfade={i() === last ? 'both' : undefined}
						aria-label={
							i() === last ? `Show ${hidden.length} more photos` : undefined
						}
						class={`lb-tile ${tile.breaks}`}
					>
						{({ imageRef }) => (
							<span class="lb-tile-frame">
								<img
									ref={imageRef}
									class="lb-tile-image"
									src={tile.src}
									alt={tile.alt}
									draggable="false"
									style={{
										'--lb-aspect': tile.aspect,
										'--lb-aspect-md': tile.aspectMd ?? tile.aspect,
									}}
								/>
								<Show when={i() === last}>
									<span class="lb-tile-stack" aria-hidden="true">
										+{hidden.length}
									</span>
								</Show>
							</span>
						)}
					</LightboxTrigger>
				)}
			</For>
		</div>
	)
}

function ThumbnailStrip(): JSX.Element {
	return (
		<LightboxThumbnailStrip class="lb-strip">
			<LightboxThumbnailStripTrack aria-label="Photo thumbnails">
				<For each={photos}>
					{(photo, i) => (
						<LightboxThumbnail index={i()}>
							<img src={photo.src} alt={photo.alt} draggable="false" />
						</LightboxThumbnail>
					)}
				</For>
			</LightboxThumbnailStripTrack>
			<span class="lb-strip-indicator" aria-hidden="true" />
		</LightboxThumbnailStrip>
	)
}

function Viewer(): JSX.Element {
	const [layout, setLayout] = createSignal<SlidesLayout>(readLayout())
	const snug = () => layout() === 'snug'

	const toggleLayout = () => {
		const flip = () => {
			const next = snug() ? 'bleed' : 'snug'
			setLayout(next)
			try {
				window.localStorage.setItem(LAYOUT_KEY, next)
			} catch {
				// Storage unavailable: the toggle still works for this session.
			}
		}
		const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
		if (reduce || typeof document.startViewTransition !== 'function') {
			flip()
			return
		}
		// Root crossfade between the layouts; the keyed Slides remount swaps geometry.
		document.startViewTransition(() => {
			flip()
			flush()
		})
	}

	const slides = (mode: SlidesLayout) => (
		<LightboxSlides
			aria-label="Full-size images"
			aria-roledescription="carousel"
			preload={3}
			class={mode === 'snug' ? 'lb-slides lb-slides-snug' : 'lb-slides'}
			style={
				mode === 'snug'
					? {
							'--lightbox-snug-ratio-start': String(ratio(photos[0]!)),
							'--lightbox-snug-ratio-end': String(
								ratio(photos[photos.length - 1]!),
							),
						}
					: undefined
			}
		>
			<For each={photos}>
				{(photo, i) => (
					<LightboxSlide
						class={mode === 'snug' ? 'lb-slide lb-slide-snug' : 'lb-slide'}
						style={
							mode === 'snug'
								? { '--lightbox-snug-ratio': String(ratio(photo)) }
								: undefined
						}
					>
						<LightboxItem
							index={i()}
							itemId={photo.id}
							caption={photo.caption}
							aria-roledescription="slide"
						>
							<LightboxZoom maxZoom={6}>
								<LightboxMedia
									width={photo.width}
									height={photo.height}
									class="lb-media"
								>
									<img
										src={photo.src}
										alt={photo.alt}
										loading="eager"
										draggable="false"
									/>
								</LightboxMedia>
							</LightboxZoom>
						</LightboxItem>
					</LightboxSlide>
				)}
			</For>
			<div class="lb-strip-dock lb-chrome-hide lb-zoom-hide">
				<ThumbnailStrip />
			</div>
		</LightboxSlides>
	)

	return (
		<LightboxPortal>
			<LightboxBackdrop class="lb-backdrop lb-backdrop-solid" />
			<LightboxContent
				aria-label="ramka demo gallery"
				class={
					snug() ? 'lb-demo lb-content lb-content-snug' : 'lb-demo lb-content'
				}
			>
				<div class="lb-chrome-top lb-chrome-hide">
					<button
						type="button"
						class="lb-glass lb-button lb-button-md lb-chrome-hide lb-zoom-hide"
						aria-pressed={snug() ? 'true' : 'false'}
						aria-label={
							snug() ? 'Switch to theater layout' : 'Switch to peek layout'
						}
						title={snug() ? 'Theater' : 'Peek'}
						onClick={toggleLayout}
					>
						<Show
							when={snug()}
							fallback={<IconRectangleHorizontal class="lb-icon" />}
						>
							<IconGalleryHorizontal class="lb-icon" />
						</Show>
					</button>
					<div class="lb-glass lb-capsule">
						<LightboxZoomOut
							class="lb-segment"
							aria-label="Zoom out"
							title="Zoom out"
						>
							<IconZoomOut class="lb-icon" />
						</LightboxZoomOut>
						<LightboxZoomIn
							class="lb-segment"
							aria-label="Zoom in"
							title="Zoom in"
						>
							<IconZoomIn class="lb-icon" />
						</LightboxZoomIn>
					</div>
					<LightboxClose
						class="lb-glass lb-button"
						aria-label="Close"
						title="Close"
					>
						<IconX class="lb-icon-close" />
					</LightboxClose>
				</div>

				<Show when={layout()} keyed>
					{(mode) => slides(mode)}
				</Show>

				<div class="lb-chrome-bottom lb-chrome-hide">
					<div class="lb-placard">
						<LightboxCaption class="lb-caption" />
						<LightboxCounter class="lb-sr-only">
							{({ current, total }) => `${current} of ${total}`}
						</LightboxCounter>
					</div>
				</div>
			</LightboxContent>
		</LightboxPortal>
	)
}

/** The landing demo: click a tile; swipe, pinch or wheel to zoom, pull to dismiss. */
export function LightboxLanding(): JSX.Element {
	return (
		<div class="lb-demo lb-landing">
			<p class="lb-landing-hint">
				Click any image. Swipe, pinch to zoom, pull to dismiss.
			</p>
			<Lightbox
				morphTo="closest"
				awaitImageDecode={false}
				scrollTriggerIntoView={[
					{ type: 'onChange', behavior: 'instant' },
					{ type: 'onOpenComplete', behavior: 'instant' },
				]}
			>
				<Wall />
				<Viewer />
			</Lightbox>
		</div>
	)
}
