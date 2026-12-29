import { animate, type AnimationPlaybackControls } from 'motion'

import { easeOut, layoutSpring } from '../../shared/presets'
export function attachNotificationStack(
	root: HTMLElement,
	options: {
		state: () => boolean
		onController: (controller: { sync: () => void }) => void
	},
) {
	const reduced = matchMedia('(prefers-reduced-motion: reduce)')
	const positions = new Map<HTMLElement, number>(),
		animations = new Map<HTMLElement, AnimationPlaybackControls>()
	const placeholder = root.querySelector<HTMLElement>(
		'[data-stack-placeholder]',
	)!
	const background = root.querySelector<HTMLElement>(
			'[data-stack-background]',
		)!,
		footer = root.querySelector<HTMLElement>('[data-stack-footer]')!
	let initialized = false,
		backgroundHeight = 0,
		footerTop = 0
	const sync = () => {
		const cards = Array.from(
			root.querySelectorAll<HTMLElement>('[data-stack-card]'),
		)
		if (!cards.length) return
		placeholder.style.height = `${cards[0].getBoundingClientRect().height + 68}px`
		const rootTop = root.getBoundingClientRect().top
		for (const [index, card] of cards.entries()) {
			const transform = getComputedStyle(card).transform
			const currentY =
				transform === 'none' ? 0 : new DOMMatrixReadOnly(transform).m42
			const layoutTop = card.getBoundingClientRect().top - rootTop - currentY
			const from = (positions.get(card) ?? layoutTop) - layoutTop + currentY
			const open = options.state(),
				y = open ? 0 : index * 8
			animations.get(card)?.stop()
			animations.set(
				card,
				animate(
					card,
					{
						y: initialized ? [from, y] : y,
						clipPath: open
							? 'inset(0px 0px round 16px)'
							: `inset(0px ${index * 12}px round 16px)`,
					},
					!initialized || reduced.matches
						? { duration: 0 }
						: { duration: 0.32, ease: easeOut },
				),
			)
			positions.set(card, layoutTop)
		}
		const nextHeight = background.parentElement!.offsetHeight
		const currentHeight = backgroundHeight
			? background.getBoundingClientRect().height
			: nextHeight
		animations.get(background)?.stop()
		background.style.top = 'auto'
		background.style.transformOrigin = 'bottom'
		animations.set(
			background,
			animate(
				background,
				{ height: initialized ? [currentHeight, nextHeight] : nextHeight },
				!initialized || reduced.matches
					? { duration: 0 }
					: { duration: 0.26, ease: easeOut },
			),
		)
		backgroundHeight = nextHeight
		const footerY =
				getComputedStyle(footer).transform === 'none'
					? 0
					: new DOMMatrixReadOnly(getComputedStyle(footer).transform).m42,
			nextFooterTop = footer.getBoundingClientRect().top - rootTop - footerY
		animations.get(footer)?.stop()
		animations.set(
			footer,
			animate(
				footer,
				{ y: initialized ? [footerTop - nextFooterTop + footerY, 0] : 0 },
				!initialized || reduced.matches ? { duration: 0 } : layoutSpring,
			),
		)
		footerTop = nextFooterTop
		initialized = true
	}
	const resize = new ResizeObserver(sync)
	root
		.querySelectorAll('[data-stack-card]')
		.forEach((node) => resize.observe(node))
	const mutations = new MutationObserver(() => {
		root
			.querySelectorAll('[data-stack-card]')
			.forEach((node) => resize.observe(node))
		sync()
	})
	mutations.observe(cardsHost(), { childList: true })
	function cardsHost() {
		return root.querySelector('[data-stack-card]')?.parentElement ?? root
	}
	reduced.addEventListener('change', sync)
	options.onController({ sync })
	sync()
	return () => {
		mutations.disconnect()
		resize.disconnect()
		reduced.removeEventListener('change', sync)
		animations.forEach((animation) => animation.stop())
	}
}
