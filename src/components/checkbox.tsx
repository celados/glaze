import * as Sdk from '@ui-sdk/solid/checkbox'
import {
	createContext,
	createEffect,
	createMemo,
	createSignal,
	omit,
	Show,
	useContext,
	type ComponentProps,
} from 'solid-js'

import type { CheckboxStyleOptions } from '../stylex/checkbox'
import type { StyleArg } from '../stylex/compose'

import { attachFluidGroup, type FluidGroup } from '../motion/fluid/group'
import { checkboxStyle } from '../stylex/checkbox'
import { chain, withStyleX } from '../stylex/compose'
import { motion } from './motion'

// Checkbox on UI SDK (docs/ui-sdk-migration/components/checkbox.md). UI SDK
// owns the checked state (true, false or "indeterminate"), the `checkbox`
// role, the keyboard, the form input and the group's value; Glaze draws the
// Fluid Functionalism square, the self-drawing tick and the rows. Built from
// public layers only: `primitives/checkbox`, `stylex/checkbox` and
// `motion/group`.

type Theme = {
	/** Pins this checkbox to one density step; omitted, it follows the size theme. */
	size?: CheckboxStyleOptions['size']
	/**
	 * The accent: a status (`'danger'`, `'success'`, `'warning'`, `'info'`),
	 * `'gray'` (ink) or an imported brand bundle. Omitted, it follows the
	 * region's brand. See `Color`.
	 */
	color?: CheckboxStyleOptions['color']
	/** Radix's high contrast: step 12 for the solid fill and text. */
	highContrast?: boolean
}

/** The square's marks: UI SDK's indicator, holding the tick and the dash. */
function Marks() {
	const c = checkboxStyle()
	return (
		<Sdk.CheckboxIndicator {...c.indicator()}>
			<svg
				data-mark="check"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="2"
				stroke-linecap="round"
				stroke-linejoin="round"
				aria-hidden="true"
				{...c.mark()}
			>
				<path d="M6 12L10 16L18 8" pathLength="1" {...c.checkPath()} />
			</svg>
			<svg
				data-mark="indeterminate"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="2"
				stroke-linecap="round"
				stroke-linejoin="round"
				aria-hidden="true"
				{...c.mark()}
			>
				<path d="M7 12H17" pathLength="1" {...c.dashPath()} />
			</svg>
		</Sdk.CheckboxIndicator>
	)
}

/** The row's text: a bold ghost holds the width, so turning bold moves nothing. */
function LabelText(props: {
	label: string
	active?: boolean
	group?: boolean
	parent?: boolean
}) {
	const c = () => checkboxStyle({ active: props.active, parent: props.parent })
	return (
		<span {...(props.group ? c().groupLabel() : c().label())}>
			<span aria-hidden="true" {...c().labelReserve()}>
				{props.label}
			</span>
			<span {...c().labelText()}>{props.label}</span>
		</span>
	)
}

/**
 * In a choice card (a `FieldLabel` around a whole `Field`) the square reads as
 * an option to pick, so Enter toggles it like Space. A plain checkbox, even
 * inside a label, leaves Enter to submit its form.
 */
function toggleOnEnterInCard(event: KeyboardEvent) {
	const target = event.currentTarget
	if (
		event.defaultPrevented ||
		event.key !== 'Enter' ||
		event.repeat ||
		!(target instanceof HTMLElement) ||
		!target.closest('[data-slot="field-label"] > [data-slot="field"]')
	)
		return
	event.preventDefault()
	target.click()
}

type SdkCheckboxProps = ComponentProps<typeof Sdk.Checkbox>

type CheckboxOwn = Theme & {
	/**
	 * Visible label. The square and the label sit in one `<label>` row that
	 * lights on hover, and the whole row toggles; checked, the label turns
	 * semibold (the row takes no fill: checked is not selected). Omit
	 * it for the square alone (in a `Field`, beside its `FieldLabel`), and name
	 * it with `aria-label`, an outside label or the field.
	 */
	label?: string
	/**
	 * StyleX overrides for the checkbox (the square), composed after Glaze's. A
	 * dynamic style's inline values land beside the app's `style`.
	 */
	styles?: StyleArg
}

