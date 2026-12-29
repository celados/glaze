import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { SizeName } from '../styles/theme-names'
import type { StyleArg, StyleProps } from './compose'

import { fieldsetStyles as s } from '../styles/fieldset.stylex'
import { sizeThemes } from '../styles/theme-names'
import { toSolid } from './compose'

// `@celados/glaze/stylex/fieldset`: the Field Set look, one function per part,
// over UI SDK's `FieldSet` and `FieldLegend` (`@celados/glaze/primitives/
// fieldset`). The raw styles are src/styles/fieldset.stylex.ts; the fields
// inside are `stylex/field`'s.
//
// The structure the selectors assume (the contract):
//
//   <FieldSet {...root()}>                         UI SDK's `<fieldset>`
//     <FieldLegend {...legend()} />                its first child
//     <FieldDescription />                         Glaze's, under the legend
//     <FieldGroup>…fields…</FieldGroup>
//   </FieldSet>
//
// - The legend is the set's first child: the browser lays it in the set's
//   top border, as its first line.
// - The legend dims on UI SDK's `data-disabled`.

export type FieldsetStyleOptions = {
	/** Pins one density step; omitted, the region's size theme applies. */
	size?: SizeName
	/** The legend's look: a subtitle (default), or the field label's. */
	legend?: 'title' | 'label'
}

type FieldsetPart = 'root' | 'legend'

/**
 * The ordered StyleX styles of each part, for composing two parts' looks on one
 * element. The style functions are these lists through `stylex.props`, the
 * app's styles last.
 */
export function fieldsetStyleList(
	options: FieldsetStyleOptions = {},
): Record<FieldsetPart, StyleXStyles[]> {
	return {
		root: [
			options.size ? sizeThemes[options.size] : null,
			s.root,
		] as StyleXStyles[],
		legend: [
			s.legend,
			options.legend === 'label' ? s.legendLabel : null,
		] as StyleXStyles[],
	}
}

/** One part: `(...styles) => { class, style }`, the app's styles last. */
export type FieldsetPartStyle = (...styles: StyleArg[]) => StyleProps

/**
 * The Field Set look as part functions, one per element of the structure above:
 * `const f = fieldsetStyle(); <FieldSet {...f.root()}><FieldLegend
 * {...f.legend()}>Address</FieldLegend>…`
 */
export function fieldsetStyle(
	options?: FieldsetStyleOptions,
): Record<FieldsetPart, FieldsetPartStyle> {
	const list = fieldsetStyleList(options)
	const parts = {} as Record<FieldsetPart, FieldsetPartStyle>
	for (const part of Object.keys(list) as FieldsetPart[])
		parts[part] = (...styles) => toSolid(stylex.props(...list[part], ...styles))
	return parts
}
