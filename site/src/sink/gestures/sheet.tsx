import { IconCoffee, IconStarFilled } from '@celados/glaze/icons'
import {
	brand,
	colors,
	font,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import { success, warning } from '@celados/glaze/tokens/status.stylex'
import * as stylex from '@stylexjs/stylex'
import { bindDrag } from '@ui-sdk/core'
import { sheetPhysics } from '@ui-sdk/core/drawer'
import {
	createVelocityTracker,
	projectDistance,
	rubberBand,
	solveSpring,
} from '@ui-sdk/core/gesture'
import { clamp } from '@ui-sdk/core/number'
import { createSignal, createUniqueId, For, onSettled } from 'solid-js'

const SNAPS = ['Peek', 'Half', 'Full']
const CAFES = [
	{ name: 'Café Lumen', rating: '4.8', far: '2 min' },
	{ name: 'Fábrica Coffee', rating: '4.7', far: '5 min' },
	{ name: 'Copenhagen Coffee Lab', rating: '4.6', far: '7 min' },
	{ name: 'Hello, Kristof', rating: '4.6', far: '9 min' },
	{ name: 'Dear Breakfast', rating: '4.5', far: '11 min' },
	{ name: 'Comoba', rating: '4.5', far: '12 min' },
	{ name: 'Café Janis', rating: '4.4', far: '14 min' },
	{ name: 'Heim Café', rating: '4.4', far: '15 min' },
]
const FILTERS = ['Open now', 'Wi-Fi', 'Outdoor seats', 'Oat milk']
const PINS = [
	{ top: '22%', left: '52%' },
	{ top: '38%', left: '22%' },
	{ top: '46%', left: '70%' },
	{ top: '12%', left: '76%' },
	{ top: '56%', left: '40%' },
]
/** How far the sheet runs below the frame, so an overshoot never shows a gap. */
const BLEED = 40
const physics = sheetPhysics.ios

const reduced = () =>
	typeof window !== 'undefined' &&
	window.matchMedia('(prefers-reduced-motion: reduce)').matches

function stopsFor(height: number) {
	return [64, Math.round(height * 0.5), height - 10]
}

function nearestStop(stops: number[], at: number) {
	let best = 0
	for (let index = 1; index < stops.length; index++) {
		if (Math.abs(stops[index] - at) < Math.abs(stops[best] - at)) {
			best = index
		}
	}
	return best
}

function releaseStop(stops: number[], shown: number, velocity: number) {
	if (Math.abs(velocity) < physics.minFlingVelocity) {
		return nearestStop(stops, shown)
	}
	const landing = nearestStop(
		stops,
		shown + projectDistance(velocity, physics.projectionRate),
	)
	const ahead =
		velocity > 0
			? stops.findIndex((stop) => stop > shown + 1)
			: stops.findLastIndex((stop) => stop < shown - 1)
	if (ahead === -1) {
		return landing
	}
	return velocity > 0 ? Math.max(landing, ahead) : Math.min(landing, ahead)
}

const s = stylex.create({
	map: {
		position: 'relative',
		alignSelf: 'stretch',
		justifySelf: 'stretch',
		overflow: 'hidden',
		borderRadius: shape.panel,
		backgroundColor: colors.muted,
		boxShadow: `inset 0 0 0 1px ${colors.border}`,
		isolation: 'isolate',
	},
	ground: { position: 'absolute', inset: 0 },
	road: {
		position: 'absolute',
		backgroundColor: colors.card,
		boxShadow: `0 0 0 1px ${colors.border}`,
	},
	roadA: { insetInline: '-10%', top: '30%', height: 12, rotate: '-12deg' },
	roadB: { insetBlock: '-10%', left: '58%', width: 10, rotate: '8deg' },
	roadC: { insetInline: '-10%', top: '62%', height: 8, rotate: '18deg' },
	park: {
		position: 'absolute',
		top: '8%',
		left: '8%',
		width: '34%',
		height: '16%',
		borderRadius: shape.panel,
		backgroundColor: success.soft,
	},
	pin: {
		position: 'absolute',
		display: 'grid',
		placeItems: 'center',
		width: 22,
		height: 22,
		boxSizing: 'border-box',
		borderWidth: 2,
		borderStyle: 'solid',
		borderColor: colors.card,
		borderRadius: shape.round,
		backgroundColor: brand.accent,
		color: brand.accentForeground,
		boxShadow: `0 2px 4px ${colors.scrim}`,
	},
	scrim: {
		position: 'absolute',
		inset: 0,
		backgroundColor: colors.overlayInk,
		opacity: 'calc(max(var(--sheet-progress, 0) - 0.5, 0) * 0.5)',
		pointerEvents: 'none',
	},
	sheet: {
		position: 'absolute',
		insetInline: 0,
		bottom: -40,
		height: 'calc(100% - 10px + 40px)',
		borderStartStartRadius: shape.panel,
		borderStartEndRadius: shape.panel,
		backgroundColor: colors.card,
		color: colors.cardForeground,
		boxShadow: `0 -1px 0 ${colors.border}, 0 -6px 16px -10px ${colors.scrim}`,
		translate: '0 calc(100% - 64px - 40px)',
		touchAction: 'none',
		userSelect: 'none',
		cursor: { default: 'grab', ':is([data-dragging])': 'grabbing' },
		willChange: 'translate',
	},
	handle: {
		display: 'block',
		width: '100%',
		height: 18,
		padding: 0,
		borderWidth: 0,
		backgroundColor: 'transparent',
		cursor: 'inherit',
		outline: 'none',
	},
	grip: {
		display: 'block',
		width: 36,
		height: 5,
		marginInline: 'auto',
		borderRadius: shape.round,
		backgroundColor: colors.tint,
		outlineStyle: 'solid',
		outlineWidth: { default: 0, ':is(:focus-visible *)': 2 },
		outlineColor: brand.focusRing,
		outlineOffset: 3,
	},
	head: { display: 'grid', paddingBlock: '0 10px', paddingInline: 16 },
	title: {
		fontSize: typography.fontSize6,
		fontVariationSettings: font.semibold,
	},
	sub: { fontSize: typography.fontSize3, color: colors.mutedForeground },
	filters: {
		display: 'flex',
		gap: 6,
		paddingBlock: '0 10px',
		paddingInline: 16,
		overflow: 'hidden',
	},
	filter: {
		flex: 'none',
		paddingBlock: 4,
		paddingInline: 10,
		borderRadius: shape.round,
		backgroundColor: colors.muted,
		color: colors.mutedForeground,
		fontSize: typography.fontSize3,
		fontVariationSettings: font.semibold,
	},
	list: { margin: 0, paddingBlock: 0, paddingInline: 8, listStyle: 'none' },
	row: {
		display: 'flex',
		alignItems: 'center',
		gap: 10,
		height: 46,
		paddingInline: 8,
		borderTopWidth: 1,
		borderTopStyle: 'solid',
		borderTopColor: colors.border,
		fontSize: typography.fontSize4,
	},
	cup: {
		display: 'grid',
		placeItems: 'center',
		flex: 'none',
		width: 28,
		height: 28,
		borderRadius: shape.button,
		backgroundColor: `color-mix(in oklab, ${brand.accent} 14%, transparent)`,
		color: brand.accent,
	},
	name: {
		flex: 1,
		minWidth: 0,
		overflow: 'hidden',
		fontVariationSettings: font.semibold,
		whiteSpace: 'nowrap',
		textOverflow: 'ellipsis',
	},
	rating: {
		display: 'inline-flex',
		alignItems: 'center',
		gap: 3,
		color: colors.mutedForeground,
		fontSize: typography.fontSize3,
	},
	star: { color: warning.primary },
	far: {
		width: 44,
		textAlign: 'end',
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		color: colors.mutedForeground,
	},
	srOnly: {
		position: 'absolute',
		width: 1,
		height: 1,
		overflow: 'hidden',
		clipPath: 'inset(50%)',
		whiteSpace: 'nowrap',
	},
})

/** A map with a results sheet: drag it between three heights, or flick past one. */
export default function MapSheet() {
	let frame: HTMLDivElement | undefined
	let sheet: HTMLDivElement | undefined
	// The sheet's animation runs outside Solid: these are written per frame.
	let shown = 0
	let stops = [0, 0, 0]
	let snapIndex = 0
	let cancel = () => {}
	let stopDrag: (() => void) | undefined
	const heightId = createUniqueId()
	const [snap, setSnap] = createSignal(0)

	const paint = (height: number) => {
		shown = height
		if (!sheet) return
		const [low, , high] = stops
		sheet.style.translate = `0 ${high - height}px`
		frame?.style.setProperty(
			'--sheet-progress',
			String(clamp((height - low) / (high - low), 0, 1)),
		)
	}

	const settle = (index: number, velocity = 0) => {
		cancel()
		snapIndex = index
		setSnap(index)
		const to = stops[index]
		if (reduced()) {
			paint(to)
			return
		}
		const damping =
			Math.abs(velocity) >= physics.minFlingVelocity
				? physics.momentumDampingRatio
				: physics.dampingRatio
		const spring = solveSpring(physics.response, damping, shown - to, velocity)
		const start = performance.now()
		let frameId = 0
		const tick = (now: number) => {
			const offset = spring.position(now - start)
			if (
				Math.abs(offset) < 0.5 &&
				Math.abs(spring.velocity(now - start)) < 0.01
			) {
				paint(to)
				return
			}
			paint(to + offset)
			frameId = requestAnimationFrame(tick)
		}
		frameId = requestAnimationFrame(tick)
		cancel = () => cancelAnimationFrame(frameId)
	}

	onSettled(() => {
		if (!frame || !sheet) return
		const el = frame
		const panel = sheet
		const observer = new ResizeObserver(() => {
			stops = stopsFor(el.clientHeight)
			panel.style.height = `${stops[2] + BLEED}px`
			cancel()
			paint(stops[snapIndex])
		})
		observer.observe(el)
		return () => {
			observer.disconnect()
			cancel()
			stopDrag?.()
		}
	})

	const down = (event: PointerEvent & { currentTarget: HTMLDivElement }) => {
		if (event.button !== 0) return
		cancel()
		const el = event.currentTarget
		const startY = event.clientY
		const from = shown
		const tracker = createVelocityTracker()
		tracker.add(event.timeStamp, from)
		const [low, , high] = stops
		const stretch = physics.rubberBandDimension ?? high
		const band = (raw: number) =>
			raw > high
				? high + rubberBand(raw - high, stretch, physics.rubberBand)
				: raw < low
					? low - rubberBand(low - raw, stretch, physics.rubberBand)
					: raw
		stopDrag?.()
		stopDrag = bindDrag(el, event, {
			threshold:
				event.pointerType === 'mouse' ? physics.mouseSlop : physics.touchSlop,
			cancelOnEscape: true,
			onStart: () => el.setAttribute('data-dragging', ''),
			onMove: ({ y, event: move }) => {
				const raw = from + startY - y
				tracker.add(move.timeStamp, raw)
				paint(band(raw))
			},
			onEnd: (up, canceled) => {
				el.removeAttribute('data-dragging')
				if (canceled) {
					settle(snapIndex)
					return
				}
				const velocity = tracker.velocity(up.timeStamp)
				settle(releaseStop(stops, shown, velocity), velocity)
			},
		})
	}

	const key = (event: KeyboardEvent) => {
		const last = SNAPS.length - 1
		const next = (
			{
				ArrowUp: Math.min(snapIndex + 1, last),
				ArrowDown: Math.max(snapIndex - 1, 0),
				Home: 0,
				End: last,
			} as Record<string, number>
		)[event.key]
		if (next === undefined) return
		event.preventDefault()
		settle(next)
	}

	return (
		<div ref={frame} {...stylex.props(s.map)}>
			<div aria-hidden="true" {...stylex.props(s.ground)}>
				<span {...stylex.props(s.road, s.roadA)} />
				<span {...stylex.props(s.road, s.roadB)} />
				<span {...stylex.props(s.road, s.roadC)} />
				<span {...stylex.props(s.park)} />
				<For each={PINS}>
					{(pin) => (
						<span
							{...stylex.props(s.pin)}
							style={{ top: pin.top, left: pin.left }}
						>
							<IconCoffee size={11} />
						</span>
					)}
				</For>
			</div>
			<span aria-hidden="true" {...stylex.props(s.scrim)} />
			<div ref={sheet} onPointerDown={down} {...stylex.props(s.sheet)}>
				<button
					type="button"
					aria-label="Resize results"
					aria-describedby={heightId}
					onClick={() => settle((snapIndex + 1) % SNAPS.length)}
					onKeyDown={key}
					{...stylex.props(s.handle)}
				>
					<span {...stylex.props(s.grip)} />
				</button>
				<span id={heightId} aria-live="polite" {...stylex.props(s.srOnly)}>
					{SNAPS[snap()]} height
				</span>
				<div {...stylex.props(s.head)}>
					<span {...stylex.props(s.title)}>Coffee nearby</span>
					<span {...stylex.props(s.sub)}>8 open now · walking</span>
				</div>
				<div {...stylex.props(s.filters)}>
					<For each={FILTERS}>
						{(filter) => <span {...stylex.props(s.filter)}>{filter}</span>}
					</For>
				</div>
				<ul {...stylex.props(s.list)}>
					<For each={CAFES}>
						{(cafe) => (
							<li {...stylex.props(s.row)}>
								<span aria-hidden="true" {...stylex.props(s.cup)}>
									<IconCoffee size={14} />
								</span>
								<span {...stylex.props(s.name)}>{cafe.name}</span>
								<span {...stylex.props(s.rating)}>
									<IconStarFilled
										size={10}
										aria-hidden="true"
										{...stylex.props(s.star)}
									/>
									{cafe.rating}
								</span>
								<span {...stylex.props(s.far)}>{cafe.far}</span>
							</li>
						)}
					</For>
				</ul>
			</div>
		</div>
	)
}
