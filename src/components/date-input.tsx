import * as Sdk from '@ui-sdk/solid/date-input'
import { For, omit, type ComponentProps } from 'solid-js'

import type { StyleArg } from '../stylex/compose'
import type { ControlVariant } from '../stylex/control-frame'
import type { DateInputStyleOptions } from '../stylex/date-input'

import { FrameTick, useFieldFrame } from '../primitives/control-frame'
import { withStyleX } from '../stylex/compose'
import { dateInputStyle } from '../stylex/date-input'

// Date Input on UI SDK (docs/ui-sdk-migration/components/date-input.md): UI
// SDK's root and model verbatim (`node_modules/@ui-sdk/solid/docs/components/
// date-input.md`). UI SDK owns the segments in the locale's order, typing,
// stepping, paste, bounds, unavailable dates and the ISO form value; Glaze
// draws the box (the control frame in its group mode, one look with every
// control in a Field) and the segments. Built from public layers only:
// `primitives/date-input`, `primitives/control-frame` and `stylex/date-input`.

type DateInputOwn = {
	/** Pins the box to one density step; omitted, it follows the size theme. */
	size?: DateInputStyleOptions['size']
	/**
	 * How the box is drawn: `'bordered'` (default), `'borderless'`, or
	 * `'underline'` (editorial bottom rule only); omitted, inherits the
	 * enclosing `Field`'s `variant`.
	 */
	variant?: ControlVariant
	/** StyleX overrides for the box, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `DateInput` props verbatim (docs: `@ui-sdk/solid`
 * `components/date-input.md`): `value`, `defaultValue` (ISO dates, `null` while
 * incomplete), `onValueChange(value, details)`, `granularity` (`"day"`;
 * `"hour"`, `"minute"`, `"second"` add the time), `hourCycle`, `min`, `max`,
 * `unavailable`, `locale`, `disabled`, `readOnly`, `required`, `name`, `form`,
 * `controller`, `debug`, `render` and the group's attributes (`aria-label`).
 * `children` is withheld: Glaze renders the segments.
 */
export type DateInputProps = Omit<
	ComponentProps<typeof Sdk.DateInput>,
	keyof DateInputOwn | 'children'
> &
	DateInputOwn

/**
 * A date typed one part at a time, in the locale's order, inside one field box:
 * digits fill a part and move on, arrows step it. Named by a Field's label or
 * `aria-label`; the value is an ISO date.
 */
export function DateInput(props: DateInputProps) {
	const field = useFieldFrame()
	const rest = omit(props, 'size', 'variant', 'styles', 'class', 'style')
	const look = () =>
		dateInputStyle({
			size: props.size,
			variant: props.variant ?? field?.variant?.(),
		})
	return (
		<Sdk.DateInput
			{...rest}
			{...withStyleX(() => look().root(props.styles), props)}
		>
			{(state: Sdk.DateInputState) => (
				<>
					<For each={state.segments} keyed={(segment) => segment.key}>
						{(segment) => (
							<Sdk.DateInputSegment segment={segment()} {...look().segment()} />
						)}
					</For>
					<FrameTick {...look().tick()} path={look().tickPath()} />
				</>
			)}
		</Sdk.DateInput>
	)
}

export {
	createDateInputController,
	type DateInputChangeOptions,
	type DateInputController,
	type DateInputGranularity,
	type DateInputSegmentState,
	type DateInputState,
	type DateInputValueChangeReason,
	type DateMatchers,
} from '@ui-sdk/solid/date-input'
