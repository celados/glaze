import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { SizeName } from '../styles/theme-names'
import type { StyleArg, StyleProps } from './compose'

import { carouselStyles as c } from '../styles/carousel.stylex'
import { fluidHoverStyles } from '../styles/fluid-hover.stylex'
import { sizeThemes } from '../styles/theme-names'
import { buttonStyleList } from './button'
import { toSolid } from './compose'

/** A part's style list: StyleX's `StyleXStyles` rejects nested conditions. */
const ordered = (...styles: unknown[]) => styles as StyleXStyles[]

// `@celados/glaze/stylex/carousel`: the Fluid Functionalism carousel look, one
// function per part, on UI SDK's Carousel (`@celados/glaze/primitives/carousel`).
// The raw styles are src/styles/carousel.stylex.ts; the steps and the play
// toggle are secondary icon Buttons (`stylex/button`).
//
// The structure the selectors assume (the contract):
//
//   <Carousel {...root()}>                         data-playing, data-paused
//     <CarouselViewport {...viewport()}>
//       <CarouselContent {...content()}>
//         <CarouselItem {...item()}>…</CarouselItem>   `perView` to a view
//       </CarouselContent>
//     </CarouselViewport>
//     <div {...controls()}>                        a row of the app's
//       <CarouselPrevious {...step()}><svg {...glyph()} /></CarouselPrevious>
//       <CarouselIndicatorGroup {...indicators()}>
//         <CarouselIndicator {...indicator()}>     an 18px hit area
//           <span {...indicatorDot()}><span {...indicatorFill()} /></span>
//         </CarouselIndicator>
//                                       hover: `attachFluidHover` on the group,
//                                       `rows: '[role="tab"]'`, `axis: 'x'`,
//                                       `highlight: indicatorHighlight()`
//       </CarouselIndicatorGroup>
//       <CarouselPlayToggle {...step()}><svg {...glyph()} /><span {...label()} /></…>
//       <CarouselNext {...step()}><svg {...glyph()} /></CarouselNext>
//     </div>
//   </Carousel>
//
// - The current indicator's (`data-selected`) dot is a pill; the dot is the
//   indicator's direct child, the fill the dot's, and the fill runs over `--carousel-interval` while the root has
//   `data-playing`, held while it has `data-paused`.
// - The step glyphs mirror under an ancestor `[dir="rtl"]`.

export type CarouselStyleOptions = {
	/** Pins one density step; omitted, the region's size theme applies. */
	size?: SizeName
	/** How many slides one view shows (the slide basis). Default 1. */
	perView?: number
}

type CarouselPart =
	| 'root'
	| 'viewport'
	| 'content'
	| 'item'
	| 'controls'
	| 'step'
	| 'glyph'
	| 'label'
	| 'indicators'
	| 'indicator'
	| 'indicatorDot'
	| 'indicatorFill'
	| 'indicatorHighlight'

/**
 * The ordered StyleX styles of each part, for composing two parts' looks on one
 * element. The style functions are these lists through `stylex.props`, the
 * app's styles last.
 */
export function carouselStyleList(
	options: CarouselStyleOptions = {},
): Record<CarouselPart, StyleXStyles[]> {
	return {
		root: ordered(options.size ? sizeThemes[options.size] : null, c.root),
		viewport: ordered(c.viewport),
		content: ordered(c.content),
		item: ordered(c.item(Math.max(1, options.perView ?? 1))),
		controls: ordered(c.controls),
		step: buttonStyleList({ variant: 'secondary', iconOnly: true }).root,
		glyph: ordered(c.glyph),
		label: ordered(c.visuallyHidden),
		indicators: ordered(c.indicators),
		indicator: ordered(c.indicator),
		indicatorDot: ordered(c.indicatorDot),
		indicatorFill: ordered(c.indicatorFill),
		indicatorHighlight: ordered(
			fluidHoverStyles.highlight,
			c.indicatorHighlight,
		),
	}
}

/** One part: `(...styles) => { class, style }`, the app's styles last. */
export type CarouselPartStyle = (...styles: StyleArg[]) => StyleProps

/**
 * The Fluid Functionalism carousel look as part functions, one per element of
 * the structure above; each part takes extra StyleX styles, which compose after
 * its own and win conflicts:
 *
 * `const look = carouselStyle({ perView: 2 }); <CarouselItem {...look.item()}>`
 */
export function carouselStyle(
	options?: CarouselStyleOptions,
): Record<CarouselPart, CarouselPartStyle> {
	const list = carouselStyleList(options)
	const parts = {} as Record<CarouselPart, CarouselPartStyle>
	for (const part of Object.keys(list) as CarouselPart[])
		parts[part] = (...styles) => toSolid(stylex.props(...list[part], ...styles))
	return parts
}
