import { animate, type AnimationPlaybackControls } from 'motion'

import { easeOut } from '../../shared/presets'
export function attachExpandableTabs(
	root: HTMLElement,
	options: {
		state: () => string | null
		onController: (controller: { sync: () => void }) => void
	},
) {
	const reduce = matchMedia('(prefers-reduced-motion: reduce)'),
		animations = new Map<Element, AnimationPlaybackControls>()
	let initialized = false,
		previous: string | null = null,
		previousReduce = reduce.matches
	const run = (
		node: HTMLElement,
		target: Parameters<typeof animate>[1],
		transition: object,
	) => {
		animations.get(node)?.stop()
		animations.set(node, animate(node, target as never, transition))
	}
	const sync = () => {
		const active = options.state(),
			policyChanged = previousReduce !== reduce.matches,
			tabs = Array.from(
				root.querySelectorAll<HTMLElement>('[data-expand-tab]'),
			),
			panels = Array.from(
				root.querySelectorAll<HTMLElement>('[data-expand-panel]'),
			)
		const closedWidth = tabs.length * 32 + Math.max(0, tabs.length - 1) * 4 + 18
		const width = active
			? Math.max(closedWidth, ...panels.map((panel) => panel.offsetWidth + 18))
			: closedWidth
		const height = active
			? Math.max(...panels.map((panel) => panel.offsetHeight + 66), 54)
			: 54
		run(
			root,
			{ width, height },
			!initialized || reduce.matches
				? { duration: 0 }
				: { type: 'spring', duration: 0.58, bounce: 0.06 },
		)
		for (const tab of tabs) {
			const selected = tab.dataset.expandTab === active,
				label = tab.querySelector<HTMLElement>('[data-tab-label]')!,
				inner = label.firstElementChild as HTMLElement
			run(
				tab,
				{ width: selected ? Math.max(32, 49 + inner.offsetWidth) : 32 },
				!initialized || reduce.matches
					? { duration: 0 }
					: { type: 'spring', duration: 0.46, bounce: 0.04 },
			)
			run(
				label,
				{
					width: selected ? inner.offsetWidth : 0,
					marginLeft: selected ? 7 : 0,
					opacity: selected ? 1 : 0,
					filter: reduce.matches || selected ? 'blur(0px)' : 'blur(3px)',
				},
				!initialized || reduce.matches
					? { duration: 0 }
					: selected
						? { type: 'spring', duration: 0.38, bounce: 0.03 }
						: { duration: 0.16, ease: easeOut },
			)
		}
		// A media change must settle an in-flight panel even when selection is unchanged.
		if (!initialized || active !== previous || policyChanged)
			for (const panel of panels) {
				const selected = panel.dataset.expandPanel === active
				if (selected) panel.style.visibility = 'visible'
				animations.get(panel)?.stop()
				const entering = selected && active !== previous
				const anim = animate(
					panel,
					{
						opacity: selected ? 1 : 0,
						y: reduce.matches ? 0 : entering ? [-8, 0] : selected ? 0 : -6,
						scale: reduce.matches
							? 1
							: entering
								? [0.98, 1]
								: selected
									? 1
									: 0.98,
						filter: reduce.matches
							? 'blur(0px)'
							: entering
								? ['blur(4px)', 'blur(0px)']
								: selected
									? 'blur(0px)'
									: 'blur(4px)',
					},
					!initialized || policyChanged
						? { duration: 0 }
						: selected
							? reduce.matches
								? { duration: 0.15, ease: easeOut }
								: { type: 'spring', duration: 0.46, bounce: 0.08 }
							: { duration: 0.08, ease: easeOut },
				)
				animations.set(panel, anim)
				if (!selected)
					void anim.then(() => {
						if (panel.dataset.expandPanel !== options.state())
							panel.style.visibility = 'hidden'
					})
			}
		previousReduce = reduce.matches
		previous = active
		initialized = true
	}
	const resize = new ResizeObserver(sync)
	root
		.querySelectorAll('[data-expand-panel], [data-tab-label] > *')
		.forEach((node) => resize.observe(node))
	const mutations = new MutationObserver(() => {
		root
			.querySelectorAll('[data-expand-panel], [data-tab-label] > *')
			.forEach((node) => resize.observe(node))
		sync()
	})
	mutations.observe(root, { childList: true, subtree: true })
	options.onController({ sync })
	reduce.addEventListener('change', sync)
	sync()
	return () => {
		mutations.disconnect()
		resize.disconnect()
		reduce.removeEventListener('change', sync)
		animations.forEach((animation) => animation.stop())
	}
}
