import { animate, type AnimationPlaybackControlsWithThen } from 'motion'

import { sliderGlideSpring, buttonSpring, easeOut } from '../../shared/presets'
const SURFACE_INSET = 16,
	RAIL_HEIGHT = 80,
	TAB_HEIGHT = 56,
	LIQUID_JOIN = 24,
	PANEL_RADIUS = 28,
	TAB_RADIUS = 24
function liquidTabPath(
	tabLeft: number,
	surfaceWidth: number,
	tabWidth: number,
) {
	const panelLeft = SURFACE_INSET
	const panelRight = surfaceWidth - SURFACE_INSET
	const left = Math.max(panelLeft, Math.min(panelRight - tabWidth, tabLeft))
	const right = left + tabWidth
	const top = RAIL_HEIGHT - TAB_HEIGHT
	const bottom = RAIL_HEIGHT
	const leftJoin = Math.max(panelLeft, left - LIQUID_JOIN)
	const rightJoin = Math.min(panelRight, right + LIQUID_JOIN)
	const leftDepth = Math.min(LIQUID_JOIN, left - leftJoin)
	const rightDepth = Math.min(LIQUID_JOIN, rightJoin - right)
	const leftControl = leftDepth * 0.55
	const rightControl = rightDepth * 0.55
	const leftPanelRadius = Math.min(PANEL_RADIUS, leftJoin - panelLeft)
	const rightPanelRadius = Math.min(PANEL_RADIUS, panelRight - rightJoin)

	return [
		`M${panelLeft} ${bottom + PANEL_RADIUS}`,
		`V${bottom + leftPanelRadius}`,
		`Q${panelLeft} ${bottom} ${panelLeft + leftPanelRadius} ${bottom}`,
		`H${leftJoin}`,
		`C${leftJoin + leftControl} ${bottom} ${left} ${bottom - leftDepth + leftControl} ${left} ${bottom - leftDepth}`,
		`V${top + TAB_RADIUS}`,
		`Q${left} ${top} ${left + TAB_RADIUS} ${top}`,
		`H${right - TAB_RADIUS}`,
		`Q${right} ${top} ${right} ${top + TAB_RADIUS}`,
		`V${bottom - rightDepth}`,
		`C${right} ${bottom - rightDepth + rightControl} ${rightJoin - rightControl} ${bottom} ${rightJoin} ${bottom}`,
		`H${panelRight - rightPanelRadius}`,
		`Q${panelRight} ${bottom} ${panelRight} ${bottom + rightPanelRadius}`,
		`V${bottom + PANEL_RADIUS}`,
		'Z',
	].join(' ')
}

