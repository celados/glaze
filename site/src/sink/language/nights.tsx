import { IconMinus, IconPlus } from '@celados/glaze/icons'
import {
	colors,
	font,
	motion,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { addDays, formatDate } from '@ui-sdk/core/date'
import { createSignal } from 'solid-js'

import {
	StepperCount,
	StepperDecrement,
	StepperIncrement,
	StepperRoot,
} from './stepper-plan'

const ARRIVAL = '2026-10-03'
const canHover = '@media (hover: hover) and (pointer: fine)'

const short = (date: string) =>
	formatDate(date, 'en-GB', {
		weekday: 'short',
		day: 'numeric',
		month: 'short',
	})

const s = stylex.create({
	root: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 10,
		textAlign: 'center',
	},
	label: {
		margin: 0,
		fontSize: typography.fontSize4,
		fontVariationSettings: font.semibold,
		color: colors.mutedForeground,
	},
	stepper: { display: 'flex', alignItems: 'center', gap: 14 },
	button: {
		display: 'grid',
		placeItems: 'center',
		width: 42,
		height: 42,
		padding: 0,
		borderWidth: 0,
		borderRadius: shape.round,
		backgroundColor: {
			default: `color-mix(in oklab, ${colors.cardForeground} 16%, transparent)`,
			':hover': {
				default: null,
				[canHover]: `color-mix(in oklab, ${colors.cardForeground} 26%, transparent)`,
			},
		},
		color: colors.cardForeground,
		cursor: { default: 'pointer', ':is([data-disabled])': 'default' },
		opacity: { default: 1, ':is([data-disabled])': 0.35 },
		transform: {
			default: null,
			':active': { default: 'scale(0.92)', [canHover]: 'scale(0.92)' },
		},
		transitionProperty: 'background-color, transform, opacity',
		transitionDuration: motion.moderateDuration,
		outlineStyle: 'solid',
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineColor: colors.cardForeground,
		outlineOffset: 2,
	},
	count: {
		minWidth: '2.2ch',
		borderRadius: shape.container,
		fontSize: 68,
		lineHeight: 1,
		fontVariantNumeric: 'tabular-nums',
		textAlign: 'center',
		cursor: 'ns-resize',
		outlineStyle: 'solid',
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineColor: colors.cardForeground,
		outlineOffset: 2,
	},
	out: {
		margin: 0,
		fontSize: typography.fontSize4,
		color: colors.mutedForeground,
		fontVariantNumeric: 'tabular-nums',
	},
})

/** A stepper of your own: arrows, Page Up and Down by a week, Home and End. */
export default function Nights() {
	const [days, setDays] = createSignal(30)
	return (
		<div {...stylex.props(s.root)}>
			<p {...stylex.props(s.label)}>Days in the Schengen area</p>
			<StepperRoot
				value={days()}
				onValueChange={setDays}
				min={1}
				max={90}
				aria-label="Schengen days"
				{...stylex.props(s.stepper)}
			>
				<StepperDecrement
					aria-label="One day fewer"
					{...stylex.props(s.button)}
				>
					<IconMinus size={16} aria-hidden="true" />
				</StepperDecrement>
				<StepperCount
					aria-label="Days"
					aria-valuetext={`${days()} days`}
					{...stylex.props(s.count)}
				>
					{(state) => state.value}
				</StepperCount>
				<StepperIncrement aria-label="One day more" {...stylex.props(s.button)}>
					<IconPlus size={16} aria-hidden="true" />
				</StepperIncrement>
			</StepperRoot>
			<p {...stylex.props(s.out)}>
				In {short(ARRIVAL)} <span aria-hidden="true">→</span> out{' '}
				{short(addDays(ARRIVAL, days()))}
			</p>
		</div>
	)
}
