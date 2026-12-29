import { animate, motionValue } from 'motion'

import { easeOut } from '../../shared/presets'
// beUI bouncy-accordion.tsx uses layout="position" rows and layout="size" content.
// The rows are UI SDK AccordionItems (`data-open` on the open one) whose panels
// stay mounted (`keepMounted`): UI SDK hides a closed panel, this sizes and
// springs the open one, the gaps and the corners.
export function attachBouncyAccordion(root: HTMLElement) {
	const reduced = matchMedia('(prefers-reduced-motion: reduce)')
	const animations = new Set<ReturnType<typeof animate>>()
	const subscriptions = new Set<() => void>()
	const observed = new Set<HTMLElement>()
	let signature = ''
	let previousRows: HTMLElement[] = []
	const stop = () => {
		animations.forEach((a) => a.stop())
		animations.clear()
		subscriptions.forEach((off) => off())
		subscriptions.clear()
	}
	const update = () => {
		const rows = Array.from(
			root.querySelectorAll<HTMLElement>('[data-bouncy-row]'),
		)
		for (const row of rows) {
			const inner = row.querySelector<HTMLElement>('[data-bouncy-inner]')!
			if (!observed.has(inner)) {
				resize.observe(inner)
				observed.add(inner)
			}
		}
		for (const inner of observed)
			if (!root.contains(inner)) {
				resize.unobserve(inner)
				observed.delete(inner)
			}
		const index = rows.findIndex((row) => row.hasAttribute('data-open'))
		const parts = rows.map((row, i) => {
			const content = row.querySelector<HTMLElement>('[data-bouncy-content]')!,
				inner = row.querySelector<HTMLElement>('[data-bouncy-inner]')!,
				chevron = row.querySelector<HTMLElement>('[data-bouncy-chevron]')!
			return {
				row,
				content,
				inner,
				chevron,
				open: i === index,
				height:
					i === index && row.dataset.hasDescription === 'true'
						? inner.offsetHeight
						: 0,
				top: row.getBoundingClientRect().top,
				shownHeight: content.getBoundingClientRect().height,
			}
		})
		const next = JSON.stringify([
			index,
			reduced.matches,
			parts.map((p) => p.height),
		])
		if (
			signature === next &&
			rows.length === previousRows.length &&
			rows.every((row, i) => row === previousRows[i])
		)
			return
		previousRows = rows
		const instant = !signature || reduced.matches
		signature = next
		stop()
		for (const [i, p] of parts.entries()) {
			p.row.style.transform = 'none'
			p.row.style.marginTop =
				i > 0 && (p.open || index === i - 1) ? '12px' : '0px'
			// Closing layout="size" regions become zero-height immediately; the displaced rows project back independently.
			p.content.style.height = `${p.height}px`
			p.content.style.transformOrigin = '0 0'
			p.content.style.transform = 'none'
		}
		for (const [i, p] of parts.entries()) {
			const delta = instant ? 0 : p.top - p.row.getBoundingClientRect().top
			const y = motionValue(delta),
				scale = motionValue(instant || !p.height ? 1 : p.shownHeight / p.height)
			const paint = () => {
				p.row.style.transform = y.get() ? `translateY(${y.get()}px)` : 'none'
				p.content.style.transform = p.height
					? `translateY(${-y.get()}px) scaleY(${scale.get()})`
					: 'none'
			}
			subscriptions.add(y.on('change', paint))
			subscriptions.add(scale.on('change', paint))
			paint()
			animations.add(
				animate(y, 0, {
					type: 'spring',
					duration: instant ? 0 : 0.55,
					bounce: 0.38,
				}),
			)
			if (p.height)
				animations.add(
					animate(scale, 1, {
						type: 'spring',
						duration: instant ? 0 : 0.58,
						bounce: 0.32,
					}),
				)
			const top = p.open || i === 0 || index === i - 1 ? 28 : 0,
				bottom = p.open || i === parts.length - 1 || index === i + 1 ? 28 : 0
			animations.add(
				animate(
					p.row,
					{
						borderTopLeftRadius: `${top}px`,
						borderTopRightRadius: `${top}px`,
						borderBottomLeftRadius: `${bottom}px`,
						borderBottomRightRadius: `${bottom}px`,
					},
					{ type: 'spring', duration: instant ? 0 : 0.55, bounce: 0.38 },
				),
			)
			animations.add(
				animate(
					p.inner,
					{ opacity: p.open ? 1 : 0 },
					{ duration: instant ? 0 : 0.18, ease: easeOut },
				),
			)
			animations.add(
				animate(
					p.chevron,
					{ rotate: p.open ? 180 : 0 },
					{ type: 'spring', duration: instant ? 0 : 0.42, bounce: 0.28 },
				),
			)
		}
	}
	const mutation = new MutationObserver(update)
	mutation.observe(root, {
		attributes: true,
		subtree: true,
		childList: true,
		characterData: true,
		attributeFilter: ['data-open', 'hidden', 'data-has-description'],
	})
	const resize = new ResizeObserver(update)
	update()
	reduced.addEventListener('change', update)
	return () => {
		mutation.disconnect()
		resize.disconnect()
		reduced.removeEventListener('change', update)
		stop()
	}
}