/**
 * UI SDK's `Checkbox` props verbatim (docs: `@ui-sdk/solid`
 * `components/checkbox.md`): `checked` and `defaultChecked` (`true`, `false` or
 * `'indeterminate'`), `onCheckedChange(checked, details)`, `disabled`,
 * `readOnly`, `required`, `name`, `value`, `form`, `controller`, `parent` (in a
 * group), `render`, and the `<button>`'s own attributes and handlers, which
 * land on the checkbox. Glaze adds the label and its styling props. `children`
 * is withheld: Glaze renders the marks
 * (docs/ui-sdk-migration/map/checkbox.json).
 */
export type CheckboxProps = Omit<
	SdkCheckboxProps,
	keyof CheckboxOwn | 'children'
> &
	CheckboxOwn

const own = ['label', 'size', 'color', 'highContrast', 'styles'] as const

/**
 * One Fluid Functionalism checkbox on UI SDK's Checkbox: the group's square and
 * self-drawing tick (a dash while mixed). With a label it is a single row that
 * lights on hover (checked, its label turns semibold; the row takes no fill); without one, the square alone
 * (FF's standalone Checkbox, for a `Field`): it darkens its border on hover,
 * checked too, and when the field or the choice card around it is hovered,
 * except a disabled box; an invalid unchecked box keeps its red border. In a
 * choice card (a `FieldLabel` around a whole `Field`) Enter toggles it like
 * Space.
 */
export function Checkbox(props: CheckboxProps) {
	const rest = omit(props, ...own, 'class', 'style')
	const labeled = () => props.label !== undefined
	// The frame (the row, or the bare square) takes the theme and touch area.
	const c = () =>
		checkboxStyle({
			size: props.size,
			color: props.color,
			highContrast: props.highContrast,
			bare: !labeled(),
		})
	const control = () => (
		<Sdk.Checkbox
			{...rest}
			onKeyDown={chain(props.onKeyDown, toggleOnEnterInCard)}
			{...withStyleX(() => c().square(props.styles), props)}
		>
			<Marks />
		</Sdk.Checkbox>
	)
	return (
		<Show when={props.label} fallback={control()}>
			{(label) => (
				<label {...c().row()}>
					{control()}
					<LabelText label={label()} />
				</label>
			)}
		</Show>
	)
}

// The group's rows report their index and checked state, so the group can
// paint merged backgrounds across contiguous checked rows; the group tells
// them which row its pointer or keyboard lights.
type GroupState = {
	active: () => number | null
	/** Registers a row; returns its release. */
	register: (index: () => number, checked: () => boolean) => () => void
}
const GroupContext = createContext<GroupState>(undefined, {
	name: 'CheckboxGroupContext',
})

