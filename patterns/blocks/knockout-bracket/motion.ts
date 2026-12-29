import {
	animate,
	springValue,
	styleEffect,
	type AnimationPlaybackControls,
} from 'motion'

import { easeOut } from '../../shared/presets'
const reflow = { stiffness: 260, damping: 32, mass: 0.9 } as const
/** Layout is source-computed; DOM springs only interpolate shared targets. */
export function attachKnockoutBracket(root: HTMLElement) {
	const reduced = matchMedia('(prefers-reduced-motion: reduce)')
	type RecordState = {
		values: Record<string, ReturnType<typeof springValue<number>>>
		targets: Record<string, number>
		stop: () => void
		opacity?: AnimationPlaybackControls
		lastOpacity?: number
	}
	const records = new Map<HTMLElement, RecordState>()
	const update = () => {
		const nodes = new Set(
			root.querySelectorAll<HTMLElement>('[data-bracket-motion]'),
		)
		for (const [element, record] of records)
			if (!nodes.has(element)) {
				record.stop()
				Object.values(record.values).forEach((value) => value.destroy())
				record.opacity?.stop()
				records.delete(element)
			}
		for (const element of nodes) {
			const targets: Record<string, number> = {}
			for (const key of ['x', 'y', 'height'])
				if (element.hasAttribute(`data-${key}`))
					targets[key] = Number(element.getAttribute(`data-${key}`))
			let record = records.get(element)
			const initial = !record
			if (!record) {
				const values = Object.fromEntries(
					Object.entries(targets).map(([key, value]) => [
						key,
						springValue(value, reflow),
					]),
				)
				record = {
					values,
					targets: { ...targets },
					stop: styleEffect(element, values),
				}
				records.set(element, record)
			}
			for (const [key, value] of Object.entries(targets)) {
				if (reduced.matches || element.dataset.snapGeometry === 'true')
					record.values[key].jump(value)
				else if (record.targets[key] !== value) record.values[key].set(value)
				record.targets[key] = value
			}
			if (element.hasAttribute('data-opacity')) {
				const opacity = Number(element.dataset.opacity)
				if (record.lastOpacity !== opacity || reduced.matches) {
					record.opacity?.stop()
					record.opacity = animate(
						element,
						{ opacity },
						{ duration: initial || reduced.matches ? 0 : 0.28, ease: easeOut },
					)
					record.lastOpacity = opacity
				}
			}
		}
	}
	const changes = new MutationObserver(update)
	changes.observe(root, {
		subtree: true,
		childList: true,
		attributes: true,
		attributeFilter: [
			'data-x',
			'data-y',
			'data-height',
			'data-opacity',
			'data-snap-geometry',
		],
	})
	reduced.addEventListener('change', update)
	update()
	return () => {
		changes.disconnect()
		reduced.removeEventListener('change', update)
		for (const record of records.values()) {
			record.stop()
			Object.values(record.values).forEach((value) => value.destroy())
			record.opacity?.stop()
		}
		records.clear()
	}
}
