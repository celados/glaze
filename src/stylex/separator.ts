import type { StyleXStyles } from '@stylexjs/stylex'

import { separatorStyles as s } from '../styles/separator.stylex'
import { bindStyleList } from './compose'

// `@celados/glaze/stylex/separator`: the Fluid hairline on UI SDK's Separator
// (`@celados/glaze/primitives/separator`). The raw styles are
// src/styles/separator.stylex.ts.
//
// The structure the selectors assume (the contract):
//
//   <Separator {...separator().root()} />          `role="separator"` (or
//                                                  `role="none"` decorative)
//   <Separator orientation="vertical" {...separator().root()} />
//   <Separator aria-label="Or" {...separatorStyle({ labelled: true }).root()}>
//     <span {...separatorStyle().label()}>Or</span>   a horizontal row's text
//   </Separator>
//
// - The axis is UI SDK's `data-orientation` (`horizontal`, `vertical`) on the
//   element itself. A vertical line stretches to its row's height; a
//   horizontal one takes its container's width.
// - It may go on any element that carries `data-orientation` (an `<hr>`
//   through `render`, a toolbar's or a menu's separator).

export type SeparatorStyleOptions = {
	/** Keeps one gap from the ends of the line's axis. */
	inset?: boolean
	/** The full border ink instead of FF's 60% hairline. */
	strong?: boolean
	/**
	 * A horizontal row around a `label()` child (FF's FieldSeparator): 20px tall,
	 * the text centered between two full-ink rules.
	 */
	labelled?: boolean
}

type SeparatorPart = 'root' | 'label'

/**
 * The ordered StyleX styles of the separator, for composing its look with
 * another on one element (`separatorStyleList().root`).
 */
export function separatorStyleList(
	options: SeparatorStyleOptions = {},
): Record<SeparatorPart, StyleXStyles[]> {
	return {
		root: [
			s.root,
			options.inset ? s.inset : null,
			options.strong ? s.strong : null,
			options.labelled ? s.labelled : null,
		] as StyleXStyles[],
		label: [s.label] as StyleXStyles[],
	}
}

/**
 * The separator's look as a part function: `<Separator
 * {...separatorStyle().root()} />`. Extra StyleX styles compose after Glaze's
 * and win conflicts.
 */
export const separatorStyle = (options?: SeparatorStyleOptions) =>
	bindStyleList(separatorStyleList(options))
