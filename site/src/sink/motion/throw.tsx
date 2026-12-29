import { IconPin } from '@celados/glaze/icons'
import {
	brand,
	brandScale,
	colors,
	fixed,
	font,
	motion,
	typography,
} from '@celados/glaze/tokens.stylex'
import {
	infoScale,
	successScale,
} from '@celados/glaze/tokens/status-scales.stylex'
import * as stylex from '@stylexjs/stylex'
import { bindDrag, type MovePoint } from '@ui-sdk/core'
import { createVelocityTracker, projectDistance } from '@ui-sdk/core/gesture'
import { clamp } from '@ui-sdk/core/number'
import { createSignal, For, onCleanup } from 'solid-js'

import { runSpring } from './shared'

const PLACES: Record<string, { name: string; kind: string }> = {
	graca: { name: 'Miradouro da Graça', kind: 'Viewpoint · Lisbon' },
	market: { name: 'Time Out Market', kind: 'Food hall · Lisbon' },
	lello: { name: 'Livraria Lello', kind: 'Bookshop · Porto' },
}

const behind = ':is([data-depth]:not([data-depth="0"]) *)'

const s = stylex.create({
	deck: { position: 'relative', width: 196, height: 140 },
	// The card stands on the brand ground as paper: the scale's lightest step.
	place: {
		position: 'absolute',
		inset: 0,
		display: 'flex',
		flexDirection: 'column',
		justifyContent: 'flex-end',
		gap: 2,
		padding: 14,
		borderRadius: 18,
		backgroundColor: brandScale.step1,
		color: brandScale.step12,
		boxShadow: {
			default: `0 12px 30px -14px ${colors.scrim}`,
			':is([data-dragging])': `0 24px 40px -14px ${colors.scrim}`,
		},
		transform:
			'translateY(calc(var(--depth) * -10px)) scale(calc(1 - var(--depth) * 0.06))',
		transformOrigin: '50% 0',
		zIndex: {
			default: 3,
			':is([data-depth="1"])': 2,
			':is([data-depth="2"])': 1,
		},
		transitionProperty: 'transform, opacity',
		transitionDuration: motion.slowSpringDuration,
		transitionTimingFunction: motion.slowSpringEasing,
		cursor: { default: 'grab', ':is([data-dragging])': 'grabbing' },
		touchAction: 'none',
		userSelect: 'none',
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineStyle: 'solid',
		outlineColor: brand.focusRing,
		outlineOffset: 3,
	},
	face: {
		opacity: { default: null, [behind]: 0 },
		transitionProperty: 'opacity',
		transitionDuration: motion.moderateDuration,
	},
	map: {
		position: 'absolute',
		insetInline: 8,
		top: 8,
		display: 'grid',
		placeItems: 'center',
		height: 64,
		borderRadius: 12,
		backgroundImage: `linear-gradient(115deg, transparent 46%, ${fixed.white} 46%, ${fixed.white} 52%, transparent 52%), linear-gradient(20deg, transparent 60%, ${infoScale.step5} 60%)`,
		backgroundColor: successScale.step3,
		color: brandScale.step9,
	},
	name: {
		fontSize: typography.fontSize5,
		fontVariationSettings: font.semibold,
		lineHeight: 1.3,
	},
	kind: {
		fontSize: typography.fontSize3,
		lineHeight: 1.3,
		color: brandScale.step11,
	},
})

