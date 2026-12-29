import { dynamic } from '@solidjs/web'
import * as Sdk from '@ui-sdk/solid/toggle'
import {
	createContext,
	omit,
	Show,
	useContext,
	type ComponentProps,
} from 'solid-js'

import type { IconComponent } from '../primitives/icon'
import type { StyleArg } from '../stylex/compose'
import type { ToggleStyleOptions, ToggleVariant } from '../stylex/toggle'

import { withStyleX } from '../stylex/compose'
import { toggleStyle } from '../stylex/toggle'

export type { ToggleVariant } from '../stylex/toggle'

type ToggleLook = {
	variant: () => ToggleVariant | undefined
}
const ToggleLookContext = createContext<ToggleLook>({
	variant: () => undefined,
})

// Toggle and ToggleGroup on UI SDK (docs/ui-sdk-migration/components/toggle.md).
// UI SDK owns the pressed state, `aria-pressed`, the keyboard, a group's value
// and its roving tab stop; Glaze draws FF's ghost button with a pressed tint.
// Built from public layers only: `primitives/toggle` and `stylex/toggle`.

type Look = {
	/**
	 * `ghost` (default): transparent at rest, tinted while pressed.
	 * `secondary`: a secondary tile at rest whose pressed state keeps the brand
	 * tint, accent text and a 1px ring. Set on a `ToggleGroup` to apply to every
	 * toggle inside.
	 */
	variant?: ToggleVariant
	/** Pins one density step; omitted, it follows the size theme. */
	size?: ToggleStyleOptions['size']
	/**
	 * The accent of the pressed tint and text: a status (`'danger'`, `'success'`,
	 * `'warning'`, `'info'`), `'gray'` (ink) or an imported brand bundle.
	 * Omitted, it follows the region's brand. See `Color`.
	 */
	color?: ToggleStyleOptions['color']
	/** Radix's high contrast: step 12 for the pressed text. */
	highContrast?: boolean
}

type ToggleOwn = Look & {
	/**
	 * The visible label; it names the toggle and stays the same pressed or not
	 * (screen readers announce the state). Omit it for a glyph-only toggle and
	 * name it with `aria-label`.
	 */
	label?: string
	/** A leading glyph, in UI SDK's `ToggleIcon` (out of the accessible name). */
	icon?: IconComponent
	/**
	 * Flips the glyph right to left, for one that points a way (UI SDK's
	 * `mirror`).
	 */
	mirror?: boolean
	/**
	 * StyleX overrides for the toggle, composed after Glaze's. A dynamic style's
	 * inline values land beside the app's `style`.
	 */
	styles?: StyleArg
}

/**
 * UI SDK's `Toggle` props verbatim (docs: `@ui-sdk/solid`
 * `components/toggle.md`): `pressed`, `defaultPressed`,
 * `onPressedChange(pressed, details)`, `value` (in a group), `disabled`,
 * `focusableWhenDisabled`, `controller`, `render`, and the `<button>`'s own
 * attributes and handlers, which land on the toggle. Glaze adds the label, the
 * glyph and its styling props. `children` is withheld: the toggle's structure
 * is Glaze's (docs/ui-sdk-migration/map/toggle.json).
 */
export type ToggleProps = Omit<
	ComponentProps<typeof Sdk.Toggle>,
	keyof ToggleOwn | 'children'
> &
	ToggleOwn

const own = [
	'variant',
	'label',
	'icon',
	'mirror',
	'size',
	'color',
	'highContrast',
	'styles',
] as const

/**
 * A button that stays pressed, in FF's ghost look by default or as a secondary
 * tile (`variant="secondary"`): muted at rest (`ghost`) or a secondary surface
 * (`secondary`), holding a pressed tint under accent text while pressed. With
 * an icon and no label it is a square glyph button (name it with `aria-label`).
 * Inside a `ToggleGroup`, the group decides whether it is pressed and passes
 * its `variant` down.
 */
export function Toggle(props: ToggleProps) {
	const rest = omit(props, ...own, 'class', 'style')
	const groupLook = useContext(ToggleLookContext)
	const t = () =>
		toggleStyle({
			variant: props.variant ?? groupLook.variant(),
			size: props.size,
			color: props.color,
			highContrast: props.highContrast,
			iconOnly: props.label === undefined,
			leadingIcon: props.icon !== undefined && props.label !== undefined,
		})
	const Icon = dynamic(() => props.icon)
	return (
		<Sdk.Toggle
			{...rest}
			{...withStyleX(() => t().toggle(props.styles), props)}
		>
			<Show when={props.icon}>
				<Sdk.ToggleIcon mirror={props.mirror} {...t().icon()}>
					<Icon {...t().glyph()} />
				</Sdk.ToggleIcon>
			</Show>
			<Show when={props.label !== undefined}>
				<span {...t().label()}>{props.label}</span>
			</Show>
		</Sdk.Toggle>
	)
}

type ToggleGroupOwn = Look & {
	/** StyleX overrides for the group, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `ToggleGroup` props verbatim: `value`, `defaultValue`,
 * `onValueChange(value, details)` (always an array), `multiple`,
 * `deselectable`, `disabled`, `orientation`, `loop`, `controller`, `render`,
 * `children` (the `Toggle`s, each with a `value`) and the `<div>`'s own
 * attributes. Name it with `aria-label`. `size` and `color` theme every toggle
 * inside. `T` is inferred from `value`, `defaultValue` or `onValueChange`.
 */
export type ToggleGroupProps<T extends string = string> = Omit<
	ComponentProps<typeof Sdk.ToggleGroup<T>>,
	keyof ToggleGroupOwn
> &
	ToggleGroupOwn

const groupOwn = ['variant', 'size', 'color', 'highContrast', 'styles'] as const

/**
 * Toggles that share one value (`role="group"`), one tab stop with arrow keys
 * between them: a row, or a column with `orientation="vertical"`.
 */
export function ToggleGroup<T extends string = string>(
	props: ToggleGroupProps<T>,
) {
	const look: ToggleLook = { variant: () => props.variant }
	return (
		<ToggleLookContext value={look}>
			<Sdk.ToggleGroup<T>
				{...omit(props, ...groupOwn, 'class', 'style')}
				{...withStyleX(
					() =>
						toggleStyle({
							variant: props.variant,
							size: props.size,
							color: props.color,
							highContrast: props.highContrast,
						}).group(props.styles),
					props,
				)}
			/>
		</ToggleLookContext>
	)
}

export {
	createToggleController,
	createToggleGroupController,
} from '@ui-sdk/solid/toggle'
export type {
	ToggleChangeOptions,
	ToggleController,
	ToggleGroupChangeOptions,
	ToggleGroupController,
	ToggleGroupOrientation,
	ToggleGroupState,
	ToggleGroupValueChangeReason,
	TogglePressedChangeReason,
	ToggleState,
} from '@ui-sdk/solid/toggle'
