import {
	animate,
	type AnimationPlaybackControls,
	type ValueAnimationTransition,
} from 'motion'

import { easeOut } from '../../shared/presets'

// beUI's feedback widget: one shell in the corner that is the 48px button and
// grows into the panel. UI SDK's Popover renders the panel inline inside the
// shell (which clips it) and runs its enter and exit as CSS; this file springs
// the shell to the active view's size, cross-fades the views (form, error,
// sent), plays the success mark, and presses the button. It reads `data-open`
// and `data-view` on `root`.

export function attachFeedback(root: HTMLElement) {
	const reduced = matchMedia('(prefers-reduced-motion: reduce)'),
		shell = root.querySelector<HTMLElement>('[data-feedback-shell]')!,
		trigger = root.querySelector<HTMLElement>('[data-feedback-trigger]')!
	const animations = new Map<string, AnimationPlaybackControls>(),
		states = new Map<string, number>()
	let open = false,
		view = '',
		content: HTMLElement | null = null,
		box = { width: 48, height: 48, radius: 40 },
		target = box
	const tween = (
		key: string,
		to: number,
		options: ValueAnimationTransition<number>,
		paint: (p: number) => void,
		instant = false,
	) => {
		animations.get(key)?.stop()
		const update = (p: number) => {
			states.set(key, p)
			paint(p)
		}
		if (instant || (reduced.matches && !key.startsWith('view-'))) {
			update(to)
			return
		}
		animations.set(
			key,
			animate(states.get(key) ?? 0, to, { ...options, onUpdate: update }),
		)
	}
	const success = () => {
		const circle = root.querySelector<HTMLElement>('[data-feedback-success]')
		const path = circle?.querySelector('path')
		if (!circle || !path) return
		states.set('circle', 0)
		states.set('check', 0)
		tween(
			'circle',
			1,
			{ type: 'spring', stiffness: 500, damping: 22, delay: 0.04 },
			(p) => {
				circle.style.transform = `scale(${p})`
			},
		)
		tween('check', 1, { duration: 0.35, ease: 'easeOut', delay: 0.15 }, (p) => {
			path.style.strokeDasharray = '1'
			path.style.strokeDashoffset = `${1 - p}`
		})
		root
			.querySelectorAll<HTMLElement>('[data-feedback-sprinkle]')
			.forEach((sprinkle, i) => {
				animations.get(`sprinkle${i}`)?.stop()
				if (reduced.matches) {
					sprinkle.style.opacity = '0'
					return
				}
				animations.set(
					`sprinkle${i}`,
					animate(0, 1, {
						duration: 0.6,
						delay: 0.18 + i * 0.02,
						ease: 'easeOut',
						onUpdate: (p) => {
							const angle = (i / 8) * Math.PI * 2
							sprinkle.style.transform = `translate(${Math.cos(angle) * 26 * p}px,${Math.sin(angle) * 26 * p}px) scale(${p < 0.5 ? p * 2 : 1 - (p - 0.5) * 1.2})`
							sprinkle.style.opacity = `${p < 0.5 ? p * 2 : (1 - p) * 2}`
						},
					}),
				)
			})
	}
	const views = () =>
		content
			? [...content.querySelectorAll<HTMLElement>('[data-feedback-view]')]
			: []
	// The shell takes the active view's height (plus the panel's padding and
	// border) while open, the button's 48px circle while closed.
	const measure = () => {
		const active = views().find((node) => node.dataset.feedbackView === view)
		const next =
			open && active
				? {
						width: Math.min(innerWidth * 0.86, 320),
						height: active.offsetHeight + 18,
						radius: 20,
					}
				: { width: 48, height: 48, radius: 40 }
		if (
			next.width === target.width &&
			next.height === target.height &&
			next.radius === target.radius
		)
			return
		target = next
		const start = box
		animations.get('surface')?.stop()
		const paint = (p: number) => {
			box = {
				width: start.width + (next.width - start.width) * p,
				height: start.height + (next.height - start.height) * p,
				radius: start.radius + (next.radius - start.radius) * p,
			}
			shell.style.width = `${box.width}px`
			shell.style.height = `${box.height}px`
			shell.style.borderRadius = `${box.radius}px`
		}
		if (reduced.matches) paint(1)
		else
			animations.set(
				'surface',
				animate(0, 1, {
					duration: open ? 0.4 : 0.28,
					ease: open ? [0.34, 1.25, 0.64, 1] : [0.22, 1, 0.36, 1],
					onUpdate: paint,
				}),
			)
	}
	// Shows the active view and hides the others; a fresh panel starts on its
	// view without a cross-fade (the panel itself fades in).
	const showViews = (instant: boolean) => {
		for (const node of views()) {
			const current = node.dataset.feedbackView === view,
				key = `view-${node.dataset.feedbackView}`
			node.inert = !current
			node.setAttribute('aria-hidden', String(!current))
			node.style.position = current ? 'relative' : 'absolute'
			node.style.top = current ? '' : '8px'
			node.style.left = current ? '' : '8px'
			node.style.right = current ? '' : '8px'
			if (current) node.style.display = ''
			tween(
				key,
				current ? 1 : 0,
				{
					duration: current
						? reduced.matches
							? 0.18
							: 0.24
						: reduced.matches
							? 0.14
							: 0.16,
					ease: easeOut,
				},
				(p) => {
					node.style.opacity = `${p}`
					node.style.transform = reduced.matches
						? ''
						: `translateY(${(current ? 8 : -8) * (1 - p)}px)`
					node.style.filter = reduced.matches ? '' : `blur(${4 * (1 - p)}px)`
					if (p === 0) node.style.display = 'none'
				},
				instant,
			)
		}
		if (view === 'sent') success()
	}
	const sync = () => {
		const nextContent = root.querySelector<HTMLElement>(
				'[data-feedback-content]',
			),
			nextView = root.dataset.view ?? 'form',
			fresh = nextContent !== content
		open = root.dataset.open === 'true'
		content = nextContent
		if (fresh || nextView !== view) {
			view = nextView
			showViews(fresh)
		}
		measure()
	}
	const observer = new MutationObserver(sync)
	observer.observe(root, {
		attributes: true,
		attributeFilter: ['data-open', 'data-view'],
		subtree: true,
		childList: true,
	})
	const resize = () => {
		target = { width: 0, height: 0, radius: 0 }
		measure()
	}
	addEventListener('resize', resize)
	const press = () => {
			if (!reduced.matches && !open)
				tween(
					'press',
					0.92,
					{ duration: 0.4, ease: [0.22, 1, 0.36, 1] },
					(p) => {
						trigger.style.scale = `${p}`
					},
				)
		},
		release = () =>
			tween('press', 1, { duration: 0.4, ease: [0.22, 1, 0.36, 1] }, (p) => {
				trigger.style.scale = `${p}`
			})
	states.set('press', 1)
	trigger.addEventListener('pointerdown', press)
	addEventListener('pointerup', release)
	addEventListener('pointercancel', release)
	sync()
	return () => {
		observer.disconnect()
		removeEventListener('resize', resize)
		trigger.removeEventListener('pointerdown', press)
		removeEventListener('pointerup', release)
		removeEventListener('pointercancel', release)
		for (const animation of animations.values()) animation.stop()
	}
}
