import type { JSX } from '@solidjs/web'

import * as Sdk from '@ui-sdk/solid/number-input'
import {
	createContext,
	omit,
	Show,
	useContext,
	type ComponentProps,
} from 'solid-js'

import type { StyleArg } from '../stylex/compose'
import type { ControlVariant } from '../stylex/control-frame'
import type { NumberInputStyleOptions } from '../stylex/number-input'

import { attachFluidHover } from '../motion/fluid/fluid-hover'
import {
	ControlFrame,
	FrameTick,
	useFieldFrame,
} from '../primitives/control-frame'
import { withStyleX } from '../stylex/compose'
import { numberInputStyle } from '../stylex/number-input'
import { IconChevronsUpDown, IconMinus, IconPlus } from './icons'
import { motion } from './motion'

// Number Input on UI SDK (docs/ui-sdk-migration/components/number-input.md):
// UI SDK's parts and model verbatim
// (`node_modules/@ui-sdk/solid/docs/components/number-input.md`). UI SDK owns
// the value, parsing and formatting in the locale, the step keys, the held
// step buttons, the scrub, the form input and the commit; Glaze draws the box
// (the control frame, so it is one look with every control in a Field), the
// step glyphs and the scrub cursor. Built from public layers only:
// `primitives/number-input`, `primitives/control-frame` and
// `stylex/number-input`.
//
// FF's NumberField design (registry/default/number-field.tsx at 80c6f1f): the
// − and + sit side by side at the box's trailing end (compose them after the
// control), and one hover fill glides between them, skipping a button at its
// bound.

// The steppers the group's hover fill lights.
const STEPPERS =
	'[data-slot="number-input-decrement"], [data-slot="number-input-increment"]'

const NumberInputContext = createContext<{
	variant: () => ControlVariant | undefined
}>()

type Styled = {
	/** StyleX overrides for the part, composed after Glaze's. */
	styles?: StyleArg
}

type NumberInputOwn = Styled & {
	/** Pins the input to one density step; omitted, it follows the size theme. */
	size?: NumberInputStyleOptions['size']
	/**
	 * How the box is drawn: `'bordered'` (default), `'borderless'`, or
	 * `'underline'` (editorial bottom rule only); omitted, inherits the
	 * enclosing `Field`'s `variant`.
	 */
	variant?: ControlVariant
}

/**
 * UI SDK's `NumberInput` props verbatim (docs: `@ui-sdk/solid`
 * `components/number-input.md`): `value`, `defaultValue`, `onValueChange(value,
 * details)`, `onValueCommit(value, details)`, `min`, `max`, `step`,
 * `largeStep`, `smallStep`, `format` (`Intl.NumberFormat` options), `locale`,
 * `wheel`, `disabled`, `readOnly`, `required`, `name`, `form`, `controller`,
 * `debug`, `render`, `children` and the `<div>`'s own attributes.
 */
export type NumberInputProps = Omit<
	ComponentProps<typeof Sdk.NumberInput>,
	keyof NumberInputOwn
> &
	NumberInputOwn

// The size the parts read: the root sets the size theme, so the parts take
// their look without options.
const look = numberInputStyle()

/**
 * A number field: a scrub handle (optional) above the box, which holds the
 * input and the step buttons. The value is a number (or `null` when empty),
 * shown formatted in the locale, committed on Enter, blur, a released button or
 * the end of a scrub.
 */
export function NumberInput(props: NumberInputProps) {
	const rest = omit(props, 'size', 'variant', 'styles', 'class', 'style')
	return (
		<NumberInputContext value={{ variant: () => props.variant }}>
			<Sdk.NumberInput
				{...rest}
				{...withStyleX(
					() => numberInputStyle({ size: props.size }).root(props.styles),
					props,
				)}
			/>
		</NumberInputContext>
	)
}

/**
 * UI SDK's `NumberInputGroup` props verbatim (`children` as a value or a
 * function of the state, the element's attributes), but `render`: Glaze renders
 * the group as the control frame's box (`primitives/control-frame`), so a press
 * on its padding focuses the input. A group of another element uses
 * `@ui-sdk/solid/number-input`.
 */
export type NumberInputGroupProps = Omit<
	ComponentProps<typeof Sdk.NumberInputGroup>,
	keyof Styled | 'render'
> &
	Styled

/**
 * The box: the control frame around the input and the step buttons, with a
 * hairline ring, a hover fill, the neutral focus ring, the danger ring while
 * invalid and the pressed fill while a scrub changes the value. One hover fill
 * glides between its − and + buttons.
 */
export function NumberInputGroup(props: NumberInputGroupProps) {
	const numberInput = useContext(NumberInputContext)
	const field = useFieldFrame()
	const rest = omit(props, 'styles', 'class', 'style')
	const variant = () => numberInput?.variant() ?? field?.variant?.()
	const hover = motion((element: HTMLElement) =>
		attachFluidHover(element, {
			rows: STEPPERS,
			axis: 'x',
			highlight: look.highlight(),
		}),
	)
	return (
		<Sdk.NumberInputGroup
			{...rest}
			render={(attrs: JSX.HTMLAttributes<HTMLSpanElement>) => (
				<ControlFrame {...attrs} ref={[attrs.ref, hover]} />
			)}
			{...withStyleX(
				() => numberInputStyle({ variant: variant() }).group(props.styles),
				props,
			)}
		/>
	)
}

type NumberInputControlOwn = Styled & {
	/**
	 * Muted text after the value inside the box (for example a non-Intl unit
	 * such as `"shares"` or `"px"`), outside the input's accessible name.
	 */
	suffix?: string
}

