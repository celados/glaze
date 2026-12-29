import {
	brand,
	colors,
	font,
	motion,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { nearestInDirection } from '@ui-sdk/core'
import { createSignal, createUniqueId, For } from 'solid-js'

import { clockIn, createMinute, Hint, Kbd } from './shared'

const PINS = [
	{ name: 'Anchorage', lon: -149.9, lat: 61.2, zone: 'America/Anchorage' },
	{ name: 'Mexico City', lon: -99.1, lat: 19.4, zone: 'America/Mexico_City' },
	{ name: 'Lima', lon: -77.0, lat: -12.0, zone: 'America/Lima' },
	{ name: 'Dakar', lon: -17.4, lat: 14.7, zone: 'Africa/Dakar' },
	{ name: 'Oslo', lon: 10.7, lat: 59.9, zone: 'Europe/Oslo' },
	{ name: 'Nairobi', lon: 36.8, lat: -1.3, zone: 'Africa/Nairobi' },
	{ name: 'Mumbai', lon: 72.9, lat: 19.1, zone: 'Asia/Kolkata' },
	{ name: 'Seoul', lon: 127.0, lat: 37.6, zone: 'Asia/Seoul' },
	{ name: 'Perth', lon: 115.9, lat: -32.0, zone: 'Australia/Perth' },
].map((pin) => ({ ...pin, x: (pin.lon + 165) / 315, y: (70 - pin.lat) / 110 }))

type Pin = (typeof PINS)[number]

const DIRECTIONS: Record<string, readonly [number, number]> = {
	ArrowRight: [1, 0],
	ArrowLeft: [-1, 0],
	ArrowUp: [0, -1],
	ArrowDown: [0, 1],
}

const rect = (item: Pin) => {
	const x = item.x * 1000
	const y = item.y * 1000
	return { left: x, right: x, top: y, bottom: y }
}

const canHover = '@media (hover: hover) and (pointer: fine)'
const current = ':is([aria-selected="true"] *)'

const s = stylex.create({
	root: {
		display: 'flex',
		flexDirection: 'column',
		gap: 10,
		width: '100%',
		maxWidth: 260,
	},
	board: {
		position: 'relative',
		height: 130,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		borderRadius: shape.panel,
		backgroundColor: colors.card,
		backgroundImage: `radial-gradient(color-mix(in oklab, ${colors.cardForeground} 14%, transparent) 1px, transparent 1.5px)`,
		backgroundSize: '11px 11px',
		outlineStyle: 'solid',
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineColor: brand.focusRing,
		outlineOffset: 2,
	},
	pin: {
		position: 'absolute',
		display: 'flex',
		alignItems: 'center',
		gap: 5,
		translate: '-4px -50%',
		cursor: 'pointer',
		zIndex: { default: null, ':is([aria-selected="true"])': 1 },
	},
	pinStart: {
		flexDirection: 'row-reverse',
		translate: 'calc(-100% + 4px) -50%',
	},
	dot: {
		width: 8,
		height: 8,
		flex: 'none',
		borderRadius: shape.round,
		backgroundColor: {
			default: `color-mix(in oklab, ${colors.cardForeground} 38%, transparent)`,
			[current]: brand.accent,
		},
		boxShadow: {
			default: `0 0 0 3px ${colors.card}`,
			[current]: `0 0 0 3px ${colors.card}, 0 0 0 6px color-mix(in oklab, ${brand.accent} 30%, transparent)`,
		},
		transitionProperty: 'background-color, box-shadow',
		transitionDuration: motion.moderateDuration,
	},
	name: {
		paddingBlock: 2,
		paddingInline: 6,
		borderRadius: shape.small,
		fontSize: typography.fontSize2,
		fontVariationSettings: font.semibold,
		lineHeight: 1.3,
		whiteSpace: 'nowrap',
		color: colors.cardForeground,
		backgroundColor: { default: null, [current]: colors.card },
		boxShadow: { default: null, [current]: `0 0 0 1px ${colors.border}` },
		opacity: {
			default: 0,
			':is([role="option"]:hover *)': { default: 0, [canHover]: 0.7 },
			[current]: { default: 1, [canHover]: 1 },
		},
		transitionProperty: 'opacity',
		transitionDuration: motion.moderateDuration,
	},
	foot: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: 8,
	},
	city: {
		margin: 0,
		fontSize: 15,
		fontVariationSettings: font.semibold,
	},
	time: {
		marginInlineStart: 4,
		fontFamily: font.mono,
		fontSize: typography.fontSize4,
		color: colors.mutedForeground,
	},
})

/** Arrows go to the nearest city that way on the map, not the next in a list. */
export default function CityMap() {
	const [current, setCurrent] = createSignal('Dakar')
	const id = createUniqueId()
	const now = createMinute()
	const pin = () => PINS.find((item) => item.name === current()) ?? PINS[0]

	function onKeyDown(event: KeyboardEvent) {
		const direction = DIRECTIONS[event.key]
		if (!direction) return
		event.preventDefault()
		const from = pin()
		const next = nearestInDirection(
			rect(from),
			PINS.filter((item) => item !== from).map((item) => ({
				key: item.name,
				rect: rect(item),
			})),
			direction,
		)
		if (next) setCurrent(next)
	}

	return (
		<div {...stylex.props(s.root)}>
			<div
				role="listbox"
				tabindex="0"
				aria-label="World cities"
				aria-activedescendant={`${id}-${pin().name.replace(' ', '-')}`}
				onKeyDown={onKeyDown}
				{...stylex.props(s.board)}
			>
				<For each={PINS}>
					{(item) => (
						<div
							id={`${id}-${item.name.replace(' ', '-')}`}
							role="option"
							aria-selected={item === pin() ? 'true' : 'false'}
							onClick={() => setCurrent(item.name)}
							{...stylex.props(s.pin, item.x > 0.62 && s.pinStart)}
							style={{ left: `${item.x * 100}%`, top: `${item.y * 100}%` }}
						>
							<span {...stylex.props(s.dot)} />
							<span {...stylex.props(s.name)}>{item.name}</span>
						</div>
					)}
				</For>
			</div>
			<div aria-live="polite" {...stylex.props(s.foot)}>
				<p {...stylex.props(s.city)}>
					{pin().name}
					<span {...stylex.props(s.time)}>
						{clockIn(pin().zone, now(), 'en-GB').time}
					</span>
				</p>
				<Hint>
					<Kbd>←</Kbd>
					<Kbd>↑</Kbd>
					<Kbd>↓</Kbd>
					<Kbd>→</Kbd>
				</Hint>
			</div>
		</div>
	)
}
