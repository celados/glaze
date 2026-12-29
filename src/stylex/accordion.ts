import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { SizeName } from '../styles/theme-names'
import type { StyleArg, StyleProps } from './compose'

import { accordionPartStyles as s } from '../styles/accordion.stylex'
import { sizeThemes } from '../styles/theme-names'
import { toSolid } from './compose'

// `@celados/glaze/stylex/accordion`: the Fluid Functionalism Accordion look,
// one function per part. The raw styles are src/styles/accordion.stylex.ts.
//
// The structure the selectors assume (the contract):
//
//   <Accordion {...root()}>                       UI SDK's root
//     <AccordionItem {...item()} value="a">       the box the open tint fills
//       <AccordionHeader {...header()}>           an `<h3>` by default
//         <AccordionTrigger {...trigger()}>       `data-slot="accordion-trigger"`
//           <span {...label()}>                   the label cell: two copies
//             <span aria-hidden="true" {...labelReserve()}>Shipping</span>
//             <span {...labelText()}>Shipping</span>
//           </span>
//           <span aria-hidden="true" {...chevron()}>
//             <IconChevronRight {...glyph()} />
//           </span>
//         </AccordionTrigger>
//       </AccordionHeader>
//       <AccordionPanel {...panel()}>
//         <div {...body()}>…</div>                the padded content box
//       </AccordionPanel>
//     </AccordionItem>
//   </Accordion>
//
// - States are UI SDK's attributes: `data-open` and `data-disabled` on the item,
//   trigger and panel; `data-starting-style` / `data-ending-style` on the
//   panel. The label, chevron and glyph read their trigger's state through
//   `[data-slot="accordion-trigger"]` ancestors, so they sit inside it.
// - The panel's height runs between 0 and UI SDK's measured
//   `--accordion-panel-height`, which it only reads; UI SDK keeps the panel
//   mounted until the exit has finished. The padding goes on `body`, outside
//   the measured clip.
// - `labelReserve` is a hidden semibold copy that reserves the open width, so
//   opening an item does not reflow its row. Keep it `aria-hidden`.
// - `highlight: 'item'` tints the open item (row and panel) with the item's
//   `::before`; `'trigger'` tints the open row while it is hovered. The hover
//   fill is each trigger's `::after`, the focus ring its outline: CSS, no
//   motion function.

/**
 * What an open item tints. `item` paints the row and its panel as one block and
 * holds while it stays open; `trigger` tints only the row, and only while it is
 * hovered.
 */
export type AccordionHighlight = 'item' | 'trigger'

export type AccordionStyleOptions = {
	/** What an open item tints. Omitted, `item`. */
	highlight?: AccordionHighlight
	/** Pins the rows to one density step; omitted, the region's size theme. */
	size?: SizeName
}

type AccordionPart =
	| 'root'
	| 'item'
	| 'header'
	| 'trigger'
	| 'label'
	| 'labelReserve'
	| 'labelText'
	| 'chevron'
	| 'glyph'
	| 'panel'
	| 'body'

/**
 * The ordered StyleX styles of each part, for composing two parts' looks on one
 * element (`accordionStyleList(options).trigger`). The style functions are
 * these lists through `stylex.props`, the app's styles last.
 */
export function accordionStyleList(
	options: AccordionStyleOptions = {},
): Record<AccordionPart, StyleXStyles[]> {
	const highlight = options.highlight ?? 'item'
	return {
		root: [
			options.size ? sizeThemes[options.size] : null,
			s.root,
		] as StyleXStyles[],
		item: [s.item, highlight === 'item' && s.itemTint] as StyleXStyles[],
		header: [s.header] as StyleXStyles[],
		trigger: [
			s.trigger,
			highlight === 'trigger' && s.triggerTint,
		] as StyleXStyles[],
		label: [s.labelCell] as StyleXStyles[],
		labelReserve: [s.stack, s.ghost] as StyleXStyles[],
		labelText: [s.stack, s.label] as StyleXStyles[],
		chevron: [s.chevron] as StyleXStyles[],
		glyph: [s.glyph] as StyleXStyles[],
		panel: [s.panel] as StyleXStyles[],
		body: [s.inner] as StyleXStyles[],
	}
}

/** One part: `(...styles) => { class, style }`, the app's styles last. */
export type AccordionPartStyle = (...styles: StyleArg[]) => StyleProps

/**
 * The Accordion look as part functions, one per element of the structure above.
 * Options apply to every part; each part takes extra StyleX styles (or a
 * `stylex.createTheme` theme), which compose after its own and win conflicts:
 *
 * `const a = accordionStyle(); <Accordion {...a.root()}><AccordionItem
 * {...a.item()} value="a"><AccordionHeader {...a.header()}><AccordionTrigger
 * {...a.trigger()}><span {...a.label()}>…</span><span aria-hidden="true"
 * {...a.chevron()}><Icon {...a.glyph()} /></span></AccordionTrigger>
 * </AccordionHeader><AccordionPanel {...a.panel()}><div {...a.body()}>…`
 *
 * The panel's height, the chevron's turn and the tints are CSS; no motion
 * function is needed.
 */
export function accordionStyle(
	options?: AccordionStyleOptions,
): Record<AccordionPart, AccordionPartStyle> {
	const list = accordionStyleList(options)
	const bound = {} as Record<AccordionPart, AccordionPartStyle>
	for (const part of Object.keys(list) as AccordionPart[])
		bound[part] = (...styles) => toSolid(stylex.props(...list[part], ...styles))
	return bound
}
