import {
	brand,
	colors,
	font,
	motion,
	shadows,
	typography,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { isRTL } from '@ui-sdk/core'
import {
	decimalsOf,
	fractionOf,
	roundTo,
	scrubTo,
	stepBy,
	stepFromKey,
	valueAt,
	wrap,
} from '@ui-sdk/core/number'
import { createSignal, For } from 'solid-js'

import { text } from './shared'

const hoursRange = { min: 0, max: 8, step: 0.25, largeStep: 1 }
const sweep = 270
const ticks = Array.from(
	{ length: hoursRange.max / hoursRange.step + 1 },
	(_, index) => index * hoursRange.step,
)
const angleOf = (value: number) =>
	`${fractionOf(value, hoursRange) * sweep - sweep / 2}deg`

const s = stylex.create({
	hours: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 6,
	},
	task: {
		margin: 0,
		fontSize: typography.fontSize3,
		fontVariationSettings: font.semibold,
		color: colors.mutedForeground,
	},
	day: { marginInlineStart: 4, opacity: 0.7 },
	dial: {
		position: 'relative',
		display: 'grid',
		placeItems: 'center',
		width: 124,
		height: 124,
		borderRadius: '50%',
		touchAction: 'none',
		cursor: { default: 'grab', ':active': 'grabbing' },
		outline: 'none',
		userSelect: 'none',
	},
	tick: {
		position: 'absolute',
		top: 0,
		left: {
			default: 'calc(50% - 1px)',
			':is([data-hour])': 'calc(50% - 1.5px)',
		},
		width: { default: 2, ':is([data-hour])': 3 },
		height: { default: 7, ':is([data-hour])': 12 },
		borderRadius: 1,
		backgroundColor: {
			default: colors.border,
			':is([data-on])': brand.accent,
		},
		transformOrigin: { default: '1px 62px', ':is([data-hour])': '1.5px 62px' },
		transitionProperty: 'background-color',
		transitionDuration: motion.fastDuration,
	},
	pointer: {
		position: 'absolute',
		inset: 0,
		transitionProperty: 'rotate',
		transitionDuration: '90ms',
		transitionTimingFunction: 'ease-out',
		'::before': {
			content: '""',
			position: 'absolute',
			top: 16,
			left: 'calc(50% - 2.5px)',
			width: 5,
			height: 5,
			borderRadius: '50%',
			backgroundColor: brand.accent,
		},
	},
	face: {
		position: 'relative',
		display: 'grid',
		placeItems: 'center',
		width: 74,
		height: 74,
		borderRadius: '50%',
		backgroundColor: colors.card,
		boxShadow: {
			default: shadows.shadow2,
			':is(:focus-visible *)': `0 0 0 3px ${brand.focusRing}`,
		},
		transitionProperty: 'box-shadow',
		transitionDuration: motion.fastDuration,
	},
	read: {
		fontSize: 18,
		fontVariationSettings: font.semibold,
		lineHeight: 1,
		fontVariantNumeric: 'tabular-nums',
		letterSpacing: '-0.02em',
		color: colors.cardForeground,
	},
	unit: {
		marginInline: '1px 3px',
		fontSize: typography.fontSize4,
		fontVariationSettings: font.normal,
		color: colors.mutedForeground,
	},
	last: { marginInlineEnd: 0 },
})

/** Snap to a quarter. */
export default function Hours() {
	const [value, setValue] = createSignal(6.75)
	const whole = () => Math.floor(value())
	const minutes = () => roundTo((value() - whole()) * 60, 0)

	const moveTo = (event: PointerEvent & { currentTarget: HTMLDivElement }) => {
		const box = event.currentTarget.getBoundingClientRect()
		const x = event.clientX - box.left - box.width / 2
		const y = event.clientY - box.top - box.height / 2
		const angle = wrap((Math.atan2(x, -y) * 180) / Math.PI, -180, 180)
		if (Math.abs(angle) > sweep / 2) return
		const raw = valueAt(angle / sweep + 0.5, hoursRange)
		setValue(scrubTo(raw, hoursRange).value)
	}

	return (
		<div {...stylex.props(s.hours)}>
			<p {...stylex.props(s.task)}>
				Lantern redesign <span {...stylex.props(s.day)}>Tue</span>
			</p>
			<div
				role="slider"
				tabindex={0}
				aria-label="Hours on Lantern redesign"
				aria-valuemin={hoursRange.min}
				aria-valuemax={hoursRange.max}
				aria-valuenow={value()}
				aria-valuetext={`${whole()} hours ${minutes()} minutes`}
				onKeyDown={(event) => {
					const move = stepFromKey(event, {
						dir: isRTL(event.currentTarget) ? 'rtl' : 'ltr',
					})
					if (move) {
						event.preventDefault()
						setValue(stepBy(value(), move, hoursRange))
					}
				}}
				onPointerDown={(event) => {
					event.currentTarget.setPointerCapture(event.pointerId)
					moveTo(event)
				}}
				onPointerMove={(event) => {
					if (event.currentTarget.hasPointerCapture(event.pointerId)) {
						moveTo(event)
					}
				}}
				{...stylex.props(s.dial)}
			>
				<For each={ticks}>
					{(tick) => (
						<span
							data-on={tick <= value() ? '' : undefined}
							data-hour={Number.isInteger(tick) ? '' : undefined}
							{...stylex.props(s.tick)}
							style={{ rotate: angleOf(tick) }}
						/>
					)}
				</For>
				<span
					aria-hidden="true"
					{...stylex.props(s.pointer)}
					style={{ rotate: angleOf(value()) }}
				/>
				<span aria-hidden="true" {...stylex.props(s.face)}>
					<span {...stylex.props(s.read)}>
						{whole()}
						<small {...stylex.props(s.unit)}>h</small>
						{String(minutes()).padStart(2, '0')}
						<small {...stylex.props(s.unit, s.last)}>m</small>
					</span>
				</span>
			</div>
			<p {...stylex.props(text.mono, text.plain)}>
				{value().toFixed(decimalsOf(hoursRange.step))} of 8.00 h
			</p>
		</div>
	)
}
