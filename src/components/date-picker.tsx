import * as Sdk from '@ui-sdk/solid/date-picker'
import {
	createMemo,
	createSignal,
	For,
	omit,
	Show,
	type ComponentProps,
} from 'solid-js'

import type { StyleArg } from '../stylex/compose'
import type { ControlVariant } from '../stylex/control-frame'
import type { DatePickerStyleOptions } from '../stylex/date-picker'

import {
	ControlFrame,
	FrameTick,
	useFieldFrame,
} from '../primitives/control-frame'
import { withStyleX } from '../stylex/compose'
import { datePickerStyle, datePickerStyleList } from '../stylex/date-picker'
import { IconCalendar, IconChevronLeft, IconChevronRight, IconX } from './icons'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from './scroll-area'

// Date Picker on UI SDK (docs/ui-sdk-migration/components/date-picker.md): UI
// SDK's root and model verbatim (`node_modules/@ui-sdk/solid/docs/components/
// date-picker.md`). UI SDK owns the typed text (parsed in the locale's order,
// formatted on commit, invalid while it is not a date), the value (an ISO date,
// or a range with an input per end), the calendar's dates and keys, the popup
// (placement, dismissal, focus, presence, a sheet on small touch screens),
// presets, Clear and the form; Glaze renders the structure (the box, the
// calendar's header and grids, the presets) and draws it. Built from public
// layers only: `primitives/date-picker`, `primitives/control-frame` and
// `stylex/date-picker`.

/** A preset: a named value (a date, or a range's two ends). */
export type DatePickerPresetItem = {
	label: string
	value: Sdk.DatePickerValue
}

