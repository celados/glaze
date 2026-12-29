import * as Sdk from '@ui-sdk/solid/carousel'
import {
	createContext,
	For,
	omit,
	Show,
	useContext,
	type ComponentProps,
} from 'solid-js'

import type { CarouselStyleOptions } from '../stylex/carousel'
import type { StyleArg } from '../stylex/compose'

import { attachFluidHover } from '../motion/fluid/fluid-hover'
import { carouselStyle } from '../stylex/carousel'
import { withStyleX } from '../stylex/compose'
import { IconChevronLeft, IconChevronRight, IconPause, IconPlay } from './icons'
import { motion } from './motion'

// The Fluid carousel on UI SDK's Carousel (docs/ui-sdk-migration/components/
// carousel.md): slides that scroll a page at a time. UI SDK owns the named
// region and its slides (groups "1 of 5", inert out of view), native scrolling
// and snapping with drags and springs, the arrow keys in the viewport,
// Previous and Next (`aria-disabled` at the ends), the indicators as a
// tablist, rotation (stopped by focus, paused by hover, a hidden tab or
// reduced motion) and the live region. Glaze adds the look: slides sized per
// view, secondary icon buttons for the steps and the play toggle, and dots
// whose current one stretches and fills over the interval while rotating.
// Built from public layers only: `primitives/carousel`, `stylex/carousel`.

export {
	createCarouselController,
	type CarouselController,
	type CarouselPageChangeReason,
	type CarouselPlayingChangeReason,
	type CarouselState,
} from '@ui-sdk/solid/carousel'

type SizeName = NonNullable<CarouselStyleOptions['size']>

const CarouselContext = createContext<{ perView: () => number }>()