/** Throw the top card to skip it (velocity decides), or let go early and it springs back; Left or Right skips it too. */
export default function ThrowCard() {
	const [deck, setDeck] = createSignal(Object.keys(PLACES))
	const cards: Record<string, HTMLDivElement> = {}
	let pos: MovePoint = { x: 0, y: 0 }
	let cancel = () => {}
	let stop: (() => void) | undefined
	onCleanup(() => {
		cancel()
		stop?.()
	})
	const top = () => cards[deck()[0]!]

	const paint = (el: HTMLElement | undefined, point: MovePoint) => {
		pos = point
		if (!el) return
		el.style.translate = `${point.x}px ${point.y}px`
		el.style.rotate = `${point.x / 16}deg`
	}

	const fling = (direction: number, velocity: MovePoint) => {
		const el = top()
		const width = el?.parentElement?.clientWidth ?? 260
		const stage = el?.closest('article')?.clientWidth ?? 0
		const from = Math.abs(pos.x)
		const to = Math.max(width * 1.2, stage / 2 + width * 0.7)
		cancel()
		cancel = runSpring(
			pos,
			{ x: direction * to, y: pos.y + velocity.y * 80 },
			velocity,
			(point) => {
				paint(el, point)
				if (el) {
					const gone = (Math.abs(point.x) - from) / (to - from)
					el.style.opacity = String(clamp(1 - gone, 0, 1))
				}
			},
			() => {
				if (el) {
					el.style.translate = ''
					el.style.rotate = ''
					requestAnimationFrame(() => {
						el.style.opacity = ''
					})
				}
				pos = { x: 0, y: 0 }
				setDeck((current) => [...current.slice(1), current[0]!])
			},
			{ response: 0.42, damping: 1, tolerance: 12 },
		)
	}

	const down = (event: PointerEvent) => {
		if (event.button !== 0) return
		cancel()
		const el = event.currentTarget as HTMLDivElement
		const start = { x: event.clientX, y: event.clientY }
		const from = { ...pos }
		const tx = createVelocityTracker()
		const ty = createVelocityTracker()
		tx.add(event.timeStamp, from.x)
		ty.add(event.timeStamp, from.y)
		el.setAttribute('data-dragging', '')
		stop?.()
		stop = bindDrag(el, event, {
			cancelOnEscape: true,
			onMove: ({ x, y, event: move }) => {
				const next = { x: from.x + x - start.x, y: from.y + y - start.y }
				tx.add(move.timeStamp, next.x)
				ty.add(move.timeStamp, next.y)
				paint(el, next)
			},
			onEnd: (up, canceled) => {
				el.removeAttribute('data-dragging')
				const velocity = canceled
					? { x: 0, y: 0 }
					: { x: tx.velocity(up.timeStamp), y: ty.velocity(up.timeStamp) }
				const landing = pos.x + projectDistance(velocity.x, 0.994)
				const width = el.parentElement?.clientWidth ?? 260
				if (!canceled && Math.abs(landing) > width * 0.55) {
					fling(Math.sign(landing), velocity)
				} else {
					cancel = runSpring(pos, { x: 0, y: 0 }, velocity, (point) =>
						paint(el, point),
					)
				}
			},
		})
	}

	const key = (event: KeyboardEvent) => {
		if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
		event.preventDefault()
		const direction = event.key === 'ArrowLeft' ? -1 : 1
		fling(direction, { x: direction * 2, y: 0 })
	}

	return (
		<div {...stylex.attrs(s.deck)}>
			<For each={Object.keys(PLACES)}>
				{(id) => {
					const depth = () => deck().indexOf(id)
					return (
						<div
							{...stylex.attrs(s.place)}
							ref={(el) => (cards[id] = el)}
							data-depth={depth()}
							style={{ '--depth': String(depth()) }}
							tabindex={depth() === 0 ? 0 : -1}
							role={depth() === 0 ? 'button' : undefined}
							aria-hidden={depth() === 0 ? undefined : 'true'}
							aria-label={
								depth() === 0
									? `${PLACES[id]!.name}. Throw it, or press Left or Right to skip.`
									: undefined
							}
							onPointerDown={(event) => {
								if (deck()[0] === id) down(event)
							}}
							onKeyDown={(event) => {
								if (deck()[0] === id) key(event)
							}}
						>
							<span aria-hidden="true" {...stylex.attrs(s.face, s.map)}>
								<IconPin size={16} />
							</span>
							<span {...stylex.attrs(s.face, s.name)}>{PLACES[id]!.name}</span>
							<span {...stylex.attrs(s.face, s.kind)}>{PLACES[id]!.kind}</span>
						</div>
					)
				}}
			</For>
		</div>
	)
}
