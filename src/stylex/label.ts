import type { StyleXStyles } from '@stylexjs/stylex'

import { labelStyles as s } from '../styles/label.stylex'
import { bindStyleList } from './compose'

// `@celados/glaze/stylex/label`: the Fluid control label on UI SDK's Label
// (`@celados/glaze/primitives/label`). The raw styles are
// src/styles/label.stylex.ts.
//
// The structure the selectors assume (the contract):
//
//   <Label {...label().root()} for="volume">Volume</Label>   a native <label>
//   <Label {...label().root()}><Checkbox …/>Accept</Label>   wrapping its
//                                                           control: a row
//
// - No state attributes: UI SDK's Label has none.

export type LabelStyleOptions = {
	/** The muted ink of a Field's label, for a label above its control. */
	muted?: boolean
}

type LabelPart = 'root'

/**
 * The ordered StyleX styles of the label, for composing its look with another
 * on one element (`labelStyleList().root`).
 */
export function labelStyleList(
	options: LabelStyleOptions = {},
): Record<LabelPart, StyleXStyles[]> {
	return { root: [s.root, options.muted ? s.muted : null] as StyleXStyles[] }
}

/**
 * The label's look as a part function: `<Label {...labelStyle().root()}
 * for="plan">Plan</Label>`. Extra StyleX styles compose after Glaze's and win
 * conflicts.
 */
export const labelStyle = (options?: LabelStyleOptions) =>
	bindStyleList(labelStyleList(options))