type DatePickerOwn = {
	/** Pins the box and the panel to one density step; omitted, the size theme. */
	size?: DatePickerStyleOptions['size']
	/**
	 * How the box is drawn: `'bordered'` (default), `'borderless'`, or
	 * `'underline'` (editorial bottom rule only); omitted, inherits the
	 * enclosing `Field`'s `variant`.
	 */
	variant?: ControlVariant
	/**
	 * The input's name where no `Field` labels it; in range mode, the start's.
	 * Inside a `Field`, its label names the (start) input.
	 */
	label?: string
	/** The end input's name in range mode. Default "End date". */
	endLabel?: string
	/** The input's placeholder; in range mode, the start's. */
	placeholder?: string
	/** The end input's placeholder in range mode. */
	endPlaceholder?: string
	/**
	 * A clear button in the box while there is a date (UI SDK's
	 * `DatePickerClear`).
	 */
	clearable?: boolean
	/** The clear button's name. Default "Clear date". */
	clearLabel?: string
	/** The calendar button's name; omitted, UI SDK's (it names the chosen date). */
	triggerLabel?: string
	/**
	 * The Previous and Next buttons' names; omitted, UI SDK's ("Previous month",
	 * "Next month", in the locale where UI SDK has one).
	 */
	previousLabel?: string
	nextLabel?: string
	/**
	 * Named values under the calendar (UI SDK's `DatePickerPreset`): one picks
	 * its value and closes; the one matching the selection shows pressed.
	 */
	presets?: readonly DatePickerPresetItem[]
	/** StyleX overrides for the root, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `DatePicker` props verbatim (docs: `@ui-sdk/solid`
 * `components/date-picker.md`): `mode` (`"single"`, `"range"`), `value`,
 * `defaultValue`, `onValueChange(value, details)`, `month`, `defaultMonth`,
 * `onMonthChange`, `open`, `defaultOpen`, `onOpenChange`,
 * `onOpenChangeComplete`, `closeOnSelect`, `dismissible`, `onDismissAttempt`,
 * `presentation`, `container`, `min`, `max`, `unavailable`, `minDays`,
 * `maxDays`, `allowUnavailable`, `months`, `pageBy`, `locale`, `weekStartsOn`,
 * `weekdayFormat`, `monthFormat`, `fixedWeeks`, `showOutsideDays`, `today`,
 * `timeZone`, `name`, `startName`, `endName`, `form`, `required`, `disabled`,
 * `readOnly`, `controller`, `debug`, `render` and the `<div>`'s attributes.
 * `children` is withheld: Glaze renders the box and the panel (anchored to the
 * box, 6px below it); another structure uses
 * `@ui-sdk/solid/date-picker`.
 */
export type DatePickerProps = Omit<
	ComponentProps<typeof Sdk.DatePicker>,
	keyof DatePickerOwn | 'children'
> &
	DatePickerOwn

const own = [
	'size',
	'variant',
	'label',
	'endLabel',
	'placeholder',
	'endPlaceholder',
	'clearable',
	'clearLabel',
	'triggerLabel',
	'previousLabel',
	'nextLabel',
	'presets',
	'styles',
] as const

/**
 * A date field with a calendar: type a date in the locale's order, or open the
 * calendar from the button and pick a day (a range's two ends in range mode).
 */
export function DatePicker(props: DatePickerProps) {
	const field = useFieldFrame()
	const rest = omit(props, ...own, 'class', 'style')
	// The look is derived once, in a memo: the calendar's parts read it per
	// day cell, and a prop an app writes as a conditional expression with a
	// call (`size={auto ? undefined : size()}`) compiles to a memo created at
	// each read, which shifts the server's and the client's hydration ids.
	const look = createMemo(() =>
		datePickerStyle({
			size: props.size,
			variant: props.variant ?? field?.variant?.(),
		}),
	)
	// The panel's body parts are Glaze ScrollArea parts, as Popover's.
	const list = createMemo(() => datePickerStyleList({ size: props.size }))
	const [anchor, setAnchor] = createSignal<HTMLElement>()
	const range = () => props.mode === 'range'
	const months = createMemo(() => Math.max(1, props.months ?? 1))
	const offsets = () => Array.from({ length: months() }, (_, i) => i)
	return (
		<Sdk.DatePicker
			{...rest}
			{...withStyleX(() => look().root(props.styles), props)}
		>
			<ControlFrame ref={setAnchor} {...look().frame()}>
				<Sdk.DatePickerInput
					aria-label={props.label}
					placeholder={props.placeholder}
					data-frame-control=""
					{...look().input()}
				/>
				<Show when={range()}>
					<span aria-hidden="true" {...look().dash()}>
						–
					</span>
					<Sdk.DatePickerInput
						end
						aria-label={props.endLabel ?? 'End date'}
						placeholder={props.endPlaceholder}
						data-frame-control=""
						{...look().input()}
					/>
				</Show>
				<Show when={props.clearable}>
					<Sdk.DatePickerClear
						aria-label={props.clearLabel ?? 'Clear date'}
						{...look().clear()}
					>
						<IconX aria-hidden="true" {...look().actionIcon()} />
					</Sdk.DatePickerClear>
				</Show>
				<FrameTick {...look().tick()} path={look().tickPath()} />
				<Sdk.DatePickerTrigger
					aria-label={props.triggerLabel}
					{...look().trigger()}
				>
					<IconCalendar aria-hidden="true" {...look().actionIcon()} />
				</Sdk.DatePickerTrigger>
			</ControlFrame>
			<Sdk.DatePickerContent
				anchor={anchor()}
				align="start"
				sideOffset={6}
				{...look().content()}
			>
				<ScrollArea styles={list().scroll}>
					<ScrollAreaViewport styles={list().viewport}>
						<ScrollAreaContent styles={list().body}>
							<div {...look().header()}>
								<Sdk.CalendarPrevious
									aria-label={props.previousLabel}
									{...look().nav()}
								>
									<IconChevronLeft aria-hidden="true" {...look().navIcon()} />
								</Sdk.CalendarPrevious>
								<Sdk.CalendarHeading {...look().heading()} />
								<Sdk.CalendarNext
									aria-label={props.nextLabel}
									{...look().nav()}
								>
									<IconChevronRight aria-hidden="true" {...look().navIcon()} />
								</Sdk.CalendarNext>
							</div>
							<div {...look().months()}>
								<For each={offsets()}>
									{(offset) => (
										<Sdk.CalendarGrid offset={offset} {...look().grid()}>
											<Sdk.CalendarWeekdays>
												{(index) => (
													<Sdk.CalendarWeekday
														index={index}
														{...look().weekday()}
													/>
												)}
											</Sdk.CalendarWeekdays>
											<Sdk.CalendarWeeks>
												{(cell) => (
													<Sdk.CalendarDay value={cell.date} {...look().day()}>
														{(state: Sdk.CalendarDayState) => (
															<>
																<span {...look().band()} />
																<span {...look().mark()}>{state.label}</span>
															</>
														)}
													</Sdk.CalendarDay>
												)}
											</Sdk.CalendarWeeks>
										</Sdk.CalendarGrid>
									)}
								</For>
							</div>
							<Show when={props.presets?.length}>
								<div {...look().presets()}>
									<For each={props.presets}>
										{(preset) => (
											<Sdk.DatePickerPreset
												value={preset.value}
												{...look().preset()}
											>
												{preset.label}
											</Sdk.DatePickerPreset>
										)}
									</For>
								</div>
							</Show>
						</ScrollAreaContent>
					</ScrollAreaViewport>
					<ScrollAreaScrollbar />
				</ScrollArea>
			</Sdk.DatePickerContent>
		</Sdk.DatePicker>
	)
}

export {
	createDatePickerController,
	type DatePickerController,
	type DatePickerDismissReason,
	type DatePickerMode,
	type DatePickerMonthChangeReason,
	type DatePickerOpenChangeReason,
	type DatePickerState,
	type DatePickerValue,
	type DatePickerValueChangeReason,
	type DateMatchers,
} from '@ui-sdk/solid/date-picker'
