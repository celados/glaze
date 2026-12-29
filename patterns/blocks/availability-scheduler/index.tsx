import type { JSX } from '@solidjs/web'

import { CheckboxGroup, CheckboxItem } from '@celados/glaze/checkbox'
import { IconCheck, IconCopy, IconPlus, IconX } from '@celados/glaze/icons'
import { motion } from '@celados/glaze/motion'
import { Popover, PopoverContent, PopoverTrigger } from '@celados/glaze/popover'
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
} from '@celados/glaze/select'
import { Switch } from '@celados/glaze/switch'
import { Tooltip, TooltipContent, TooltipTrigger } from '@celados/glaze/tooltip'
import * as stylex from '@stylexjs/stylex'
import {
	createMemo,
	createSignal,
	For,
	onCleanup,
	Show,
	untrack,
} from 'solid-js'

import { compactPress } from '../../shared/compact-motion'
import { attachSchedulerCopy, attachSchedulerList } from './motion'
import { schedulerStyles as s } from './styles'
import {
	buildOptions,
	clampRange,
	defaultWeek,
	endOptions,
	startOptions,
	toMinutes,
	toValue,
	WEEKDAYS,
	type DayAvailability,
	type DayKey,
	type TimeOption,
	type TimeRange,
	type WeekAvailability,
} from './utils'
export type { DayAvailability, DayKey, TimeRange, WeekAvailability }
export { defaultWeek }
export type AvailabilitySchedulerProps = {
	value?: WeekAvailability
	defaultValue?: WeekAvailability
	onChange?: (value: WeekAvailability) => void
	step?: number
	class?: string
}
function TimeSelect(props: {
	value: string
	onChange: (value: string) => void
	options: TimeOption[]
	label: string
}) {
	return (
		<Select
			items={props.options}
			value={props.value || null}
			onValueChange={(value) => props.onChange(value ?? '')}
		>
			<SelectTrigger styles={s.timeTrigger} aria-label={props.label} />
			<SelectContent>
				<For each={props.options}>
					{(option) => (
						<SelectItem
							value={option.value}
							label={option.label}
							styles={s.tabular}
						/>
					)}
				</For>
			</SelectContent>
		</Select>
	)
}
/** A quiet glyph button with a tooltip; `label` names it, `tip` is shown. */
function IconButton(props: {
	label: string
	tip: string
	onClick: () => void
	children: JSX.Element
}) {
	const press = compactPress(0.86)
	return (
		<Tooltip>
			<TooltipTrigger
				render={(trigger) => (
					<button
						{...trigger}
						ref={[trigger.ref, press]}
						type="button"
						aria-label={props.label}
						onClick={() => props.onClick()}
						{...stylex.props(s.iconButton)}
					>
						{props.children}
					</button>
				)}
			/>
			<TooltipContent>{props.tip}</TooltipContent>
		</Tooltip>
	)
}
function CopyMenu(props: {
	fromLabel: string
	onApply: (targets: DayKey[]) => void
}) {
	const [open, setOpen] = createSignal(false),
		[copied, setCopied] = createSignal(false),
		[picked, setPicked] = createSignal(new Set<DayKey>()),
		others = () => WEEKDAYS.filter((day) => day.label !== props.fromLabel),
		press = compactPress(0.86),
		icon = motion(attachSchedulerCopy)
	let timer: ReturnType<typeof setTimeout> | undefined
	onCleanup(() => clearTimeout(timer))
	const apply = (targets: DayKey[]) => {
		if (!targets.length) return
		props.onApply(targets)
		setOpen(false)
		setPicked(new Set<DayKey>())
		setCopied(true)
		clearTimeout(timer)
		timer = setTimeout(() => setCopied(false), 1200)
	}
	return (
		<Popover open={open()} onOpenChange={(next) => setOpen(next)}>
			<Tooltip>
				<TooltipTrigger
					render={(tip) => (
						<PopoverTrigger
							{...tip}
							render={(trigger) => (
								<button
									{...trigger}
									ref={[trigger.ref, press]}
									type="button"
									aria-label={`Copy ${props.fromLabel} hours to other days`}
									{...stylex.props(s.iconButton)}
								>
									<span
										ref={icon}
										data-copied={String(copied())}
										{...stylex.props(s.iconSlot)}
									>
										<span
											data-copy-state="false"
											{...stylex.props(s.iconLayer)}
										>
											<IconCopy {...stylex.props(s.glyph)} />
										</span>
										<span
											data-copy-state="true"
											{...stylex.props(s.iconLayer, s.done)}
										>
											<IconCheck {...stylex.props(s.glyph)} />
										</span>
									</span>
								</button>
							)}
						/>
					)}
				/>
				<TooltipContent>Copy times</TooltipContent>
			</Tooltip>
			<PopoverContent
				aria-label="Copy times"
				side="bottom"
				align="end"
				sideOffset={8}
				styles={s.copyPanel}
				contentStyles={s.copyBody}
			>
				<p {...stylex.props(s.copyTitle)}>Copy times to</p>
				<CheckboxGroup<DayKey>
					value={[...picked()]}
					onValueChange={(next) => setPicked(new Set(next))}
					aria-label="Days to copy to"
					styles={s.copyDays}
				>
					<For each={others()}>
						{(day, index) => (
							<CheckboxItem index={index()} value={day.key} label={day.label} />
						)}
					</For>
				</CheckboxGroup>
				<div {...stylex.props(s.copyFooter)}>
					<button
						type="button"
						onClick={() => apply(others().map((day) => day.key))}
						{...stylex.props(s.every)}
					>
						Every day
					</button>
					<button
						type="button"
						disabled={picked().size === 0}
						onClick={() => apply([...picked()])}
						{...stylex.props(s.apply)}
					>
						Apply
					</button>
				</div>
			</PopoverContent>
		</Popover>
	)
}
function SchedulerDay(props: {
	day: DayKey
	label: string
	state: DayAvailability
	options: TimeOption[]
	onChange: (next: DayAvailability) => void
	onCopy: (targets: DayKey[]) => void
}) {
	let counter = 0
	const nextId = () => {
			// Persisted values may already contain IDs emitted by an earlier mount.
			const used = new Set(props.state.ranges.map((range) => range.id))
			let id: string
			do id = `${props.day}-n${counter++}`
			while (used.has(id))
			return id
		},
		ids = createMemo(() =>
			props.state.enabled ? props.state.ranges.map((range) => range.id) : [],
		),
		list = motion((root: HTMLElement) =>
			attachSchedulerList(root, { ranges: true }),
		)
	const enable = (enabled: boolean) =>
		props.onChange(
			enabled && !props.state.ranges.length
				? { enabled, ranges: [{ id: nextId(), start: '09:00', end: '17:00' }] }
				: { ...props.state, enabled },
		)
	const update = (id: string, patch: Partial<TimeRange>) =>
		props.onChange({
			...props.state,
			ranges: props.state.ranges.map((range) => {
				if (range.id !== id) return range
				const next = { ...range, ...patch }
				return {
					...next,
					...clampRange(
						next.start,
						next.end,
						props.options,
						patch.start !== undefined ? 'start' : 'end',
					),
				}
			}),
		})
	const add = () => {
		const last = props.state.ranges.at(-1),
			start = last ? Math.min(toMinutes(last.end) + 60, 1380) : 540
		props.onChange({
			enabled: true,
			ranges: [
				...props.state.ranges,
				{ id: nextId(), start: toValue(start), end: toValue(start + 60) },
			],
		})
	}
	const remove = (id: string) => {
		const ranges = props.state.ranges.filter((range) => range.id !== id)
		props.onChange({ enabled: ranges.length > 0, ranges })
	}
	const Actions = () => (
		<>
			<IconButton
				label={`Add time range to ${props.label}`}
				tip="Add time"
				onClick={add}
			>
				<IconPlus {...stylex.props(s.glyph)} />
			</IconButton>
			<CopyMenu fromLabel={props.label} onApply={props.onCopy} />
		</>
	)
	return (
		<div
			data-scheduler-day={props.day}
			role="group"
			aria-label={props.label}
			{...stylex.props(s.row)}
		>
			<div {...stylex.props(s.heading)}>
				<div {...stylex.props(s.day)}>
					<Switch
						checked={props.state.enabled}
						onCheckedChange={enable}
						aria-label={`Toggle ${props.label} availability`}
						styles={s.toggle}
					/>
					<span {...stylex.props(s.label)}>{props.label}</span>
				</div>
				<div {...stylex.props(s.mobileActions)}>
					<Actions />
				</div>
			</div>
			<div ref={list} {...stylex.props(s.ranges)}>
				<For each={ids()}>
					{(id) => {
						const initial = untrack(() =>
								props.state.ranges.find((range) => range.id === id)!,
							),
							range = () =>
								props.state.ranges.find((range) => range.id === id) ?? initial
						return (
							<div data-scheduler-range={id} {...stylex.props(s.range)}>
								<div {...stylex.props(s.field)}>
									<TimeSelect
										label={`${props.label} start time`}
										value={range().start}
										options={startOptions(
											props.options,
											range().end,
											range().start,
										)}
										onChange={(value) => update(id, { start: value })}
									/>
								</div>
								<span {...stylex.props(s.dash)}>–</span>
								<div {...stylex.props(s.field)}>
									<TimeSelect
										label={`${props.label} end time`}
										value={range().end}
										options={endOptions(
											props.options,
											range().start,
											range().end,
										)}
										onChange={(value) => update(id, { end: value })}
									/>
								</div>
								<IconButton
									label="Remove time range"
									tip="Remove"
									onClick={() => remove(id)}
								>
									<IconX {...stylex.props(s.glyph)} />
								</IconButton>
							</div>
						)
					}}
				</For>
				<Show when={!props.state.enabled}>
					<span {...stylex.props(s.unavailable)}>Unavailable</span>
				</Show>
			</div>
			<div {...stylex.props(s.desktopActions)}>
				<Actions />
			</div>
		</div>
	)
}
export function AvailabilityScheduler(props: AvailabilitySchedulerProps) {
	const [internal, setInternal] = createSignal(
			untrack(() => props.defaultValue ?? defaultWeek()),
		),
		week = () => props.value ?? internal(),
		options = createMemo(() => buildOptions(props.step ?? 30)),
		list = motion(attachSchedulerList)
	let counter = 0
	const commit = (next: WeekAvailability) => {
		if (props.value === undefined) setInternal(next)
		props.onChange?.(next)
	}
	const copy = (from: DayKey, targets: DayKey[]) => {
		const source = week()[from],
			next = { ...week() },
			used = new Set(
				WEEKDAYS.flatMap((day) =>
					next[day.key].ranges.map((range) => range.id),
				),
			)
		const nextCopyId = (target: DayKey) => {
			// A replaced target also needs fresh ownership, even when its saved ID looks generated.
			let id: string
			do id = `${target}-c${counter++}`
			while (used.has(id))
			used.add(id)
			return id
		}
		for (const target of targets)
			next[target] = {
				enabled: source.enabled,
				ranges: source.ranges.map((range) => ({
					...range,
					id: nextCopyId(target),
				})),
			}
		commit(next)
	}
	const attrs = () => stylex.props(s.root)
	return (
		<div ref={list} {...attrs()} class={[attrs().class, props.class]}>
			<For each={WEEKDAYS}>
				{(day) => (
					<SchedulerDay
						day={day.key}
						label={day.label}
						state={week()[day.key]}
						options={options()}
						onChange={(next) => commit({ ...week(), [day.key]: next })}
						onCopy={(targets) => copy(day.key, targets)}
					/>
				)}
			</For>
		</div>
	)
}