/**
 * UI SDK's `NumberInputControl` props verbatim: the `<input>`'s attributes and
 * handlers (`aria-label`, `placeholder`, `id`, …) and `render`. Name it with a
 * Field's label or `aria-label`. Glaze adds `suffix` inside the box.
 */
export type NumberInputControlProps = Omit<
	ComponentProps<typeof Sdk.NumberInputControl>,
	keyof NumberInputControlOwn
> &
	NumberInputControlOwn

/**
 * The input, bare text inside the box: figures keep one width while the value
 * steps. Optional muted `suffix` text sits after it inside the box; a Field's
 * success tick follows it.
 */
export function NumberInputControl(props: NumberInputControlProps) {
	const rest = omit(props, 'suffix', 'styles', 'class', 'style')
	return (
		<>
			<Sdk.NumberInputControl
				{...rest}
				data-frame-control=""
				{...withStyleX(() => look.control(props.styles), props)}
			/>
			<Show when={props.suffix}>
				<span {...look.suffix()}>{props.suffix}</span>
			</Show>
			<FrameTick {...look.tick()} path={look.tickPath()} />
		</>
	)
}

/**
 * UI SDK's `NumberInputDecrement` / `NumberInputIncrement` props verbatim
 * (`disabled`, `render`, the `<button>`'s attributes), but `children`: Glaze
 * draws the minus or plus. Named "Decrease" / "Increase" unless `aria-label`
 * says otherwise.
 */
export type NumberInputDecrementProps = Omit<
	ComponentProps<typeof Sdk.NumberInputDecrement>,
	keyof Styled | 'children'
> &
	Styled

/** UI SDK's `NumberInputIncrement` props, as `NumberInputDecrementProps`. */
export type NumberInputIncrementProps = Omit<
	ComponentProps<typeof Sdk.NumberInputIncrement>,
	keyof Styled | 'children'
> &
	Styled

/**
 * Steps down once, then repeats while held: a quiet glyph button at the box's
 * end, before the increment, out of the tab order (UI SDK), disabled at `min`.
 */
export function NumberInputDecrement(props: NumberInputDecrementProps) {
	const rest = omit(props, 'styles', 'class', 'style', 'aria-label')
	return (
		<Sdk.NumberInputDecrement
			{...rest}
			aria-label={props['aria-label'] ?? 'Decrease'}
			{...withStyleX(() => look.decrement(props.styles), props)}
		>
			<IconMinus aria-hidden="true" {...look.stepIcon()} />
		</Sdk.NumberInputDecrement>
	)
}

/**
 * Steps up once, then repeats while held: a quiet glyph button at the box's
 * end, out of the tab order (UI SDK), disabled at `max`.
 */
export function NumberInputIncrement(props: NumberInputIncrementProps) {
	const numberInput = useContext(NumberInputContext)
	const field = useFieldFrame()
	const rest = omit(props, 'styles', 'class', 'style', 'aria-label')
	const variant = () => numberInput?.variant() ?? field?.variant?.()
	return (
		<Sdk.NumberInputIncrement
			{...rest}
			aria-label={props['aria-label'] ?? 'Increase'}
			{...withStyleX(
				() => numberInputStyle({ variant: variant() }).increment(props.styles),
				props,
			)}
		>
			<IconPlus aria-hidden="true" {...look.stepIcon()} />
		</Sdk.NumberInputIncrement>
	)
}

/**
 * UI SDK's `NumberInputScrubArea` props verbatim: `orientation`,
 * `pixelsPerStep`, `controller` (a scrub area outside the number input),
 * `render`, `children` (the handle: a field label, a letter) and the `<span>`'s
 * attributes.
 */
export type NumberInputScrubAreaProps = Omit<
	ComponentProps<typeof Sdk.NumberInputScrubArea>,
	keyof Styled
> &
	Styled

/**
 * A handle to drag: right and up increase, Shift and Alt take the large and
 * small steps. It shows a resize cursor and, while UI SDK locks the pointer,
 * draws its own cursor in the body.
 */
export function NumberInputScrubArea(props: NumberInputScrubAreaProps) {
	const rest = omit(props, 'styles', 'class', 'style', 'children')
	return (
		<Sdk.NumberInputScrubArea
			{...rest}
			{...withStyleX(() => look.scrubArea(props.styles), props)}
		>
			{(state: Sdk.NumberInputState) => {
				// One read of `children`: each read builds its JSX again, and a copy
				// the server never rendered finds no nodes to hydrate.
				const handle = () => {
					const children = props.children
					return typeof children === 'function' ? children(state) : children
				}
				return (
					<>
						{handle()}
						<ScrubCursor vertical={props.orientation === 'vertical'} />
					</>
				)
			}}
		</Sdk.NumberInputScrubArea>
	)
}

function ScrubCursor(props: { vertical: boolean }) {
	return (
		<Sdk.NumberInputScrubAreaCursor {...look.scrubCursor()}>
			<IconChevronsUpDown
				aria-hidden="true"
				{...numberInputStyle({ vertical: props.vertical }).scrubCursorIcon()}
			/>
		</Sdk.NumberInputScrubAreaCursor>
	)
}

export {
	createNumberInputController,
	type NumberInputButtonState,
	type NumberInputChangeOptions,
	type NumberInputController,
	type NumberInputState,
	type NumberInputValueChangeReason,
} from '@ui-sdk/solid/number-input'