type CarouselOwn = {
	/** How many slides one view shows: each slide's width. Default 1. */
	slidesPerView?: number
	/** Pins one density step; omitted, the region's size theme applies. */
	size?: SizeName
	/** StyleX overrides for the root, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `Carousel` props verbatim (docs: `@ui-sdk/solid`
 * `components/carousel.md`): `page` / `defaultPage` / `onPageChange(page,
 * details)`, `onPageChangeComplete`, `playing` / `defaultPlaying` /
 * `onPlayingChange`, `interval`, `orientation`, `align`, `slidesPerPage` (how
 * far a step moves), `loop`, `skipSnaps`, `dragFree`, `drag`, `controller`
 * (`createCarouselController()`), `render`, and the region's native attributes
 * (name it with `aria-label`). `children` are its parts.
 */
export type CarouselProps = Omit<
	ComponentProps<typeof Sdk.Carousel>,
	keyof CarouselOwn
> &
	CarouselOwn

/** Fluid Functionalism carousel: the region around the slides and controls. */
export function Carousel(props: CarouselProps) {
	const rest = omit(props, 'slidesPerView', 'size', 'styles', 'class', 'style')
	const look = () => carouselStyle({ size: props.size })
	return (
		<CarouselContext value={{ perView: () => props.slidesPerView ?? 1 }}>
			<Sdk.Carousel
				{...rest}
				{...withStyleX(() => look().root(props.styles), props)}
			/>
		</CarouselContext>
	)
}

type PartOwn = {
	/** StyleX overrides, composed after Glaze's. */
	styles?: StyleArg
}

export type CarouselViewportProps = Omit<
	ComponentProps<typeof Sdk.CarouselViewport>,
	keyof PartOwn
> &
	PartOwn

/** The scrolling window onto the slides: a focus ring for the arrow keys. */
export function CarouselViewport(props: CarouselViewportProps) {
	const rest = omit(props, 'styles', 'class', 'style')
	return (
		<Sdk.CarouselViewport
			{...rest}
			{...withStyleX(() => carouselStyle().viewport(props.styles), props)}
		/>
	)
}

export type CarouselContentProps = Omit<
	ComponentProps<typeof Sdk.CarouselContent>,
	keyof PartOwn
> &
	PartOwn

/** The row (a column when vertical) of slides, a gutter apart. */
export function CarouselContent(props: CarouselContentProps) {
	const rest = omit(props, 'styles', 'class', 'style')
	return (
		<Sdk.CarouselContent
			{...rest}
			{...withStyleX(() => carouselStyle().content(props.styles), props)}
		/>
	)
}

export type CarouselItemProps = Omit<
	ComponentProps<typeof Sdk.CarouselItem>,
	keyof PartOwn
> &
	PartOwn

/** One slide, as wide as the carousel's `slidesPerView` makes it. */
export function CarouselItem(props: CarouselItemProps) {
	const rest = omit(props, 'styles', 'class', 'style')
	const carousel = useContext(CarouselContext)
	return (
		<Sdk.CarouselItem
			{...rest}
			{...withStyleX(
				() =>
					carouselStyle({ perView: carousel?.perView() }).item(props.styles),
				props,
			)}
		/>
	)
}

type StepOwn = {
	/** The button's name. Defaults: "Previous slide", "Next slide". */
	label?: string
	/** StyleX overrides, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `CarouselPrevious` props verbatim (`controller` for a button outside
 * the carousel, `render` with a `<button>` host, native attributes), plus
 * Glaze's data props. `children` is withheld: Glaze draws the chevron.
 */
export type CarouselPreviousProps = Omit<
	ComponentProps<typeof Sdk.CarouselPrevious>,
	keyof StepOwn | 'children'
> &
	StepOwn

/** Goes to the previous page; `aria-disabled` on the first, still focusable. */
export function CarouselPrevious(props: CarouselPreviousProps) {
	const rest = omit(props, 'label', 'styles', 'class', 'style')
	const look = carouselStyle()
	return (
		<Sdk.CarouselPrevious
			{...rest}
			aria-label={props['aria-label'] ?? props.label ?? 'Previous slide'}
			{...withStyleX(() => look.step(props.styles), props)}
		>
			<IconChevronLeft aria-hidden="true" {...look.glyph()} />
		</Sdk.CarouselPrevious>
	)
}

/** `CarouselPrevious`'s props, for Next. */
export type CarouselNextProps = Omit<
	ComponentProps<typeof Sdk.CarouselNext>,
	keyof StepOwn | 'children'
> &
	StepOwn

/** Goes to the next page; `aria-disabled` on the last, still focusable. */
export function CarouselNext(props: CarouselNextProps) {
	const rest = omit(props, 'label', 'styles', 'class', 'style')
	const look = carouselStyle()
	return (
		<Sdk.CarouselNext
			{...rest}
			aria-label={props['aria-label'] ?? props.label ?? 'Next slide'}
			{...withStyleX(() => look.step(props.styles), props)}
		>
			<IconChevronRight aria-hidden="true" {...look.glyph()} />
		</Sdk.CarouselNext>
	)
}

type IndicatorGroupOwn = {
	/**
	 * How many indicators to write: one per slide (UI SDK hides those past the
	 * page count, so the same markup fits any page size).
	 */
	count: number
	/** An indicator's name from its page. Default `Page ${page}`. */
	label?: (page: number) => string
	/** StyleX overrides for the group, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `CarouselIndicatorGroup` props verbatim (`controller`, `render`,
 * native attributes; name the tablist with `aria-label`), plus Glaze's data
 * props. `children` is withheld: Glaze writes `count` dots.
 */
export type CarouselIndicatorGroupProps = Omit<
	ComponentProps<typeof Sdk.CarouselIndicatorGroup>,
	keyof IndicatorGroupOwn | 'children'
> &
	IndicatorGroupOwn

/**
 * The dots: a tablist with one tab stop, a dot per page, each in an 18px round
 * hit area. The current one stretches into a pill that fills over the interval
 * while rotating.
 */
export function CarouselIndicatorGroup(props: CarouselIndicatorGroupProps) {
	const rest = omit(props, 'count', 'label', 'styles', 'class', 'style')
	const look = carouselStyle()
	const pages = () => Array.from({ length: props.count }, (_, i) => i + 1)
	return (
		<Sdk.CarouselIndicatorGroup
			{...rest}
			{...withStyleX(() => look.indicators(props.styles), props)}
			ref={[
				rest.ref,
				// FF CarouselDots: one hover halo gliding between the dots.
				motion((element: HTMLElement) =>
					attachFluidHover(element, {
						rows: '[role="tab"]',
						axis: 'x',
						highlight: look.indicatorHighlight(),
					}),
				),
			]}
		>
			<For each={pages()}>
				{(page) => (
					<Sdk.CarouselIndicator
						page={page}
						aria-label={props.label?.(page) ?? `Page ${page}`}
						{...look.indicator()}
					>
						<span {...look.indicatorDot()}>
							<span {...look.indicatorFill()} />
						</span>
					</Sdk.CarouselIndicator>
				)}
			</For>
		</Sdk.CarouselIndicatorGroup>
	)
}

type PlayToggleOwn = {
	/** The name while stopped. Default "Start rotation". */
	playLabel?: string
	/** The name while rotating. Default "Stop rotation". */
	pauseLabel?: string
	/** StyleX overrides, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `CarouselPlayToggle` props verbatim (`controller`, `render`, native
 * attributes), plus Glaze's data props. `children` is withheld: Glaze draws the
 * play or pause glyph and names the button from the rotation.
 */
export type CarouselPlayToggleProps = Omit<
	ComponentProps<typeof Sdk.CarouselPlayToggle>,
	keyof PlayToggleOwn | 'children'
> &
	PlayToggleOwn

/** Starts and stops rotation; its name says which it will do. */
export function CarouselPlayToggle(props: CarouselPlayToggleProps) {
	const rest = omit(
		props,
		'playLabel',
		'pauseLabel',
		'styles',
		'class',
		'style',
	)
	const look = carouselStyle()
	return (
		<Sdk.CarouselPlayToggle
			{...rest}
			{...withStyleX(() => look.step(props.styles), props)}
		>
			{(state: Sdk.CarouselPlayToggleState) => (
				<>
					<Show
						when={state.playing}
						fallback={<IconPlay aria-hidden="true" {...look.glyph()} />}
					>
						<IconPause aria-hidden="true" {...look.glyph()} />
					</Show>
					<span {...look.label()}>
						{state.playing
							? (props.pauseLabel ?? 'Stop rotation')
							: (props.playLabel ?? 'Start rotation')}
					</span>
				</>
			)}
		</Sdk.CarouselPlayToggle>
	)
}
