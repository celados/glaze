import {
	brand,
	colors,
	font,
	motion,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { bindDrag, dragThreshold } from '@ui-sdk/core'
import {
	createVelocityTracker,
	rubberBand,
	solveSpring,
} from '@ui-sdk/core/gesture'
import { clamp } from '@ui-sdk/core/number'
import { createSignal, For, onSettled } from 'solid-js'

import { reduced } from './shared'

const DAYS = [
	{
		day: 'Day 1 · Fri',
		title: 'Ballarò market',
		detail: 'Arancine by 10:00',
		art: 'a',
	},
	{
		day: 'Day 2 · Sat',
		title: 'Scala dei Turchi',
		detail: 'Swim before the crowds',
		art: 'b',
	},
	{
		day: 'Day 3 · Sun',
		title: 'Etna at dusk',
		detail: 'Cable car up at 16:30',
		art: 'c',
	},
] as const
const PEEK = 18
const CARD_GAP = 10

/** Runs a 1D spring from `from` to `to`, painting each frame. Jumps to the end with reduced motion. */
function spring(
	from: number,
	to: number,
	velocity: number,
	paint: (value: number) => void,
	{ response = 0.42, damping = 0.82 } = {},
) {
	if (reduced() || Math.abs(from - to) < 0.5) {
		paint(to)
		return () => {}
	}
	const solver = solveSpring(response, damping, from - to, velocity)
	const start = performance.now()
	let frame = 0
	const tick = (now: number) => {
		const t = now - start
		const offset = solver.position(t)
		if (
			(Math.abs(offset) < 0.3 && Math.abs(solver.velocity(t)) < 0.01) ||
			t > 1500
		) {
			return paint(to)
		}
		paint(to + offset)
		frame = requestAnimationFrame(tick)
	}
	frame = requestAnimationFrame(tick)
	return () => cancelAnimationFrame(frame)
}

// The day pictures are pictures: their gradients are the image, not the interface.
const art = stylex.create({
	a: {
		backgroundImage:
			'radial-gradient(circle at 78% 38%, oklch(0.95 0.08 90) 0 9px, transparent 10px), linear-gradient(150deg, oklch(0.82 0.13 70), oklch(0.66 0.18 32))',
	},
	b: {
		backgroundImage:
			'linear-gradient(180deg, transparent 0 58%, oklch(0.96 0.015 90) 58% 72%, oklch(0.9 0.03 85) 72%), linear-gradient(180deg, oklch(0.82 0.07 230), oklch(0.68 0.11 205))',
	},
	c: {
		backgroundImage:
			'radial-gradient(circle at 26% 70%, oklch(0.88 0.14 75) 0 7px, transparent 8px), linear-gradient(180deg, oklch(0.42 0.09 15), oklch(0.66 0.16 42) 75%, oklch(0.75 0.14 60))',
	},
})

const s = stylex.create({
	root: {
		display: 'flex',
		flexDirection: 'column',
		gap: 8,
		width: '100%',
		minWidth: 0,
	},
	view: {
		marginInline: -22,
		paddingTop: 4,
		paddingBottom: 14,
		overflow: 'hidden',
		cursor: { default: 'grab', ':is([data-dragging])': 'grabbing' },
		outline: 'none',
		touchAction: 'pan-y',
		userSelect: 'none',
	},
	track: { display: 'flex', gap: 10, translate: '18px 0' },
	card: {
		display: 'flex',
		flexDirection: 'column',
		flex: 'none',
		paddingTop: 7,
		paddingInline: 7,
		paddingBottom: 11,
		borderRadius: shape.panel,
		backgroundColor: colors.card,
		boxShadow: `0 0 0 1px ${colors.border}, 0 14px 26px -16px ${colors.scrim}`,
		color: colors.cardForeground,
		outlineWidth: {
			default: 0,
			':is(:focus-visible > * > [aria-hidden=false])': 2,
		},
		outlineStyle: 'solid',
		outlineColor: brand.focusRing,
		outlineOffset: 3,
	},
	art: {
		height: 46,
		marginBottom: 9,
		borderRadius: shape.container,
		boxShadow: `inset 0 0 0 1px ${colors.border}`,
	},
	day: {
		paddingInline: 6,
		color: colors.mutedForeground,
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		fontVariationSettings: font.semibold,
		lineHeight: 1.3,
	},
	title: {
		paddingTop: 2,
		paddingInline: 6,
		overflow: 'hidden',
		fontSize: typography.fontSize7,
		fontVariationSettings: font.normal,
		lineHeight: 1.2,
		whiteSpace: 'nowrap',
		textOverflow: 'ellipsis',
	},
	detail: {
		paddingTop: 2,
		paddingInline: 6,
		color: colors.mutedForeground,
		fontSize: typography.fontSize3,
		lineHeight: 1.3,
	},
	foot: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: 12,
		color: colors.cardForeground,
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		fontVariationSettings: font.semibold,
		lineHeight: 1.3,
	},
	dots: { display: 'flex', gap: 5 },
	dot: {
		width: { default: 6, ':is([data-on])': 16 },
		height: 6,
		borderRadius: shape.round,
		backgroundColor: {
			default: `color-mix(in oklab, ${colors.cardForeground} 40%, transparent)`,
			':is([data-on])': colors.cardForeground,
		},
		transitionProperty: 'width, background-color',
		transitionDuration: motion.slowDuration,
	},
})

