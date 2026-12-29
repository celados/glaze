import { motion } from '@celados/glaze/motion'
import { withStyleX } from '@celados/glaze/stylex/compose'
import * as stylex from '@stylexjs/stylex'
import { bindScrollPicker } from '@ui-sdk/core'
import { Listbox, ListboxItem } from '@ui-sdk/solid/listbox'
import { createMemo, createSignal, For, onCleanup, untrack } from 'solid-js'

import { wheelPickerStyles as s } from './styles'
import { createTickPlayer } from './tick-sound'
import {
	optionDisabled,
	optionLabel,
	optionValue,
	wheelGeometry,
	type WheelPickerOption,
} from './utils'
export type { WheelPickerOption } from './utils'

// A wheel is UI SDK's single-choice Listbox bound with `bindScrollPicker`:
// scrolling, flicking or dragging selects the option at the center, a press,
// a key or a new `value` glides the wheel to it. The drum is CSS on
// `--picker-offset` (./styles.ts); the list keeps focus (`virtualFocus`) and
// points at its option, so screen readers hear an ordinary listbox.

export interface WheelPickerProps {
	/** The options, top to bottom. A `disabled` option is passed over. */
	options: readonly WheelPickerOption[]
	/** The selected option's value. Pass it to control the wheel. */
	value?: string
	/** The value selected at first, when uncontrolled. Defaults to the first option. */
	defaultValue?: string
	/** Runs when a scroll, drag, press or key selects another option. */
	onValueChange?: (value: string) => void
	/** How many options show at once, the center included. Default 5. */
	visibleCount?: number
	/** One option's height in pixels. Default 36. */
	itemHeight?: number
	disabled?: boolean
	/** Plays a soft tick as each option passes the center. Off by default. */
	sound?: boolean
	'aria-label'?: string
	class?: string
	styles?: stylex.StyleXStyles
}

export function WheelPicker(props: WheelPickerProps) {
	const geometry = createMemo(() =>
			wheelGeometry(props.visibleCount, props.itemHeight),
		),
		[internal, setInternal] = createSignal(
			untrack(
				() =>
					props.defaultValue ??
					(props.options[0] ? optionValue(props.options[0]) : null),
			),
		),
		current = () => props.value ?? internal()
	let player: ReturnType<typeof createTickPlayer> | undefined
	const audio = () => (player ??= createTickPlayer())
	onCleanup(() => player?.dispose())
	const choose = (value: string) => {
		if (value === current()) return
		if (props.sound) audio().play()
		if (props.value === undefined) setInternal(value)
		props.onValueChange?.(value)
	}
	const frame = () =>
		stylex.props(
			s.root,
			props.disabled && s.disabled,
			s.height(geometry().height),
			props.styles,
		)
	return (
		<div
			class={[frame().className, props.class].filter(Boolean).join(' ')}
			style={frame().style}
		>
			<div
				aria-hidden="true"
				{...stylex.attrs(s.band, s.rowHeight(geometry().itemHeight))}
			/>
			<Listbox
				ref={motion<HTMLDivElement>((element) =>
					bindScrollPicker(element, {
						onSelect: (index) => {
							const option = props.options[index]
							if (option) choose(optionValue(option))
						},
					}),
				)}
				aria-label={props['aria-label']}
				virtualFocus
				keepInView={false}
				loop={false}
				disabled={props.disabled}
				value={current()}
				onValueChange={(value) => value != null && choose(value)}
				onPointerDown={() => props.sound && audio().prepare()}
				onKeyDown={() => props.sound && audio().prepare()}
				{...withStyleX(
					() =>
						stylex.props(
							s.list,
							s.padding((geometry().height - geometry().itemHeight) / 2),
						),
					{
						style: {
							'--wheel-angle': `${geometry().itemAngle}deg`,
							'--wheel-fade': String(geometry().hideBeyond * 2),
						},
					},
				)}
			>
				<For each={props.options} keyed={optionValue}>
					{(option) => (
						<ListboxItem
							value={optionValue(option())}
							disabled={optionDisabled(option())}
							{...stylex.attrs(s.row, s.rowHeight(geometry().itemHeight))}
						>
							{optionLabel(option())}
						</ListboxItem>
					)}
				</For>
			</Listbox>
		</div>
	)
}
