import { IconClock } from '@celados/glaze/icons'
import {
	brand,
	colors,
	font,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { bindScrollPicker } from '@ui-sdk/core'
import { Listbox, ListboxItem } from '@ui-sdk/solid/listbox'
import { createSignal, For, onSettled } from 'solid-js'

const HOURS = Array.from({ length: 12 }, (_, index) => String(index + 1))
const MINUTES = Array.from({ length: 12 }, (_, index) =>
	String(index * 5).padStart(2, '0'),
)
const PERIODS = ['AM', 'PM']

const s = stylex.create({
	alarm: { display: 'grid', gap: 10, justifyItems: 'center' },
	head: {
		display: 'inline-flex',
		alignItems: 'center',
		gap: 6,
		fontSize: typography.fontSize4,
		color: colors.mutedForeground,
	},
	strong: {
		color: colors.cardForeground,
		fontVariationSettings: font.semibold,
		fontVariantNumeric: 'tabular-nums',
	},
	wheels: {
		position: 'relative',
		display: 'flex',
		alignItems: 'center',
		paddingInline: 10,
		borderRadius: shape.panel,
		backgroundColor: colors.card,
		boxShadow: `0 0 0 1px ${colors.border}`,
	},
	band: {
		position: 'absolute',
		insetInline: 8,
		top: '50%',
		height: 30,
		translate: '0 -50%',
		borderRadius: shape.container,
		backgroundColor: colors.tint,
		pointerEvents: 'none',
	},
	colon: {
		position: 'relative',
		fontSize: typography.fontSize7,
		fontVariationSettings: font.semibold,
		translate: '0 -1px',
	},
	wheel: {
		position: 'relative',
		display: 'flex',
		flexDirection: 'column',
		width: 56,
		height: 150,
		paddingBlock: 60,
		boxSizing: 'border-box',
		overflowY: 'auto',
		overscrollBehavior: 'contain',
		scrollbarWidth: 'none',
		scrollSnapType: 'y mandatory',
		perspective: 360,
		maskImage:
			'linear-gradient(transparent, black 32%, black 68%, transparent)',
		outline: 'none',
		borderRadius: shape.container,
		boxShadow: {
			default: null,
			':focus-visible': `inset 0 0 0 2px ${brand.focusRing}`,
		},
		cursor: 'grab',
	},
	item: {
		flex: 'none',
		display: 'grid',
		placeItems: 'center',
		height: 30,
		fontSize: 18,
		fontVariantNumeric: 'tabular-nums',
		color: {
			default: colors.mutedForeground,
			':is([data-selected])': colors.cardForeground,
		},
		fontVariationSettings: {
			default: font.normal,
			':is([data-selected])': font.semibold,
		},
		scrollSnapAlign: 'center',
		cursor: 'default',
		outline: 'none',
		transform: 'rotateX(calc(var(--picker-offset, 0) * -22deg))',
		opacity: 'calc(1 - abs(var(--picker-offset, 0)) * 0.22)',
	},
})

function Wheel(props: {
	label: string
	options: string[]
	value: string
	onValueChange: (value: string) => void
}) {
	let list: HTMLDivElement | undefined
	onSettled(() => {
		if (!list) return
		return bindScrollPicker(list, {
			onSelect: (index) => {
				props.onValueChange(props.options[index])
			},
		})
	})
	return (
		<Listbox
			ref={list}
			aria-label={props.label}
			keepInView={false}
			value={props.value}
			onValueChange={(next) => next && props.onValueChange(next)}
			{...stylex.props(s.wheel)}
		>
			<For each={props.options}>
				{(option) => (
					<ListboxItem value={option} {...stylex.props(s.item)}>
						{option}
					</ListboxItem>
				)}
			</For>
		</Listbox>
	)
}

/** Flick a wheel and the centered option is the value; arrows step it. */
export default function AlarmWheels() {
	const [hour, setHour] = createSignal('7')
	const [minute, setMinute] = createSignal('30')
	const [period, setPeriod] = createSignal('AM')
	return (
		<div {...stylex.props(s.alarm)}>
			<div {...stylex.props(s.head)}>
				<IconClock size={14} aria-hidden="true" />
				<span>
					Wake up at{' '}
					<strong {...stylex.props(s.strong)}>
						{hour()}:{minute()} {period()}
					</strong>
				</span>
			</div>
			<div dir="ltr" {...stylex.props(s.wheels)}>
				<span aria-hidden="true" {...stylex.props(s.band)} />
				<Wheel
					label="Hour"
					options={HOURS}
					value={hour()}
					onValueChange={setHour}
				/>
				<span aria-hidden="true" {...stylex.props(s.colon)}>
					:
				</span>
				<Wheel
					label="Minute"
					options={MINUTES}
					value={minute()}
					onValueChange={setMinute}
				/>
				<Wheel
					label="AM or PM"
					options={PERIODS}
					value={period()}
					onValueChange={setPeriod}
				/>
			</div>
		</div>
	)
}
