import {
	animate,
	scopeMotion,
	type AnimationOptions,
	type DOMKeyframesDefinition,
} from 'motion'

import { easeOut } from '../../shared/presets'
import { applyStyles, span } from '../../shared/text-dom.motion'
import { badgeStyles as s } from './styles'
export type AnimatedBadgeStatus =
	| 'neutral'
	| 'info'
	| 'success'
	| 'warning'
	| 'danger'
	| 'loading'
export type BadgeMotionOptions = {
	status?: AnimatedBadgeStatus
	pulse?: boolean
	customIcon?: boolean
	contentKey?: string | number
}
// Snapshotting is confined to decorative icon/text layers; active Solid DOM owns content.
export function attachAnimatedBadge(
	root: HTMLElement,
	options: BadgeMotionOptions,
) {
	const media = matchMedia('(prefers-reduced-motion: reduce)')
	let current = options,
		ambient = scopeMotion(),
		width = root.getBoundingClientRect().width,
		widthGeneration = 0
	let widthAnimation: ReturnType<typeof animate> | undefined
	const animations = new Map<HTMLElement, ReturnType<typeof animate>>()
	const exits = new Map<HTMLElement, number>()
	const run = (
		node: HTMLElement,
		frames: DOMKeyframesDefinition,
		options: AnimationOptions,
	) => {
		// Interrupted Motion promises may never settle; replacing the map entry releases old controls immediately.
		animations.get(node)?.stop()
		const control = animate(node, frames, options)
		animations.set(node, control)
		void control.finished.then(() => {
			if (animations.get(node) === control) animations.delete(node)
		})
		return control
	}
	const removeExit = (node: HTMLElement) => {
		clearTimeout(exits.get(node))
		exits.delete(node)
		animations.get(node)?.stop()
		animations.delete(node)
		node.remove()
	}
	const clearAnimations = () => {
		animations.forEach((control) => control.stop())
		animations.clear()
		for (const node of exits.keys()) removeExit(node)
	}
	let iconSnapshot = root
		.querySelector<HTMLElement>('[data-badge-icon]')
		?.cloneNode(true) as HTMLElement | undefined
	let labelSnapshot = root
		.querySelector<HTMLElement>('[data-badge-label]')
		?.cloneNode(true) as HTMLElement | undefined
	const ambiance = () => {
		// stop(), not cancel(): restoring whole style attributes would revert the roll animations' poses.
		ambient.stop()
		ambient = scopeMotion(() => {
			root.querySelector('[data-badge-pulse]')?.remove()
			if (media.matches) return
			const cleanups: (() => void)[] = []
			if (current.pulse ?? current.status === 'loading') {
				const pulse = span(s.pulse)
				pulse.dataset.badgePulse = ''
				pulse.setAttribute('aria-hidden', 'true')
				root.insertBefore(pulse, root.firstChild)
				animate(
					pulse,
					{ scale: [0.94, 1.08, 0.94], opacity: [0.08, 0.16, 0.08] },
					{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' },
				)
				cleanups.push(() => pulse.remove())
			}
			const icon = root.querySelector<HTMLElement>('[data-badge-spin]')
			if (icon && current.status === 'loading' && !current.customIcon) {
				animate(
					icon,
					{ rotate: [0, 360] },
					{ duration: 1, repeat: Infinity, ease: 'linear' },
				)
				cleanups.push(() => icon.style.removeProperty('transform'))
			}
			return () => cleanups.forEach((cleanup) => cleanup())
		})
	}
	const roll = (
		selector: string,
		previous: HTMLElement | undefined,
		icon: boolean,
	) => {
		const node = root.querySelector<HTMLElement>(selector)
		if (!node || media.matches) return
		if (previous) {
			const exit = previous.cloneNode(true) as HTMLElement
			applyStyles(exit, icon ? s.icon : s.label, s.exit)
			exit.removeAttribute(icon ? 'data-badge-icon' : 'data-badge-label')
			exit.setAttribute('aria-hidden', 'true')
			exit.inert = true
			node.parentElement?.appendChild(exit)
			const control = run(
				exit,
				{
					opacity: 0.5,
					y: icon ? '-80%' : '-85%',
					filter: 'blur(6px)',
					...(icon ? { scale: 0.96, rotate: 8 } : {}),
				},
				{ duration: icon ? 0.22 : 0.2, ease: easeOut },
			)
			exits.set(
				exit,
				window.setTimeout(() => removeExit(exit), 470),
			)
			void control.finished.then(() => removeExit(exit))
		}
		run(
			node,
			{
				opacity: [icon ? 0.72 : 0.76, 1],
				y: [icon ? '80%' : '85%', '0%'],
				filter: ['blur(6px)', 'blur(0px)'],
				...(icon ? { scale: [0.92, 1], rotate: [-8, 0] } : {}),
			},
			{
				y: { type: 'spring', stiffness: 210, damping: 24, mass: 0.85 },
				scale: { type: 'spring', stiffness: 250, damping: 24, mass: 0.75 },
				rotate: { duration: 0.28, ease: easeOut },
				opacity: { duration: icon ? 0.28 : 0.3, ease: easeOut },
				filter: { duration: 0.42, ease: easeOut },
			},
		)
	}
	const update = (next: BadgeMotionOptions) => {
		const previous = current
		current = next
		if (previous.status !== next.status)
			roll('[data-badge-icon]', iconSnapshot, true)
		if (previous.contentKey !== next.contentKey)
			roll('[data-badge-label]', labelSnapshot, false)
		iconSnapshot = root
			.querySelector<HTMLElement>('[data-badge-icon]')
			?.cloneNode(true) as HTMLElement | undefined
		labelSnapshot = root
			.querySelector<HTMLElement>('[data-badge-label]')
			?.cloneNode(true) as HTMLElement | undefined
		// A rapid update must start from the rendered spring position, not its old target.
		const fromWidth = widthAnimation
			? root.getBoundingClientRect().width
			: width
		const generation = ++widthGeneration
		widthAnimation?.stop()
		widthAnimation = undefined
		animations.delete(root)
		root.style.width = 'auto'
		const nextWidth = root.getBoundingClientRect().width
		if (!media.matches && nextWidth !== fromWidth) {
			root.style.width = `${fromWidth}px`
			const control = run(
				root,
				{ width: [fromWidth, nextWidth] },
				{ type: 'spring', stiffness: 420, damping: 30, mass: 0.7 },
			)
			widthAnimation = control
			void control.finished.then(() => {
				// A superseded completion cannot release the current animation's width.
				if (generation !== widthGeneration) return
				widthAnimation = undefined
				root.style.width = 'auto'
			})
		}
		width = nextWidth
		ambiance()
	}
	const preference = () => {
		++widthGeneration
		widthAnimation?.stop()
		widthAnimation = undefined
		clearAnimations()
		root.style.width = 'auto'
		run(root, { width: 'auto' }, { duration: 0 })
		for (const node of root.querySelectorAll<HTMLElement>(
			'[data-badge-icon], [data-badge-label]',
		)) {
			node.style.transform = 'none'
			node.style.opacity = '1'
			node.style.filter = 'none'
			// Update Motion's cached transform too; a queued render must not revive the old pose.
			run(
				node,
				{ y: 0, scale: 1, rotate: 0, opacity: 1, filter: 'blur(0px)' },
				{ duration: 0 },
			)
		}
		ambiance()
		if (media.matches)
			for (const node of root.querySelectorAll<HTMLElement>(
				'[data-badge-spin]',
			))
				run(node, { rotate: 0 }, { duration: 0 })
	}
	ambiance()
	media.addEventListener('change', preference)
	return {
		update,
		dispose() {
			++widthGeneration
			widthAnimation?.stop()
			widthAnimation = undefined
			clearAnimations()
			ambient.stop()
			media.removeEventListener('change', preference)
			root.style.removeProperty('width')
		},
	}
}
