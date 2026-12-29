import type { JSX } from '@solidjs/web'

import { IconMinus, IconPlus, IconUsers } from '@celados/glaze/icons'
import {
	brand,
	colors,
	font,
	motion,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { bindRepeat } from '@ui-sdk/core'
import { clamp } from '@ui-sdk/core/number'
import { createSignal, onSettled } from 'solid-js'

const CAPACITY = 120

function isPaced(count: number) {
	const tick = count - 1
	const every = tick <= 12 ? 4 : tick <= 36 ? 2 : 1
	return tick % every === 0
}

const s = stylex.create({
	card: {
		display: 'grid',
		justifyItems: 'center',
		gap: 10,
		width: '100%',
		maxWidth: 230,
		paddingBlock: '14px 12px',
		paddingInline: 14,
		borderRadius: shape.panel,
		backgroundColor: colors.card,
		boxShadow: `0 0 0 1px ${colors.border}`,
	},
	event: {
		display: 'flex',
		justifyContent: 'space-between',
		alignItems: 'baseline',
		width: '100%',
		fontSize: typography.fontSize3,
	},
	name: { fontVariationSettings: font.semibold },
	when: { color: colors.mutedForeground },
	row: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		width: '100%',
	},
	step: {
		display: 'grid',
		placeItems: 'center',
		width: 44,
		height: 44,
		padding: 0,
		borderWidth: 0,
		borderRadius: shape.round,
		backgroundColor: colors.muted,
		color: colors.cardForeground,
		cursor: { default: 'pointer', ':is([aria-disabled])': 'default' },
		userSelect: 'none',
		touchAction: 'manipulation',
		opacity: { default: 1, ':is([aria-disabled])': 0.35 },
		transform: { default: null, ':is([data-holding])': 'scale(0.9)' },
		transitionProperty: 'transform, opacity',
		transitionDuration: motion.moderateDuration,
		outlineStyle: 'solid',
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineColor: brand.focusRing,
		outlineOffset: 2,
	},
	count: { display: 'grid', justifyItems: 'center' },
	number: {
		fontSize: 38,
		lineHeight: 1,
		fontVariationSettings: font.semibold,
		fontVariantNumeric: 'tabular-nums',
		letterSpacing: '-0.02em',
	},
	unit: {
		display: 'inline-flex',
		alignItems: 'center',
		gap: 4,
		marginTop: 4,
		fontSize: typography.fontSize2,
		color: colors.mutedForeground,
	},
	capacity: {
		width: '100%',
		height: 6,
		overflow: 'hidden',
		borderRadius: shape.round,
		backgroundColor: colors.muted,
	},
	bar: {
		display: 'block',
		height: '100%',
		borderRadius: 'inherit',
		backgroundColor: brand.accent,
		transformOrigin: { default: 'left', ':dir(rtl)': 'right' },
		transitionProperty: 'transform',
		transitionDuration: motion.moderateDuration,
	},
	left: {
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		color: colors.mutedForeground,
	},
})

function StepButton(props: {
	label: string
	atBound: boolean
	/** One step; false stops the repeat (the count hit a bound). */
	onStep: () => boolean
	/** Whether the count sits on this button's bound, read when a repeat starts. */
	blocked: () => boolean
	children: JSX.Element
}) {
	let el: HTMLButtonElement | undefined
	const step = (count: number) => !isPaced(count) || props.onStep()
	onSettled(() => {
		if (!el) return
		return bindRepeat(el, {
			repeat: 40,
			disabled: () => props.blocked(),
			onStep: ({ count }) => step(count),
		})
	})
	return (
		<button
			ref={el}
			type="button"
			aria-label={props.label}
			aria-disabled={props.atBound ? 'true' : undefined}
			{...stylex.props(s.step)}
		>
			{props.children}
		</button>
	)
}

/** Hold a button and the count speeds up; it stops at either bound. */
export default function GuestStepper() {
	const [guests, setGuests] = createSignal(24)
	// The binder reads the count between flushes, so it keeps its own copy.
	let current = 24
	const add = (amount: number) => {
		const next = clamp(current + amount, 0, CAPACITY)
		current = next
		setGuests(next)
		return next > 0 && next < CAPACITY
	}

	return (
		<div {...stylex.props(s.card)}>
			<div {...stylex.props(s.event)}>
				<span {...stylex.props(s.name)}>Rooftop launch</span>
				<span {...stylex.props(s.when)}>Fri · 7 PM</span>
			</div>
			<div {...stylex.props(s.row)}>
				<StepButton
					label="Remove guest"
					atBound={guests() === 0}
					blocked={() => current === 0}
					onStep={() => add(-1)}
				>
					<IconMinus size={18} aria-hidden="true" />
				</StepButton>
				<output aria-live="polite" {...stylex.props(s.count)}>
					<span {...stylex.props(s.number)}>{guests()}</span>
					<span {...stylex.props(s.unit)}>
						<IconUsers size={12} aria-hidden="true" />
						guests
					</span>
				</output>
				<StepButton
					label="Add guest"
					atBound={guests() === CAPACITY}
					blocked={() => current === CAPACITY}
					onStep={() => add(1)}
				>
					<IconPlus size={18} aria-hidden="true" />
				</StepButton>
			</div>
			<div aria-hidden="true" {...stylex.props(s.capacity)}>
				<span
					{...stylex.props(s.bar)}
					style={{ transform: `scaleX(${guests() / CAPACITY})` }}
				/>
			</div>
			<span {...stylex.props(s.left)}>
				{guests() === CAPACITY
					? 'Venue full'
					: `${CAPACITY - guests()} spots left`}
			</span>
		</div>
	)
}
