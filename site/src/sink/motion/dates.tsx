import { IconGripVertical } from '@celados/glaze/icons'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import {
	brand,
	colors,
	font,
	shadows,
	shape,
	typography,
	motion,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import {
	bindDrag,
	bindDragPreview,
	createAutoScroll,
	type DragPreview,
} from '@ui-sdk/core'
import { createSignal, For, onCleanup, Show } from 'solid-js'

const DAYS = Array.from({ length: 14 }, (_, i) => {
	const date = 9 + i
	const weekday = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i % 7]
	return { id: `nov-${date}`, label: `${weekday} ${date}` }
})

const pop = stylex.keyframes({ from: { opacity: 0, scale: 0.85 } })

const s = stylex.create({
	dates: {
		display: 'grid',
		gridTemplateColumns: '1fr 112px',
		gap: 14,
		width: '100%',
		maxWidth: 262,
		height: 172,
	},
	side: {
		display: 'flex',
		flexDirection: 'column',
		justifyContent: 'center',
		gap: 8,
		minWidth: 0,
	},
	label: {
		fontSize: typography.fontSize3,
		fontVariationSettings: font.semibold,
		color: colors.mutedForeground,
	},
	chip: {
		display: 'flex',
		alignItems: 'flex-start',
		gap: 4,
		paddingBlock: 10,
		paddingInline: '6px 10px',
		borderWidth: 0,
		borderInlineStartWidth: 3,
		borderInlineStartStyle: 'solid',
		borderInlineStartColor: brand.accent,
		borderRadius: shape.container,
		backgroundColor: colors.card,
		color: colors.cardForeground,
		boxShadow: {
			default: shadows.shadow4,
			':is([data-drag-preview])': `0 16px 28px -10px ${colors.scrim}`,
		},
		textAlign: 'start',
		fontSize: typography.fontSize4,
		fontVariationSettings: font.semibold,
		lineHeight: 1.3,
		cursor: 'grab',
		touchAction: 'none',
		userSelect: 'none',
		opacity: { default: null, ':is([data-dragging])': 0.45 },
		rotate: { default: null, ':is([data-drag-preview])': '2deg' },
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineStyle: 'solid',
		outlineColor: brand.focusRing,
		outlineOffset: 2,
	},
	grip: { flex: 'none', marginTop: 1, color: colors.mutedForeground },
	small: {
		display: 'block',
		marginTop: 2,
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		fontVariationSettings: font.normal,
		lineHeight: 1.3,
		color: colors.mutedForeground,
	},
	// The days scroll in a ScrollArea, which draws the box.
	daysFrame: {
		borderRadius: shape.container,
		backgroundColor: colors.card,
		boxShadow: `0 0 0 1px ${colors.border}`,
	},
	daysViewport: { overscrollBehavior: 'contain' },
	days: { padding: 4 },
	day: {
		display: 'flex',
		flexDirection: 'column',
		gap: 2,
		paddingBlock: 4,
		paddingInline: 8,
		borderRadius: 7,
		backgroundColor: {
			default: null,
			':is([data-over])': `color-mix(in oklab, ${brand.accent} 16%, transparent)`,
		},
		transitionProperty: 'background-color',
		transitionDuration: motion.moderateDuration,
	},
	next: { marginTop: 2 },
	hit: {
		padding: 0,
		borderWidth: 0,
		borderRadius: 4,
		backgroundColor: 'transparent',
		textAlign: 'start',
		fontFamily: font.mono,
		fontSize: typography.fontSize3,
		lineHeight: 1.4,
		color: colors.mutedForeground,
		cursor: 'pointer',
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineStyle: 'solid',
		outlineColor: brand.focusRing,
		outlineOffset: 2,
	},
	event: {
		paddingBlock: 2,
		paddingInline: 6,
		borderRadius: 5,
		backgroundColor: brand.accent,
		color: brand.accentForeground,
		fontSize: typography.fontSize2,
		fontVariationSettings: font.semibold,
		lineHeight: 1.3,
		animationName: pop,
		animationDuration: motion.slowSpringDuration,
		animationTimingFunction: motion.slowSpringEasing,
	},
})

/** Drag the event onto a date; held near the list's edge, the list scrolls. A click on a date schedules it too. */
export default function DropOnDate() {
	const [day, setDay] = createSignal<string | null>(null)
	let list: HTMLDivElement | undefined
	let stop: (() => void) | undefined
	onCleanup(() => stop?.())

	const down = (event: PointerEvent) => {
		if (event.button !== 0) return
		const el = event.currentTarget as HTMLButtonElement
		let dragged: DragPreview | undefined
		let target: string | null = null
		let last = { x: event.clientX, y: event.clientY }
		const find = () => {
			const hit = document
				.elementFromPoint(last.x, last.y)
				?.closest<HTMLElement>('[data-day]')
			const next = hit && list?.contains(hit) ? hit.dataset.day! : null
			if (next === target) return
			list?.querySelector('[data-over]')?.removeAttribute('data-over')
			if (hit && next) hit.setAttribute('data-over', '')
			target = next
		}
		const scroll = createAutoScroll({
			edge: 32,
			speed: 8,
			ignore: () => dragged?.el,
			onScroll: find,
		})
		const clear = () => {
			scroll.stop()
			dragged?.remove()
			dragged = undefined
			el.removeAttribute('data-dragging')
			list?.querySelector('[data-over]')?.removeAttribute('data-over')
		}
		stop?.()
		const end = bindDrag(el, event, {
			threshold: 4,
			cancelOnEscape: true,
			onStart: () => {
				dragged = bindDragPreview(el, last)
				el.setAttribute('data-dragging', '')
			},
			onMove: ({ x, y }) => {
				if (!dragged) return
				last = { x, y }
				dragged.move(x, y)
				scroll.update(x, y)
				find()
			},
			onEnd: (_event, canceled) => {
				if (dragged && target && !canceled) setDay(target)
				clear()
			},
		})
		stop = () => {
			end()
			clear()
		}
	}

	return (
		<div {...stylex.props(s.dates)}>
			<div {...stylex.props(s.side)}>
				<span {...stylex.props(s.label)}>Unscheduled</span>
				<button
					type="button"
					{...stylex.props(s.chip)}
					onPointerDown={down}
					aria-label="Studio walkthrough, drag onto a date"
				>
					<IconGripVertical
						size={14}
						aria-hidden="true"
						{...stylex.props(s.grip)}
					/>
					<span>
						Studio walkthrough
						<small {...stylex.props(s.small)}>1 h · Room 2</small>
					</span>
				</button>
			</div>
			<ScrollArea styles={s.daysFrame}>
				<ScrollAreaViewport styles={s.daysViewport}>
					<ScrollAreaContent>
						<div
							ref={(el) => (list = el)}
							{...stylex.props(s.days)}
							role="list"
							aria-label="November"
						>
							<For each={DAYS}>
								{(item, index) => (
									<div
										role="listitem"
										data-day={item.id}
										{...stylex.props(s.day, index() > 0 && s.next)}
									>
										<button
											type="button"
											{...stylex.props(s.hit)}
											onClick={() => setDay(item.id)}
											aria-label={`Schedule on ${item.label}`}
										>
											{item.label}
										</button>
										<Show when={day() === item.id}>
											<span {...stylex.props(s.event)}>Walkthrough</span>
										</Show>
									</div>
								)}
							</For>
						</div>
					</ScrollAreaContent>
				</ScrollAreaViewport>
				<ScrollAreaScrollbar />
			</ScrollArea>
		</div>
	)
}
