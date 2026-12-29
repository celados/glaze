import * as Sdk from '@ui-sdk/solid/radio'
import {
	createContext,
	createEffect,
	createMemo,
	createSignal,
	createUniqueId,
	omit,
	Show,
	useContext,
	type ComponentProps,
} from 'solid-js'

import type { StyleArg } from '../stylex/compose'
import type { RadioStyleOptions, RadioVariant } from '../stylex/radio'

import { attachFluidGroup, type FluidGroup } from '../motion/fluid/group'
import { withStyleX } from '../stylex/compose'
import { radioStyle } from '../stylex/radio'
import { IconCheck } from './icons'
import { motion } from './motion'

export type { RadioVariant } from '../stylex/radio'

// RadioGroup on UI SDK (docs/ui-sdk-migration/components/radio.md). UI SDK
// owns the value, the `radiogroup` / `radio` roles, the roving tab stop, the
// arrow keys (which select as they move) and the hidden native radios that
// take part in forms; Glaze draws FF's rows: the circle and its dot, the label
// and the group's layers (hover highlight, a selected background that springs
// between rows, the keyboard ring). Built from public layers only:
// `primitives/radio`, `stylex/radio` and `motion/group`.

// Each row reports its index and checked state, so the group can place the
// selected background; the group tells the rows which one its pointer or
// keyboard lights.
type GroupState = {
	active: () => number | null
	variant: () => RadioVariant
	/** Registers a row; returns its release. */
	register: (index: () => number, checked: () => boolean) => () => void
}
const GroupContext = createContext<GroupState>(undefined, {
	name: 'RadioGroupContext',
})