/** A day-by-day pager that resists past its ends and springs home with the release speed. */
export default function BandDemo() {
	const [width, setWidth] = createSignal(0)
	const [page, setPage] = createSignal(0)
	const [dragging, setDragging] = createSignal(false)
	const [speed, setSpeed] = createSignal<number | null>(null)
	let viewport: HTMLDivElement | undefined
	let track: HTMLDivElement | undefined
	let position = PEEK
	let cancel = () => {}
	let stop: (() => void) | undefined
	const tracker = createVelocityTracker({ maxSpeed: 4 })

	const cardWidth = (w: number) => Math.max(120, w - PEEK * 2)
	const card = () => cardWidth(width())
	const restAt = (index: number, w = width()) =>
		PEEK - index * (cardWidth(w) + CARD_GAP)

	// Per-frame motion paints the track directly; it never goes through the tree.
	const paint = (x: number) => {
		position = x
		track?.style.setProperty('translate', `${x}px 0`)
	}
	const settle = (index: number, velocity: number) => {
		cancel()
		cancel = spring(position, restAt(index), velocity, paint)
	}

	onSettled(() => {
		const el = viewport!
		// A new width puts the page back in place at once; page changes settle with a spring.
		const measure = () => {
			const w = el.clientWidth
			setWidth(w)
			cancel()
			paint(restAt(page(), w))
		}
		const observer = new ResizeObserver(measure)
		// The observer reports the first size too, so the setup itself writes nothing.
		observer.observe(el)
		return () => {
			observer.disconnect()
			cancel()
			stop?.()
		}
	})

	const go = (index: number, velocity: number) => {
		setPage(index)
		settle(index, velocity)
	}

	const down = (event: PointerEvent & { currentTarget: HTMLDivElement }) => {
		if (event.button !== 0) return
		cancel()
		tracker.reset()
		const from = position
		const startX = event.clientX
		const startPage = page()
		const w = width()
		const pitch = card() + CARD_GAP
		stop?.()
		stop = bindDrag(event.currentTarget, event, {
			threshold: dragThreshold,
			cancelOnEscape: true,
			onStart: () => setDragging(true),
			onMove: ({ x, event: move }) => {
				const raw = from + x - startX
				const first = restAt(0)
				const final = restAt(DAYS.length - 1)
				// Past either end, the pull shows less and less of itself.
				const shown =
					raw > first
						? first + rubberBand(raw - first, w)
						: raw < final
							? final - rubberBand(final - raw, w)
							: raw
				tracker.add(move.timeStamp, shown)
				paint(shown)
			},
			onEnd: (end, canceled) => {
				stop = undefined
				setDragging(false)
				const velocity = canceled ? 0 : tracker.velocity(end.timeStamp)
				if (!canceled) setSpeed(velocity)
				const moved = position - restAt(startPage)
				const flick = Math.abs(velocity) > 0.35 ? -Math.sign(velocity) : 0
				const far = Math.abs(moved) > pitch / 2 ? -Math.sign(moved) : 0
				const next = canceled
					? startPage
					: clamp(startPage + (flick || far), 0, DAYS.length - 1)
				go(next, velocity)
			},
		})
	}

	const keydown = (event: KeyboardEvent) => {
		const step =
			event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
		if (!step) return
		event.preventDefault()
		const next = page() + step
		// At an end, a key nudges past it, so the edge still answers.
		if (next < 0 || next >= DAYS.length) {
			settle(page(), -step * 1.1)
		} else {
			go(next, 0)
		}
	}

	return (
		<div {...stylex.props(s.root)}>
			<div
				ref={viewport}
				{...stylex.props(s.view)}
				role="group"
				aria-roledescription="carousel"
				aria-label="Sicily itinerary"
				tabindex={0}
				data-dragging={dragging() ? '' : undefined}
				onPointerDown={down}
				onKeyDown={keydown}
			>
				<div ref={track} {...stylex.props(s.track)}>
					<For each={DAYS}>
						{(day, index) => (
							<article
								{...stylex.props(s.card)}
								style={{ width: `${card()}px` }}
								aria-roledescription="slide"
								aria-label={`${index() + 1} of ${DAYS.length}`}
								aria-hidden={index() !== page() ? 'true' : 'false'}
							>
								<span
									{...stylex.props(s.art, art[day.art])}
									aria-hidden="true"
								/>
								<span {...stylex.props(s.day)}>{day.day}</span>
								<span {...stylex.props(s.title)}>{day.title}</span>
								<span {...stylex.props(s.detail)}>{day.detail}</span>
							</article>
						)}
					</For>
				</div>
			</div>
			<div {...stylex.props(s.foot)}>
				<span {...stylex.props(s.dots)} aria-hidden="true">
					<For each={DAYS}>
						{(_day, index) => (
							<span
								{...stylex.props(s.dot)}
								data-on={index() === page() ? '' : undefined}
							/>
						)}
					</For>
				</span>
				<span aria-live="polite">
					{speed() === null
						? 'Drag past the last day'
						: `Let go at ${Math.abs(speed()!).toFixed(2)} px/ms`}
				</span>
			</div>
		</div>
	)
}
