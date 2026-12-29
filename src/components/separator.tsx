import * as Sdk from '@ui-sdk/solid/separator'
import { omit, Show, type ComponentProps } from 'solid-js'

import type { StyleArg } from '../stylex/compose'

import { withStyleX } from '../stylex/compose'
import { separatorStyle } from '../stylex/separator'

// Separator on UI SDK's Separator
// (docs/ui-sdk-migration/components/separator.md). UI SDK owns the role
// (`separator`, or `none` when `decorative`), `aria-orientation` and
// `data-orientation`; Glaze draws FF's hairline. Built from public layers
// only: `primitives/separator` and `stylex/separator`.

export type { SeparatorState } from '@ui-sdk/solid/separator'

type SeparatorOwn = {
	/** Keeps one gap from the ends of the line's axis. */
	inset?: boolean
	/** The full border ink instead of FF's 60% hairline. */
	strong?: boolean
	/**
	 * Text in the middle of a horizontal line ("Or continue with", FF's
	 * FieldSeparator): a 20px row, the label in the muted caption between two
	 * rules. It names the separator (`aria-label`) unless `decorative`, where it
	 * is read as plain text.
	 */
	label?: string
	/**
	 * StyleX overrides for the line, composed after Glaze's. A dynamic style's
	 * inline values land beside the app's `style`.
	 */
	styles?: StyleArg
}

/**
 * UI SDK's `Separator` props verbatim (docs: `@ui-sdk/solid`
 * `components/separator.md`): `orientation`, `decorative`, `render` (an
 * `<hr>`), and the `<div>`'s attributes and handlers. `children` is withheld: a
 * line has no content.
 */
export type SeparatorProps = Omit<
	ComponentProps<typeof Sdk.Separator>,
	keyof SeparatorOwn | 'children'
> &
	SeparatorOwn

/**
 * A hairline between groups of content: across its container, or, with
 * `orientation="vertical"`, the full height of its row; with `label`, text
 * between two rules. `decorative` hides it
 * from assistive technology when the content already says the groups are
 * separate.
 */
export function Separator(props: SeparatorProps) {
	const look = () =>
		separatorStyle({
			inset: props.inset,
			strong: props.strong,
			labelled: !!props.label,
		})
	return (
		<Sdk.Separator
			// A separator's content is presentational: the label names it.
			aria-label={props.label && !props.decorative ? props.label : undefined}
			{...omit(props, 'inset', 'strong', 'label', 'styles', 'class', 'style')}
			{...withStyleX(() => look().root(props.styles), props)}
		>
			<Show when={props.label}>
				{(label) => <span {...look().label()}>{label()}</span>}
			</Show>
		</Sdk.Separator>
	)
}
