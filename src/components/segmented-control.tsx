import { dynamic } from '@solidjs/web'
import * as Sdk from '@ui-sdk/solid/segmented-control'
import {
	createContext,
	omit,
	Show,
	useContext,
	type ComponentProps,
} from 'solid-js'

import type { IconComponent } from '../primitives/icon'
import type { StyleArg } from '../stylex/compose'
import type {
	SegmentedControlOverflow,
	SegmentedControlStyleOptions,
} from '../stylex/segmented-control'

import { withStyleX } from '../stylex/compose'
import { segmentedControlStyle } from '../stylex/segmented-control'

export type { SegmentedControlOverflow } from '../stylex/segmented-control'

// Look context for root appearance options that affect items (`overflow`);
// defaults to unset so an item rendered outside `<SegmentedControl>` still works.
const LookContext = createContext<{
	overflow: () => SegmentedControlOverflow | undefined
}>({ overflow: () => undefined })

// SegmentedControl on UI SDK
// (docs/ui-sdk-migration/components/segmented-control.md). UI SDK owns the
// value, the `radiogroup` / `radio` roles, the roving tab stop, the arrows
// (which check as they move), the form input and the checked item's geometry;
// Glaze draws the muted track, the pill that slides to the choice and
// the items. Built from public layers only: `primitives/segmented-control` and
// `stylex/segmented-control`.

type SegmentedControlOwn = {
	/** Pins the control to one density step; omitted, it follows the size theme. */
	size?: SegmentedControlStyleOptions['size']
	/**
	 * Behavior when options exceed the container width (e.g. phone screens):
	 * `'wrap'` tightens item padding and allows multi-line labels; `'scroll'`
	 * keeps single-line labels and scrolls horizontally without showing the
	 * platform scrollbar. Omitted, labels stay single-line without scrolling.
	 */
	overflow?: SegmentedControlStyleOptions['overflow']
	/** StyleX overrides for the root (the track), composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `SegmentedControl` props verbatim (docs: `@ui-sdk/solid`
 * `components/segmented-control.md`): `value`, `defaultValue`,
 * `onValueChange(value, details)`, `disabled`, `readOnly`, `required`, `name`,
 * `form`, `loop`, `orientation`, `controller`, `render`, `children` (the
 * `SegmentedControlItem`s) and the `<div>`'s own attributes. Name it with
 * `aria-label` or a `Field`. Glaze renders the indicator before the items. `T`
 * is inferred from `value`, `defaultValue` or `onValueChange`.
 */
export type SegmentedControlProps<T extends string = string> = Omit<
	ComponentProps<typeof Sdk.SegmentedControl<T>>,
	keyof SegmentedControlOwn
> &
	SegmentedControlOwn

/**
 * A row of options where exactly one is on: a muted track and a pill
 * that slides to the checked item on the `moderate` spring. A radio group for
 * assistive technology; use Tabs when the options switch panels.
 */
export function SegmentedControl<T extends string = string>(
	props: SegmentedControlProps<T>,
) {
	const rest = omit(
		props,
		'size',
		'overflow',
		'styles',
		'class',
		'style',
		'children',
	)
	const sc = () =>
		segmentedControlStyle({ size: props.size, overflow: props.overflow })
	return (
		<LookContext value={{ overflow: () => props.overflow }}>
			<Sdk.SegmentedControl<T>
				{...rest}
				{...withStyleX(() => sc().root(props.styles), props)}
			>
				{(state: Sdk.SegmentedControlState) => {
					const children = props.children
					return (
						<>
							<Sdk.SegmentedControlIndicator {...sc().indicator()} />
							{typeof children === 'function' ? children(state) : children}
						</>
					)
				}}
			</Sdk.SegmentedControl>
		</LookContext>
	)
}

type SegmentedControlItemOwn = {
	/** The item's text; it names the radio. */
	label: string
	/** A leading glyph (out of the accessible name). */
	icon?: IconComponent
	/** StyleX overrides for the item, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `SegmentedControlItem` props verbatim (`value`, `disabled`,
 * `render`, and the `<button>`'s attributes and handlers, which land on the
 * item). Glaze adds `label` and `icon`. `children` is withheld: the item's
 * structure is Glaze's; free-form content uses
 * `@ui-sdk/solid/segmented-control` directly.
 */
export type SegmentedControlItemProps = Omit<
	ComponentProps<typeof Sdk.SegmentedControlItem>,
	keyof SegmentedControlItemOwn | 'children'
> &
	SegmentedControlItemOwn

/** One option: an optional glyph and a label that does not reflow when checked. */
export function SegmentedControlItem(props: SegmentedControlItemProps) {
	const rest = omit(props, 'styles', 'label', 'icon', 'class', 'style')
	const look = useContext(LookContext)
	const sc = () => segmentedControlStyle({ overflow: look.overflow() })
	const Icon = dynamic(() => props.icon)
	return (
		<Sdk.SegmentedControlItem
			{...rest}
			{...withStyleX(() => sc().item(props.styles), props)}
		>
			<Show when={props.icon}>
				<Icon aria-hidden="true" {...sc().glyph()} />
			</Show>
			<span {...sc().label()}>
				<span aria-hidden="true" {...sc().labelReserve()}>
					{props.label}
				</span>
				<span {...sc().labelText()}>{props.label}</span>
			</span>
		</Sdk.SegmentedControlItem>
	)
}

export { createSegmentedControlController } from '@ui-sdk/solid/segmented-control'
export type {
	SegmentedControlChangeOptions,
	SegmentedControlController,
	SegmentedControlItemState,
	SegmentedControlOrientation,
	SegmentedControlState,
	SegmentedControlValueChangeReason,
} from '@ui-sdk/solid/segmented-control'
