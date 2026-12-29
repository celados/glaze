import { animate, type AnimationPlaybackControls } from 'motion'

import { easeOut } from '../shared/presets'
import { attachSidebarLayout } from './sidebar-layout.motion'
export function attachResourceLayout(root: HTMLElement) {
	return attachSidebarLayout(root, '[data-resource-id]')
}
export function attachResourceMarquee(root: HTMLElement) {
	const track = root.querySelector<HTMLElement>('[data-marquee-track]')!
	const label = root.querySelector<HTMLElement>('[data-marquee-label]')!
	const copy = root.querySelector<HTMLElement>('[data-marquee-copy]')!
	const reduced = matchMedia('(prefers-reduced-motion: reduce)')
	let animation: AnimationPlaybackControls | undefined
	let signature = ''
	const update = () => {
		const distance =
			label.scrollWidth > root.clientWidth ? label.scrollWidth + 24 : 0
		const running =
			root.dataset.active === 'true' && distance > 0 && !reduced.matches
		const next = `${running}:${distance}`
		if (signature === next) return
		signature = next
		animation?.stop()
		copy.hidden = !running
		animation = running
			? animate(
					track,
					{ x: [0, -distance] },
					{
						duration: Math.max(2.4, distance / 34),
						ease: 'linear',
						repeat: Infinity,
						repeatDelay: 2,
					},
				)
			: animate(
					track,
					{ x: 0 },
					{ duration: reduced.matches ? 0 : 0.16, ease: easeOut },
				)
	}
	const resize = new ResizeObserver(update)
	resize.observe(root)
	resize.observe(label)
	const mutation = new MutationObserver(update)
	mutation.observe(root, {
		attributes: true,
		attributeFilter: ['data-active'],
		childList: true,
		subtree: true,
		characterData: true,
	})
	reduced.addEventListener('change', update)
	update()
	return () => {
		resize.disconnect()
		mutation.disconnect()
		reduced.removeEventListener('change', update)
		animation?.stop()
	}
}
