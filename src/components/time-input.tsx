import * as Sdk from '@ui-sdk/solid/time-input'
import { For, omit, type ComponentProps } from 'solid-js'

import type { StyleArg } from '../stylex/compose'
import type { ControlVariant } from '../stylex/control-frame'
import type { TimeInputStyleOptions } from '../stylex/time-input'

import { FrameTick, useFieldFrame } from '../primitives/control-frame'
import { withStyleX } from '../stylex/compose'
import { timeInputStyle } from '../stylex/time-input'

// Time Input on UI SDK (docs/ui-sdk-migration/components/time-input.md): UI
// SDK's root and model verbatim (`node_modules/@ui-sdk/solid/docs/components/
// time-input.md`). UI SDK owns the segments on the locale's clock, typing,
// stepping, paste, bounds and the 24-hour form value; Glaze
// draws the box (the control frame in its group mode, one look with every
// control in a Field) and the segments. Built from public layers only:
// `primitives/time-input`, `primitives/control-frame` and `stylex/time-input`.

type TimeInputOwn = {
	/** Pins the box to one density step; omitted, it follows the size theme. */
	size?: TimeInputStyleOptions['size']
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
 * UI SDK's `TimeInput` props verbatim (docs: `@ui-sdk/solid`
 * `components/time-input.md`): `value`, `defaultValue` (24-hour times like
 * `"14:30"`, `null` while incomplete), `onValueChange(value, details)`,
 * `granularity` (`"hour"`, `"minute"`, `"second"`), `hourCycle` (12 or 24),
 * `min`, `max`, `locale`, `disabled`, `readOnly`, `required`, `name`, `form`,
 * `controller`, `debug`, `render` and the group's attributes (`aria-label`).
 * `children` is withheld: Glaze renders the segments.
 */
export type TimeInputProps = Omit<
	ComponentProps<typeof Sdk.TimeInput>,
	keyof TimeInputOwn | 'children'
> &
	TimeInputOwn

/**
 * A time of day typed one part at a time, on the locale's clock, inside one
 * field box: digits fill a part and move on, arrows step it, A or P picks the
 * half of the day. Named by a Field's label or `aria-label`; the value is a
 * 24-hour time.
 */
export function TimeInput(props: TimeInputProps) {
	const field = useFieldFrame()
	const rest = omit(props, 'size', 'variant', 'styles', 'class', 'style')
	const look = () =>
		timeInputStyle({
			size: props.size,
			variant: props.variant ?? field?.variant?.(),
		})
	return (
		<Sdk.TimeInput
			{...rest}
			{...withStyleX(() => look().root(props.styles), props)}
		>
			{(state: Sdk.TimeInputState) => (
				<>
					<For each={state.segments} keyed={(segment) => segment.key}>
						{(segment) => (
							<Sdk.TimeInputSegment segment={segment()} {...look().segment()} />
						)}
					</For>
					<FrameTick {...look().tick()} path={look().tickPath()} />
				</>
			)}
		</Sdk.TimeInput>
	)
}

export {
	createTimeInputController,
	type TimeInputChangeOptions,
	type TimeInputController,
	type TimeInputGranularity,
	type TimeInputSegmentState,
	type TimeInputState,
	type TimeInputValueChangeReason,
} from '@ui-sdk/solid/time-input'