type CheckboxGroupOwn = Theme & {
	/** StyleX overrides for the group, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `CheckboxGroup` props verbatim: `value`, `defaultValue`,
 * `onValueChange(value, details)`, `allValues` (for a `parent` row),
 * `disabled`, `readOnly`, `required`, `name`, `form`, `controller`, `render`,
 * `children` (the `CheckboxItem` rows) and the `<div>`'s own attributes. Name
 * it with `aria-label`, `aria-labelledby` or a `Field`. `T` is inferred from
 * `value`, `defaultValue` or `onValueChange`.
 */
export type CheckboxGroupProps<T extends string = string> = Omit<
	ComponentProps<typeof Sdk.CheckboxGroup<T>>,
	keyof CheckboxGroupOwn
> &
	CheckboxGroupOwn

const groupOwn = ['size', 'color', 'highContrast', 'styles'] as const

/**
 * Fluid Functionalism checkbox group on UI SDK's CheckboxGroup: a vertical list
 * of rows sharing one fluid hover scope. The group paints what spans rows
 * (merged checked backgrounds, the hover highlight, one focus ring that springs
 * between rows; arrow keys move focus between rows); each row is a
 * `CheckboxItem`.
 */
export function CheckboxGroup<T extends string = string>(
	props: CheckboxGroupProps<T>,
) {
	const rest = omit(props, ...groupOwn, 'class', 'style', 'ref')
	const [active, setActive] = createSignal<number | null>(null)
	const rows = new Map<() => number, () => boolean>()
	const [version, setVersion] = createSignal(0)
	let controller: FluidGroup | undefined
	const indices = createMemo(() => {
		version()
		return [...rows]
			.filter(([, checked]) => checked())
			.map(([index]) => index())
			.sort((a, b) => a - b)
	})
	createEffect(indices, (next) => {
		controller?.setSelection({ mode: 'multiple', indices: next })
	})
	const c = checkboxStyle()
	const attach = motion((element: HTMLElement) => {
		controller = attachFluidGroup(element, {
			selection: 'multiple',
			keyboard: 'focus',
			highlight: c.groupHighlight(),
			selected: c.groupSelected(),
			ring: c.groupRing(),
			onActiveChange: setActive,
		})
		controller.setSelection({ mode: 'multiple', indices: indices() })
		return () => {
			controller?.()
			controller = undefined
		}
	})
	const state: GroupState = {
		active,
		register(index, checked) {
			rows.set(index, checked)
			setVersion((v) => v + 1)
			return () => {
				rows.delete(index)
				// Disposal is an owned scope: signals are written on the next turn.
				queueMicrotask(() => setVersion((v) => v + 1))
			}
		},
	}
	return (
		<GroupContext value={state}>
			<Sdk.CheckboxGroup<T>
				{...rest}
				ref={[props.ref, attach]}
				{...withStyleX(
					() =>
						checkboxStyle({
							size: props.size,
							color: props.color,
							highContrast: props.highContrast,
						}).group(props.styles),
					props,
				)}
			/>
		</GroupContext>
	)
}

type CheckboxItemOwn = {
	/** The row's text; it names the checkbox. */
	label: string
	/** The row's position in the group (hover and focus order). */
	index: number
	/** StyleX overrides for the checkbox, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `Checkbox` props verbatim (`value` joins the group's value; or
 * `checked` / `defaultChecked` on its own; `parent` checks the group), plus the
 * row's `label` and `index`. Native attributes and handlers land on the
 * checkbox. `children` is withheld: Glaze renders the row.
 */
export type CheckboxItemProps = Omit<
	SdkCheckboxProps,
	keyof CheckboxItemOwn | 'children'
> &
	CheckboxItemOwn

/**
 * A row of a `CheckboxGroup`: the square and its label. A `parent` row's label
 * heads the group, semibold in every state.
 */
export function CheckboxItem(props: CheckboxItemProps) {
	const rest = omit(props, 'styles', 'label', 'index', 'class', 'style')
	const group = useContext(GroupContext)
	const active = () => group.active() === props.index
	const c = () => checkboxStyle({ active: active() })
	return (
		<label data-fluid-hover-index={props.index} {...c().groupRow()}>
			<Sdk.Checkbox
				{...rest}
				{...withStyleX(() => c().groupSquare(props.styles), props)}
			>
				{(state) => {
					// Registered after mount: the group's version signal is written then.
					createEffect(
						() => 0,
						() => {
							return group.register(
								() => props.index,
								() => state.checked,
							)
						},
					)
					return <Marks />
				}}
			</Sdk.Checkbox>
			<LabelText
				label={props.label}
				active={active()}
				parent={props.parent}
				group
			/>
		</label>
	)
}

export {
	createCheckboxController,
	createCheckboxGroupController,
} from '@ui-sdk/solid/checkbox'
export type {
	CheckboxCheckedChangeReason,
	CheckboxController,
	CheckboxGroupController,
	CheckboxGroupState,
	CheckboxGroupValueChangeReason,
	CheckboxState,
	CheckedState,
} from '@ui-sdk/solid/checkbox'
