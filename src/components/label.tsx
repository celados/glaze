import * as Sdk from '@ui-sdk/solid/label'
import { omit, type ComponentProps } from 'solid-js'

import type { StyleArg } from '../stylex/compose'

import { withStyleX } from '../stylex/compose'
import { labelStyle } from '../stylex/label'

// Label on UI SDK's Label (docs/ui-sdk-migration/components/label.md). UI SDK
// names any control its `for` points at (a radio group, a slider's thumb, a
// switch) and lets a press on the label reach it; Glaze draws FF's control
// label. Inside a Glaze `Field`, the field's own label does this and more.
// Built from public layers only: `primitives/label` and `stylex/label`.

type LabelOwn = {
	/** The muted ink of a Field's label, for a label above its control. */
	muted?: boolean
	/**
	 * StyleX overrides for the label, composed after Glaze's. A dynamic style's
	 * inline values land beside the app's `style`.
	 */
	styles?: StyleArg
}

/**
 * UI SDK's `Label` props verbatim (docs: `@ui-sdk/solid`
 * `components/label.md`): `for`, `render`, and the `<label>`'s attributes and
 * handlers. `children` is the label's text, or the control it wraps beside its
 * text.
 */
export type LabelProps = Omit<
	ComponentProps<typeof Sdk.Label>,
	keyof LabelOwn
> &
	LabelOwn

/**
 * A control's visible name: point `for` at the control's `id`, or wrap the
 * control. A press focuses the control, checks a checkbox or a switch, or
 * focuses a group's checked radio, as a native label would.
 */
export function Label(props: LabelProps) {
	return (
		<Sdk.Label
			{...omit(props, 'muted', 'styles', 'class', 'style')}
			{...withStyleX(
				() => labelStyle({ muted: props.muted }).root(props.styles),
				props,
			)}
		/>
	)
}
