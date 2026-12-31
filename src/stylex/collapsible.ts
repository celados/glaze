import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { SizeName } from '../styles/theme-names'
import type { StyleArg, StyleProps } from './compose'

import {
	collapsibleTriggerMarker,
	collapsibleStyles as s,
} from '../styles/collapsible.stylex'
import { sizeThemes } from '../styles/theme-names'

// `@celados/glaze/stylex/collapsible`: Fluid Functionalism's disclosure look
// (ThinkingSteps' trigger row and panel), one function per part. The raw
// styles are src/styles/collapsible.stylex.ts.
//
// The structure the selectors assume (the contract):
//
//   <Collapsible {...root()}>                    UI SDK's root
//     <CollapsibleTrigger {...trigger()}>        UI SDK's `<button>`
//       <span {...label()}>Details</span>
//       <IconChevronRight aria-hidden="true" {...chevron()} />
//     </CollapsibleTrigger>
//     <CollapsiblePanel {...panel()}>
//       <div {...body()}>…</div>                 the padded content box
//     </CollapsiblePanel>
//   </Collapsible>
//
// - States are UI SDK's attributes: `data-open` and `data-disabled` on the
//   root, trigger and panel; `data-starting-style` / `data-ending-style` on the
//   panel.
// - The trigger carries the trigger marker: the label and the chevron light on
//   its `:hover` and `data-open` (`when.ancestor`), so they sit inside it.
// - The panel's height runs between 0 and UI SDK's measured
//   `--collapsible-panel-height`, which it only reads; the padding goes on
//   `body`, outside the measured clip.
// - `highlight: 'item'` tints the open root (row and panel) with its
//   `::before`; `'trigger'` tints the open row while it is hovered; `'none'`
//   keeps only the hover fill. Every change is CSS: no motion function.

/**
 * What an open disclosure tints (FF accordion's `highlight`): `item` paints the
 * row and its panel as one block while open, `trigger` tints the row while it
 * is open and hovered, `none` keeps only the hover fill.
 */
export type CollapsibleHighlight = 'item' | 'trigger' | 'none'

export type CollapsibleStyleOptions = {
	/** What an open disclosure tints. Omitted, `trigger`. */
	highlight?: CollapsibleHighlight
	/** Pins it to one density step; omitted, the region's size theme. */
	size?: SizeName
	/**
	 * Removes horizontal padding from the trigger and panel body
	 * (`paddingInline: 0`), aligning both flush with surrounding content.
	 */
	flush?: boolean
}

type CollapsiblePart =
	| 'root'
	| 'trigger'
	| 'label'
	| 'chevron'
	| 'panel'
	| 'body'

/**
 * The ordered StyleX styles of each part, for composing two parts' looks on one
 * element (`collapsibleStyleList(options).trigger`). The style functions are
 * these lists through `stylex.props`, the app's styles last.
 */
export function collapsibleStyleList(
	options: CollapsibleStyleOptions = {},
): Record<CollapsiblePart, StyleXStyles[]> {
	const highlight = options.highlight ?? 'trigger'
	return {
		root: [
			options.size ? sizeThemes[options.size] : null,
			s.root,
			highlight === 'item' && s.tintItem,
		] as StyleXStyles[],
		trigger: [
			collapsibleTriggerMarker,
			s.trigger,
			highlight === 'trigger' && s.tintTrigger,
			options.flush && s.flush,
		] as StyleXStyles[],
		label: [s.label] as StyleXStyles[],
		chevron: [s.chevron] as StyleXStyles[],
		panel: [s.panel] as StyleXStyles[],
		body: [s.inner, options.flush && s.flush] as StyleXStyles[],
	}
}

/** One part: `(...styles) => { class, style }`, the app's styles last. */
export type CollapsiblePartStyle = (...styles: StyleArg[]) => StyleProps

/**
 * The disclosure look as part functions, one per element of the structure
 * above. Options apply to every part; each part takes extra StyleX styles (or a
 * `stylex.createTheme` theme), which compose after its own and win conflicts:
 *
 * `const c = collapsibleStyle(); <Collapsible {...c.root()}><CollapsibleTrigger
 * {...c.trigger()}><span {...c.label()}>Details</span><IconChevronRight
 * aria-hidden="true" {...c.chevron()} /></CollapsibleTrigger><CollapsiblePanel
 * {...c.panel()}><div {...c.body()}>…`
 */
export function collapsibleStyle(
	options?: CollapsibleStyleOptions,
): Record<CollapsiblePart, CollapsiblePartStyle> {
	const list = collapsibleStyleList(options)
	const bound = {} as Record<CollapsiblePart, CollapsiblePartStyle>
	for (const part of Object.keys(list) as CollapsiblePart[])
		bound[part] = (...styles) => stylex.props(...list[part], ...styles)
	return bound
}