export type MorphingTabsState = {
	ids: string[]
	active: string | null
	disabled: string[]
	onOrderChange: (ids: string[]) => void
}
export function attachMorphingTabs(
	root: HTMLElement,
	options: {
		state: () => MorphingTabsState
		onController: (controller: { sync: () => void }) => void
	},
) {
	const reduce = matchMedia('(prefers-reduced-motion: reduce)'),
		positions = new Map<string, number>(),
		animations = new Map<string, AnimationPlaybackControlsWithThen>()
	const rail = root.querySelector<HTMLElement>('[data-morph-rail]')!,
		path = root.querySelector<SVGPathElement>('[data-morph-path]')!
	let width = 0,
		tabWidth = 0,
		gap = 0,
		previous: string | null = null,
		disposed = false,
		blockClick = false,
		panelSnapshot: HTMLElement | undefined
	const outgoing = new Set<HTMLElement>()
	let surfaceLeft = 16,
		surfaceAnimation: AnimationPlaybackControlsWithThen | undefined,
		surfaceSelecting = false
	let drag:
		| {
				id: string
				pointer: number
				origin: number
				start: number
				index: number
				target: number
				left: number
				moved: boolean
				finishing: boolean
				ids: string[]
				host: HTMLElement
		  }
		| undefined
	const slots = (ids: string[]) =>
		ids.map((_, index) => 16 + index * (tabWidth + gap))
	const draw = () => {
		const active = options.state().active
		path.setAttribute('d', liquidTabPath(surfaceLeft, width, tabWidth))
		path.style.visibility = active ? 'visible' : 'hidden'
		path.ownerSVGElement!.style.zIndex =
			drag?.moved && drag.id === active ? '19' : '0'
	}
	const setPosition = (id: string, left: number) => {
		positions.set(id, left)
		if (id === options.state().active && !surfaceSelecting) surfaceLeft = left
		const node = Array.from(
			rail.querySelectorAll<HTMLElement>('[data-morph-tab]'),
		).find((item) => item.dataset.morphTab === id)
		if (node) node.style.transform = `translateX(${left}px)`
		draw()
	}
	const move = (ids: string[], from: number, to: number) => {
		const next = [...ids],
			item = next.splice(from, 1)[0]
		if (item) next.splice(to, 0, item)
		return next
	}
	const layout = (immediate = false) => {
		const state = options.state(),
			ids = drag?.moved ? move(drag.ids, drag.index, drag.target) : state.ids,
			lefts = slots(ids)
		for (const [index, id] of ids.entries()) {
			const node = Array.from(
				rail.querySelectorAll<HTMLElement>('[data-morph-tab]'),
			).find((item) => item.dataset.morphTab === id)
			if (!node) continue
			node.style.width = `${tabWidth}px`
			node.style.zIndex = drag?.moved && drag.id === id ? '20' : '1'
			const backdrop = node.querySelector<HTMLElement>('[data-morph-inactive]')
			if (backdrop)
				backdrop.dataset.dragging =
					drag?.moved && drag.id === id ? 'true' : 'false'
			// The source close affordance uses a 1.5px Lucide stroke.
			node
				.querySelector('[data-morph-close] svg > g')
				?.setAttribute('stroke-width', '1.5')
			if (drag?.moved && drag.id === id && !drag.finishing) {
				animations.get(id)?.stop()
				setPosition(id, drag.left)
				continue
			}
			const target = lefts[index]!,
				from = positions.get(id) ?? target
			animations.get(id)?.stop()
			if (immediate || reduce.matches) setPosition(id, target)
			else
				animations.set(
					id,
					animate(from, target, {
						...sliderGlideSpring,
						onUpdate: (next) => setPosition(id, next),
					}),
				)
		}
		draw()
	}
	const sync = () => {
		const state = options.state(),
			count = state.ids.length
		const measured = root.clientWidth,
			desired = Number.parseFloat(getComputedStyle(rail).columnGap) || 12,
			inner = Math.max(0, measured - 32)
		width = measured
		gap =
			count <= 1
				? 0
				: inner / count >= 96
					? Math.min(
							desired,
							Math.max(0, Math.floor((inner - 96 * count) / (count - 1))),
						)
					: 0
		tabWidth = count
			? Math.min(
					176,
					Math.max(
						0,
						Math.floor((inner - gap * Math.max(0, count - 1)) / count),
					),
				)
			: 0
		if (previous !== state.active) surfaceSelecting = true
		layout(!positions.size)
		if (previous !== state.active) {
			surfaceAnimation?.stop()
			surfaceSelecting = true
			const target = state.active ? (positions.get(state.active) ?? 16) : 16
			if (previous === null || reduce.matches) {
				surfaceLeft = target
				surfaceSelecting = false
				draw()
			} else {
				const animation = animate(surfaceLeft, target, {
					...sliderGlideSpring,
					onUpdate: (value) => {
						surfaceLeft = value
						draw()
					},
				})
				surfaceAnimation = animation
				void animation.then(() => {
					if (surfaceAnimation === animation) surfaceSelecting = false
				})
			}
			if (panelSnapshot) {
				const old = panelSnapshot
				old.removeAttribute('id')
				old.removeAttribute('data-morph-panel')
				old.removeAttribute('role')
				old.removeAttribute('aria-labelledby')
				old.setAttribute('aria-hidden', 'true')
				old.inert = true
				old.hidden = false
				Object.assign(old.style, {
					position: 'absolute',
					inset: '0',
					pointerEvents: 'none',
				})
				root.querySelector('[data-morph-content]')!.appendChild(old)
				outgoing.add(old)
				const exit = animate(
					old,
					{
						opacity: 0,
						y: reduce.matches ? 0 : -5,
						filter: reduce.matches ? 'blur(0px)' : 'blur(5px)',
					},
					{ duration: reduce.matches ? 0.08 : 0.12, ease: easeOut },
				)
				animations.set(`exit-${previous}`, exit)
				void exit.then(() => {
					old.remove()
					outgoing.delete(old)
				})
			}
			for (const panel of root.querySelectorAll<HTMLElement>(
				'[data-morph-panel]',
			))
				if (panel.dataset.morphPanel === state.active) {
					panelSnapshot = panel.cloneNode(true) as HTMLElement
					panelSnapshot.removeAttribute('style')
					animations.get('panel')?.stop()
					animations.set(
						'panel',
						animate(
							panel,
							{
								opacity: [0, 1],
								y: reduce.matches ? 0 : [8, 0],
								filter: reduce.matches
									? 'blur(0px)'
									: ['blur(6px)', 'blur(0px)'],
							},
							reduce.matches
								? { duration: 0.12 }
								: { type: 'spring', ...buttonSpring },
						),
					)
				}
			previous = state.active
		}
	}
	const down = (event: PointerEvent) => {
		if (
			event.button !== 0 ||
			drag ||
			!(event.target instanceof Element) ||
			event.target.closest('[data-morph-close]')
		)
			return
		const host = event.target.closest<HTMLElement>('[data-morph-tab]')
		if (!host || !root.contains(host)) return
		const id = host.dataset.morphTab!,
			state = options.state()
		if (state.disabled.includes(id)) return
		const index = state.ids.indexOf(id)
		drag = {
			id,
			pointer: event.pointerId,
			origin: event.clientX,
			start: slots(state.ids)[index]!,
			index,
			target: index,
			left: slots(state.ids)[index]!,
			moved: false,
			finishing: false,
			ids: [...state.ids],
			host,
		}
	}
	const pointerMove = (event: PointerEvent) => {
		if (!drag || drag.finishing || event.pointerId !== drag.pointer) return
		const dx = event.clientX - drag.origin
		if (!drag.moved && Math.abs(dx) < 5) return
		if (!drag.moved) {
			surfaceAnimation?.stop()
			surfaceSelecting = false
			drag.moved = true
			blockClick = true
			try {
				drag.host.setPointerCapture(event.pointerId)
			} catch {
				/* Global pointer listeners finish gestures if a browser declines capture. */
			}
		}
		const lefts = slots(drag.ids)
		drag.left = Math.max(
			lefts[0] ?? 16,
			Math.min(lefts.at(-1) ?? 16, drag.start + dx),
		)
		while (
			drag.target < lefts.length - 1 &&
			drag.left + tabWidth / 2 >= lefts[drag.target + 1]!
		)
			drag.target++
		while (
			drag.target > 0 &&
			drag.left <= lefts[drag.target - 1]! + tabWidth / 2
		)
			drag.target--
		layout()
	}
	const finish = (event: PointerEvent) => {
		if (!drag || event.pointerId !== drag.pointer || drag.finishing) return
		if (!drag.moved) {
			drag = undefined
			return
		}
		drag.finishing = true
		const current = drag
		layout()
		const settling = current.ids.flatMap(
			(id) => animations.get(id)?.then(() => {}) ?? [],
		)
		void Promise.all(settling).then(() => {
			if (disposed || drag !== current) return
			const ids = move(current.ids, current.index, current.target)
			drag = undefined
			blockClick = false
			if (current.index !== current.target) options.state().onOrderChange(ids)
			sync()
		})
	}
	const click = (event: MouseEvent) => {
		if (
			blockClick &&
			event.target instanceof Element &&
			!event.target.closest('[data-morph-close]') &&
			event.target.closest<HTMLElement>('[data-morph-tab]')?.dataset
				.morphTab === drag?.id
		) {
			event.preventDefault()
			event.stopImmediatePropagation()
			blockClick = false
		}
	}
	const lost = (event: PointerEvent) => {
		if (drag && event.target === drag.host) finish(event)
	}
	const preference = () => {
		surfaceAnimation?.stop()
		surfaceAnimation = undefined
		surfaceSelecting = false
		animations.forEach((animation) => animation.stop())
		animations.clear()
		outgoing.forEach((node) => node.remove())
		outgoing.clear()
		// Stopped spring promises do not resolve, so commit an already-finished drag here.
		if (drag?.finishing) {
			const current = drag
			drag = undefined
			blockClick = false
			if (current.index !== current.target)
				options
					.state()
					.onOrderChange(move(current.ids, current.index, current.target))
		}
		sync()
		for (const panel of root.querySelectorAll<HTMLElement>(
			'[data-morph-panel]',
		))
			animations.set(
				`policy-${panel.dataset.morphPanel}`,
				animate(
					panel,
					{ opacity: 1, y: 0, filter: 'blur(0px)' },
					{ duration: 0 },
				),
			)
		const active = options.state().active
		surfaceLeft = active ? (positions.get(active) ?? 16) : 16
		draw()
	}
	root.addEventListener('pointerdown', down)
	root.addEventListener('click', click, true)
	root.addEventListener('lostpointercapture', lost)
	window.addEventListener('pointermove', pointerMove)
	window.addEventListener('pointerup', finish)
	window.addEventListener('pointercancel', finish)
	const resize = new ResizeObserver(sync)
	resize.observe(root)
	options.onController({ sync })
	reduce.addEventListener('change', preference)
	sync()
	return () => {
		disposed = true
		drag = undefined
		surfaceAnimation?.stop()
		outgoing.forEach((node) => node.remove())
		resize.disconnect()
		animations.forEach((animation) => animation.stop())
		root.removeEventListener('pointerdown', down)
		root.removeEventListener('click', click, true)
		root.removeEventListener('lostpointercapture', lost)
		window.removeEventListener('pointermove', pointerMove)
		window.removeEventListener('pointerup', finish)
		window.removeEventListener('pointercancel', finish)
		reduce.removeEventListener('change', preference)
	}
}