type RadioGroupOwn = {
	/**
	 * `row` (default): FF's radio row with a leading circle and dot.
	 * `card`: bordered choice-card rows with title, optional description and
	 * inline badge on the start and a trailing radio circle or keycap/tick chip
	 * on the end.
	 */
	variant?: RadioVariant
	/** Pins the group to one density step; omitted, it follows the size theme. */
	size?: RadioStyleOptions['size']
	/**
	 * The accent of the dot: a status (`'danger'`, `'success'`, `'warning'`,
	 * `'info'`), `'gray'` (ink) or an imported brand bundle. Omitted, it follows
	 * the region's brand. See `Color`.
	 */
	color?: RadioStyleOptions['color']
	/** Radix's high contrast: step 12 for the dot. */
	highContrast?: boolean
	/** StyleX overrides for the group, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `RadioGroup` props verbatim (docs: `@ui-sdk/solid`
 * `components/radio.md`): `value`, `defaultValue`, `onValueChange(value,
 * details)`, `disabled`, `readOnly`, `required`, `name`, `form`, `loop`,
 * `controller`, `render`, `children` (the `Radio` rows) and the `<div>`'s own
 * attributes. Name it with `aria-label`, `aria-labelledby` or a `Field`. `T` is
 * inferred from `value`, `defaultValue` or `onValueChange`.
 */
export type RadioGroupProps<T extends string = string> = Omit<
	ComponentProps<typeof Sdk.RadioGroup<T>>,
	keyof RadioGroupOwn
> &
	RadioGroupOwn

const groupOwn = ['variant', 'size', 'color', 'highContrast', 'styles'] as const

/**
 * Fluid Functionalism radio group on UI SDK's RadioGroup: a column of rows
 * sharing one fluid hover scope, one selected background springing to the
 * checked row and one keyboard ring. Each row is a `Radio`.
 */
export function RadioGroup<T extends string = string>(
	props: RadioGroupProps<T>,
) {
	const rest = omit(props, ...groupOwn, 'class', 'style', 'ref')
	const [active, setActive] = createSignal<number | null>(null)
	const rows = new Map<() => number, () => boolean>()
	const [version, setVersion] = createSignal(0)
	let controller: FluidGroup | undefined
	const selected = createMemo(() => {
		version()
		for (const [index, checked] of rows) if (checked()) return index()
		return null
	})
	createEffect(selected, (index) => {
		controller?.setSelection({ mode: 'single', index })
	})
	const r = radioStyle()
	const attach = motion((element: HTMLElement) => {
		controller = attachFluidGroup(element, {
			selection: 'single',
			keyboard: false,
			highlight: r.groupHighlight(),
			selected: r.groupSelected(),
			ring: r.groupRing(),
			onActiveChange: setActive,
		})
		controller.setSelection({ mode: 'single', index: selected() })
		return () => {
			controller?.()
			controller = undefined
		}
	})
	const state: GroupState = {
		active,
		variant: () => props.variant ?? 'row',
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
			<Sdk.RadioGroup<T>
				{...rest}
				ref={[props.ref, attach]}
				{...withStyleX(
					() =>
						radioStyle({
							variant: props.variant,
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

type RadioOwn = {
	/** The row's title; it names the radio. */
	label: string
	/** The row's position in the group (hover and focus order). */
	index: number
	/** Optional one-line description shown under the title. */
	description?: string
	/** Optional inline badge shown after the title (e.g. `"Recommended"`). */
	badge?: string
	/**
	 * Display-only trailing keycap shown at rest (e.g. `"1"`), replaced by a
	 * check mark when the radio is checked. Does not bind a keyboard shortcut or
	 * set `aria-keyshortcuts`; wire key handling on the app side if desired.
	 */
	shortcut?: string
	/** StyleX overrides for the radio, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `Radio` props verbatim (`value`, `disabled`, `render`, and the
 * `<button>`'s own attributes and handlers, which land on the radio), plus the
 * row's `label`, `index`, and optional choice-card data props (`description`,
 * `badge`, `shortcut`). `children` is withheld: Glaze renders the row.
 */
export type RadioProps = Omit<
	ComponentProps<typeof Sdk.Radio>,
	keyof RadioOwn | 'children'
> &
	RadioOwn

/**
 * A row of a `RadioGroup`: a leading circle and label in `variant="row"`
 * (default), or a bordered choice card with title, optional badge and
 * description, and a trailing radio circle or keycap/tick chip in
 * `variant="card"`.
 */
export function Radio(props: RadioProps) {
	const rest = omit(
		props,
		'styles',
		'label',
		'index',
		'description',
		'badge',
		'shortcut',
		'aria-describedby',
		'class',
		'style',
	)
	const group = useContext(GroupContext)
	const id = createUniqueId()
	const isCard = () => group.variant() === 'card'
	const hasShortcut = () => props.shortcut !== undefined
	const hasMeta = () =>
		props.description !== undefined ||
		props.badge !== undefined ||
		hasShortcut()
	const r = () =>
		radioStyle({
			variant: group.variant(),
			active: group.active() === props.index,
			hasDescription: props.description !== undefined,
			shortcut: hasShortcut(),
		})
	const labelledBy = () =>
		props['aria-label'] !== undefined || props['aria-labelledby'] !== undefined
			? props['aria-labelledby']
			: hasMeta()
				? `${id}-label`
				: undefined
	const describedBy = () =>
		[
			typeof props['aria-describedby'] === 'string'
				? props['aria-describedby']
				: undefined,
			props.badge !== undefined ? `${id}-badge` : undefined,
			props.description !== undefined ? `${id}-desc` : undefined,
		]
			.filter(Boolean)
			.join(' ') || undefined

	const labelCell = () => (
		<span {...r().label()}>
			<span aria-hidden="true" {...r().labelReserve()}>
				{props.label}
			</span>
			<span id={hasMeta() ? `${id}-label` : undefined} {...r().labelText()}>
				{props.label}
			</span>
		</span>
	)

	const content = () => (
		<Show when={isCard() || hasMeta()} fallback={labelCell()}>
			<span {...r().body()}>
				<span {...r().header()}>
					{labelCell()}
					<Show when={props.badge !== undefined}>
						<span id={`${id}-badge`} {...r().badge()}>
							<span {...r().badgeLabel()}>{props.badge}</span>
						</span>
					</Show>
				</span>
				<Show when={props.description !== undefined}>
					<span id={`${id}-desc`} {...r().description()}>
						{props.description}
					</span>
				</Show>
			</span>
		</Show>
	)

	return (
		<label data-fluid-hover-index={props.index} {...r().row()}>
			<Sdk.Radio
				{...rest}
				aria-labelledby={labelledBy()}
				aria-describedby={describedBy()}
				{...withStyleX(() => r().radio(props.styles), props)}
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
					return (
						<Show
							when={isCard() && hasShortcut()}
							fallback={<Sdk.RadioIndicator {...r().indicator()} />}
						>
							<span aria-hidden="true" {...r().keycap()}>
								{props.shortcut}
							</span>
							<Sdk.RadioIndicator {...r().indicator()}>
								<IconCheck aria-hidden="true" {...r().tick()} />
							</Sdk.RadioIndicator>
						</Show>
					)
				}}
			</Sdk.Radio>
			{content()}
			<Show when={!isCard() && hasShortcut()}>
				<span aria-hidden="true" {...r().trailingChip()}>
					<span {...r().trailingKeycap()}>{props.shortcut}</span>
					<IconCheck {...r().trailingTick()} />
				</span>
			</Show>
		</label>
	)
}

export { createRadioGroupController } from '@ui-sdk/solid/radio'
export type {
	RadioGroupChangeOptions,
	RadioGroupController,
	RadioGroupState,
	RadioGroupValueChangeReason,
	RadioState,
} from '@ui-sdk/solid/radio'
