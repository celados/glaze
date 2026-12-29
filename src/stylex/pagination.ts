import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { SizeName } from '../styles/theme-names'
import type { StyleArg, StyleProps } from './compose'

import { fluidHoverStyles } from '../styles/fluid-hover.stylex'
import { paginationStyles as s } from '../styles/pagination.stylex'
import { sizeThemes } from '../styles/theme-names'
import { buttonStyleList } from './button'
import { toSolid } from './compose'

// `@celados/glaze/stylex/pagination`: the Fluid Functionalism pager look, one
// function per part. The raw styles are src/styles/pagination.stylex.ts; the
// steps are ghost Buttons (`stylex/button`).
//
// The structure the selectors assume (the contract):
//
//   <Pagination {...root()} pageCount={10}>      UI SDK's `<nav>`
//     <PaginationList {...list()}>               the `<ul>`
//       {(state) => <>
//         <PaginationItem {...item()}>
//           <PaginationPrevious {...stepBefore()}>
//             <IconChevronLeft {...stepGlyph()} />
//           </PaginationPrevious>
//         </PaginationItem>
//         <PaginationItem {...item()}>          one per `state.items` number
//           <PaginationLink {...link()} page={3}>
//             <span aria-hidden="true" data-label="3" {...linkReserve()} />
//             <span {...linkText()}>3</span>
//           </PaginationLink>
//         </PaginationItem>
//         <PaginationItem {...item()}>          one per `state.items` string
//           <PaginationEllipsis {...ellipsis()}>…</PaginationEllipsis>
//         </PaginationItem>
//         <PaginationItem {...text()}>Page 2 of 10</PaginationItem>
//         …Next and Last with stepAfter()
//       </>}
//     </PaginationList>
//   </Pagination>
//
// - States are UI SDK's: `aria-current="page"` on the current link,
//   `data-disabled` / `aria-disabled` on a step at the range's end (it stays
//   focusable), `data-slot`s for every part.
// - `linkReserve` is a hidden semibold copy drawn from its `data-label`
//   (generated content, so the link's text stays the number once), which
//   reserves the current page's width. Keep it `aria-hidden` and empty.
// - `linkText` and `linkReserve` dim inside an `aria-disabled="true"` link
//   (`:is([aria-disabled="true"] > *)`), so they are the link's direct
//   children: a disabled pager dims the labels, not the current tint.
// - A step is a ghost Button (`buttonStyleList`): `stepLabel: true` for steps
//   with a text label beside the glyph, glyph-only (named by `aria-label`)
//   otherwise. `stepBefore` (First, Previous) and `stepAfter` (Next, Last) put
//   the glyph on that side; `stepGlyph` mirrors right to left.
// - `disabled` dims the whole pager and takes pointer input away; pass UI
//   SDK's `disabled` to the root as well, which gives every page and step
//   `aria-disabled` and ignores their presses (the pre-bound `Pagination`
//   does both).
// - Hover and keyboard focus are one surface sliding between the pages: attach
//   `attachFluidHover` (`@celados/glaze/motion/fluid-hover`) to the list with
//   `rows: '[data-slot="pagination-link"]'` and `highlight: highlight()`. The
//   rest is CSS.

export type PaginationStyleOptions = {
	/** Pins the pager to one density step; omitted, the region's size theme. */
	size?: SizeName
	/** The pager dims to 50% and takes no pointer input (FF Button's). */
	disabled?: boolean
	/**
	 * The steps carry a text label beside the glyph ("Previous"); omitted, they
	 * are glyph-only.
	 */
	stepLabel?: boolean
}

type PaginationPart =
	| 'root'
	| 'list'
	| 'highlight'
	| 'item'
	| 'link'
	| 'linkReserve'
	| 'linkText'
	| 'ellipsis'
	| 'text'
	| 'stepBefore'
	| 'stepAfter'
	| 'stepGlyph'

/**
 * The ordered StyleX styles of each part, for composing two parts' looks on one
 * element (`paginationStyleList(options).link`). The style functions are these
 * lists through `stylex.props`, the app's styles last.
 */
export function paginationStyleList(
	options: PaginationStyleOptions = {},
): Record<PaginationPart, StyleXStyles[]> {
	const iconOnly = !options.stepLabel
	return {
		root: [
			options.size ? sizeThemes[options.size] : null,
			s.root,
			options.disabled && s.rootDisabled,
		] as StyleXStyles[],
		list: [s.list] as StyleXStyles[],
		highlight: [fluidHoverStyles.highlight, s.highlight] as StyleXStyles[],
		item: [s.item] as StyleXStyles[],
		link: [s.link] as StyleXStyles[],
		linkReserve: [s.stack, s.trim, s.ghost] as StyleXStyles[],
		linkText: [s.stack, s.trim] as StyleXStyles[],
		ellipsis: [s.ellipsis] as StyleXStyles[],
		text: [s.item, s.text] as StyleXStyles[],
		stepBefore: [
			...buttonStyleList({
				variant: 'ghost',
				iconOnly,
				leadingIcon: !iconOnly,
			}).root,
			s.stepBefore,
		] as StyleXStyles[],
		stepAfter: [
			...buttonStyleList({
				variant: 'ghost',
				iconOnly,
				trailingIcon: !iconOnly,
			}).root,
			s.stepAfter,
		] as StyleXStyles[],
		stepGlyph: [...buttonStyleList().icon, s.glyph] as StyleXStyles[],
	}
}

/** One part: `(...styles) => { class, style }`, the app's styles last. */
export type PaginationPartStyle = (...styles: StyleArg[]) => StyleProps

/**
 * The pager look as part functions, one per element of the structure above.
 * Options apply to every part; each part takes extra StyleX styles (or a
 * `stylex.createTheme` theme), which compose after its own and win conflicts:
 *
 * `const p = paginationStyle(); <Pagination {...p.root()}
 * pageCount={10}><PaginationList {...p.list()}>{(state) => <For
 * each={state.items}>{(entry) => <PaginationItem {...p.item()}>…` (see the
 * structure above).
 */
export function paginationStyle(
	options?: PaginationStyleOptions,
): Record<PaginationPart, PaginationPartStyle> {
	const list = paginationStyleList(options)
	const bound = {} as Record<PaginationPart, PaginationPartStyle>
	for (const part of Object.keys(list) as PaginationPart[])
		bound[part] = (...styles) => toSolid(stylex.props(...list[part], ...styles))
	return bound
}
