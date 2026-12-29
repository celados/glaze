import { animate, type AnimationPlaybackControls } from 'motion'

import { easeOut } from '../../shared/presets'

// beUI's morph, split the way UI SDK's top layer asks: the shell (the glass
// box that grows out of the field) stays in the page under the field's label
// and springs between the field's size and the open search's; the dialog
// content sits in the top layer over it, revealed by a clip-path that CSS runs
// on UI SDK's `data-starting-style` / `data-ending-style`. This file measures
// the field, writes the content's geometry as variables on `root`, springs the
// shell, and fades the results list.

const spring = { type: 'spring', duration: 0.58, bounce: 0.22 } as const
const HEADER = 48

export type MorphingShell = {
	/** Measures the field, places the content, and springs the shell open. */
	open: () => void
	/** Springs the shell back to the field, then hides it. */
	close: () => void
}

/**
 * `root` holds `[data-search-anchor]` (the field) with `[data-search-shell]`
 * and `[data-search-trigger]` inside it. `expose` receives the shell's API.
 */
export function attachMorphingSearch(
	root: HTMLElement,
	expose: (shell: MorphingShell | undefined) => void,
) {
	const anchor = root.querySelector<HTMLElement>('[data-search-anchor]')!,
		shell = root.querySelector<HTMLElement>('[data-search-shell]')!,
		trigger = root.querySelector<HTMLElement>('[data-search-trigger]')!,
		reduced = matchMedia('(prefers-reduced-motion: reduce)')
	let control: AnimationPlaybackControls | undefined,
		current: { width: number; height: number } | undefined,
		opened = false,
		disposed = false
	const measure = () => {
		const rect = anchor.getBoundingClientRect(),
			width = Math.max(rect.width, Math.min(448, innerWidth - rect.left - 16)),
			results = Math.max(96, Math.min(288, innerHeight - rect.top - 80))
		for (const [name, value] of [
			['--search-top', rect.top],
			['--search-left', rect.left],
			['--search-width', width],
			['--search-anchor-width', rect.width],
			['--search-results', results],
		] as const)
			root.style.setProperty(name, `${value}px`)
		return {
			closed: { width: rect.width, height: HEADER },
			open: { width, height: HEADER + results },
		}
	}
	const paint = (box: { width: number; height: number }) => {
		current = box
		shell.style.width = `${box.width}px`
		shell.style.height = `${box.height}px`
	}
	const springTo = (
		to: { width: number; height: number },
		done?: () => void,
	) => {
		control?.stop()
		const from = current ?? to
		if (reduced.matches) {
			paint(to)
			done?.()
			return
		}
		control = animate(0, 1, {
			...spring,
			onUpdate: (p) =>
				paint({
					width: from.width + (to.width - from.width) * p,
					height: from.height + (to.height - from.height) * p,
				}),
			onComplete: () => {
				if (!disposed) done?.()
			},
		})
	}
	const show = (visible: boolean) => {
		shell.style.opacity = visible ? '1' : '0'
		// Lifted over the page (and a neighbouring field's label) while out.
		anchor.style.zIndex = visible ? '50' : ''
		// The shell takes the field's place while it is out.
		trigger.style.opacity = visible ? '0' : ''
	}
	const follow = () => {
		if (!opened) return
		control?.stop()
		paint(measure().open)
	}
	expose({
		open: () => {
			if (opened) return
			opened = true
			const boxes = measure()
			if (!current) paint(boxes.closed)
			show(true)
			springTo(boxes.open)
		},
		close: () => {
			if (!opened) return
			opened = false
			springTo(measure().closed, () => {
				if (opened) return
				show(false)
				current = undefined
			})
		},
	})
	addEventListener('resize', follow)
	visualViewport?.addEventListener('resize', follow)
	return () => {
		disposed = true
		expose(undefined)
		control?.stop()
		removeEventListener('resize', follow)
		visualViewport?.removeEventListener('resize', follow)
		for (const property of ['width', 'height', 'opacity'])
			shell.style.removeProperty(property)
		anchor.style.removeProperty('z-index')
		trigger.style.removeProperty('opacity')
	}
}

/**
 * The results fade up as the search opens and out, a beat after it starts
 * closing (the content's `data-ending-style`).
 */
export function attachSearchList(list: HTMLElement) {
	const content = list.closest<HTMLElement>('[role="dialog"]'),
		reduced = matchMedia('(prefers-reduced-motion: reduce)')
	let control: AnimationPlaybackControls | undefined,
		progress = 0
	const run = (to: number, delay: number) => {
		control?.stop()
		const paint = (p: number) => {
			progress = p
			list.style.opacity = String(p)
			list.style.transform = reduced.matches
				? ''
				: `translateY(${6 * (1 - p)}px)`
		}
		if (reduced.matches) {
			paint(to)
			return
		}
		control = animate(progress, to, {
			duration: 0.16,
			delay,
			ease: easeOut,
			onUpdate: paint,
		})
	}
	run(1, 0)
	const observer = new MutationObserver(() => {
		if (content?.hasAttribute('data-ending-style')) run(0, 0.18)
	})
	if (content)
		observer.observe(content, {
			attributes: true,
			attributeFilter: ['data-ending-style'],
		})
	return () => {
		control?.stop()
		observer.disconnect()
		list.style.removeProperty('opacity')
		list.style.removeProperty('transform')
	}
}
