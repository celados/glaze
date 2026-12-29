import { Switch as SdkSwitch, SwitchThumb } from '@ui-sdk/solid/switch'
import { omit, Show, type ComponentProps } from 'solid-js'

import type { StyleArg } from '../stylex/compose'
import type { SwitchStyleOptions } from '../stylex/switch'

import { createSwitchDrag } from '../motion/fluid/switch'
import { chain, withStyleX } from '../stylex/compose'
import { switchStyle } from '../stylex/switch'

type SdkSwitchProps = ComponentProps<typeof SdkSwitch>

type SwitchOwn = {
	/**
	 * Visible label. The switch and the label sit in one `<label>` row, and the
	 * whole row toggles. Omit it for a bare track, and name the switch with
	 * `aria-label` or an outside label.
	 */
	label?: string
	/** Pins this switch to one density step; omitted, it follows the size theme. */
	size?: SwitchStyleOptions['size']
	/**
	 * The accent: a status (`'danger'`, `'success'`, `'warning'`, `'info'`),
	 * `'gray'` (ink) or an imported brand bundle. Omitted, it follows the
	 * region's brand. See `Color`.
	 */
	color?: SwitchStyleOptions['color']
	/** Radix's high contrast: step 12 for the solid fill and text. */
	highContrast?: boolean
	/**
	 * StyleX overrides for the switch (the track), composed after Glaze's. A
	 * dynamic style's inline values land beside the app's `style`.
	 */
	styles?: StyleArg
}

/**
 * UI SDK's `Switch` props verbatim (docs: `@ui-sdk/solid`
 * `components/switch.md`): `checked`, `defaultChecked`,
 * `onCheckedChange(checked, details)`, `disabled`, `readOnly`, `required`,
 * `name`, `value`, `form`, `controller`, `render`, and the `<button>`'s own
 * attributes and handlers, which land on the switch. Glaze adds the label and
 * its styling props. `children` is withheld: Glaze renders the thumb
 * (docs/ui-sdk-migration/map/switch.json).
 */
export type SwitchProps = Omit<SdkSwitchProps, keyof SwitchOwn | 'children'> &
	SwitchOwn

const own = ['label', 'size', 'color', 'highContrast', 'styles'] as const

/**
 * Fluid Functionalism Switch on UI SDK's Switch: the whole labeled row toggles,
 * the thumb drags, stretches on hover and squashes on press, and every shape
 * change follows the `moderate` spring. UI SDK owns the checked state, the
 * `switch` role, the keyboard and the form input. Built from public layers
 * only: `primitives/switch`, `stylex/switch` and `motion/switch`.
 */
export function Switch(props: SwitchProps) {
	const rest = omit(props, ...own, 'class', 'style')
	const drag = createSwitchDrag()
	const labeled = () => props.label !== undefined
	const sw = () =>
		switchStyle({
			size: props.size,
			color: props.color,
			highContrast: props.highContrast,
			bare: !labeled(),
		})
	// Bare, the switch is the frame: the drag composes after the app's handlers.
	const bareDrag = () =>
		labeled()
			? {}
			: {
					onPointerDown: chain(props.onPointerDown, drag.onPointerDown),
					onPointerMove: chain(props.onPointerMove, drag.onPointerMove),
					onPointerUp: chain(props.onPointerUp, drag.onPointerUp),
					onPointerCancel: chain(props.onPointerCancel, drag.onPointerCancel),
				}

	const control = () => (
		<SdkSwitch
			{...rest}
			{...bareDrag()}
			{...withStyleX(() => sw().track(props.styles), props)}
		>
			<SwitchThumb {...sw().thumb()} />
		</SdkSwitch>
	)

	return (
		<Show when={labeled()} fallback={control()}>
			<label
				{...sw().row()}
				onPointerDown={drag.onPointerDown}
				onPointerMove={drag.onPointerMove}
				onPointerUp={drag.onPointerUp}
				onPointerCancel={drag.onPointerCancel}
			>
				{control()}
				<span {...sw().label()}>{props.label}</span>
			</label>
		</Show>
	)
}

export { createSwitchController } from '@ui-sdk/solid/switch'
export type {
	SwitchCheckedChangeReason,
	SwitchController,
	SwitchState,
} from '@ui-sdk/solid/switch'
