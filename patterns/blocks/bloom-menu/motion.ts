import {
	animate,
	springValue,
	styleEffect,
	type AnimationPlaybackControls,
} from 'motion'

import { easeOut } from '../../shared/presets'

// The bloom: one bordered shell in the page that springs from the trigger's
// pill to the panel's size. The menu's content (UI SDK's MenuContent, in the
// top layer) lies over the shell and is clipped to the shell's current box
// (`--bloom-w` / `--bloom-h`, written here each frame), so the grid reads as
// growing inside the shell as it did when the panel was the shell's child.
// UI SDK owns the content's presence: its fade is CSS on data-starting-style /
// data-ending-style; this file owns the shell and the grid's entrance.

const folderSpring = { stiffness: 300, damping: 32, mass: 0.9 } as const
const closedWidth = 144
const closedHeight = 44
const openWidth = () => Math.min(innerWidth * 0.86, 420)

export type BloomShell = {
	/** Springs the shell open around a panel of this height (border excluded). */
	open: (panelHeight: number) => void
	/** Follows the open panel's height; ignored once the shell is closing. */
	resize: (panelHeight: number) => void
	/** Springs the shell back to the trigger's pill. */
	close: () => void
}

/** The shell's size, spring-driven; `root` carries the size as CSS variables. */
export function attachBloomShell(
	root: HTMLElement,
	expose: (shell: BloomShell | undefined) => void,
) {
	const shell = root.querySelector<HTMLElement>('[data-bloom-shell]')!,
		trigger = root.querySelector<HTMLElement>('[data-bloom-trigger]')!
	const reduced = matchMedia('(prefers-reduced-motion: reduce)')
	const width = springValue<number>(closedWidth, folderSpring),
		height = springValue<number>(closedHeight, folderSpring),
		stopShell = styleEffect(shell, { width, height }),
		stopVars = styleEffect(root, {
			'--bloom-w': width,
			'--bloom-h': height,
		} as never)
	let fade: AnimationPlaybackControls | undefined,
		generation = 0,
		opened = false
	const to = (w: number, h: number) => {
		if (reduced.matches) {
			width.jump(w)
			height.jump(h)
		} else {
			width.set(w)
			height.set(h)
		}
	}
	const showTrigger = (visible: boolean) => {
		const current = ++generation
		fade?.stop()
		if (visible) trigger.style.visibility = 'visible'
		fade = animate(
			trigger,
			{ opacity: visible ? 1 : 0 },
			{ duration: reduced.matches ? 0 : 0.15 },
		)
		void Promise.resolve(fade).then(() => {
			if (current === generation && !visible)
				trigger.style.visibility = 'hidden'
		})
	}
	expose({
		open(panelHeight) {
			opened = true
			to(openWidth(), panelHeight + 2)
			showTrigger(false)
		},
		resize(panelHeight) {
			if (opened && panelHeight > 0) to(openWidth(), panelHeight + 2)
		},
		close() {
			opened = false
			to(closedWidth, closedHeight)
			showTrigger(true)
		},
	})
	const resize = () => {
		if (opened) width.set(openWidth())
	}
	addEventListener('resize', resize)
	return () => {
		generation++
		expose(undefined)
		removeEventListener('resize', resize)
		fade?.stop()
		stopShell()
		stopVars()
		width.destroy()
		height.destroy()
	}
}

/**
 * The open panel: tells the shell its height (and keeps it current) and plays
 * the grid's bloom: a clip that opens from the middle and items that ripple in
 * by their distance from the center.
 */
export function attachBloomPanel(
	panel: HTMLElement,
	shell: () => BloomShell | undefined,
) {
	const grid = panel.querySelector<HTMLElement>('[data-bloom-grid]')!
	const reduced = matchMedia('(prefers-reduced-motion: reduce)')
	const animations: AnimationPlaybackControls[] = []
	shell()?.open(panel.offsetHeight)
	const resize = new ResizeObserver(() => shell()?.resize(panel.offsetHeight))
	resize.observe(panel)
	if (!reduced.matches) {
		animations.push(
			animate(
				grid,
				{ clipPath: ['inset(45% 34% 45% 34%)', 'inset(0% 0% 0% 0%)'] },
				{ duration: 0.45, delay: 0.08, ease: easeOut },
			),
		)
		const items = Array.from(
				grid.querySelectorAll<HTMLElement>('[data-bloom-item-content]'),
			),
			rows = Math.ceil(items.length / 3)
		items.forEach((item, index) => {
			const distance = Math.hypot(
				(index % 3) - 1,
				Math.floor(index / 3) - (rows - 1) / 2,
			)
			animations.push(
				animate(
					item,
					{
						opacity: [0, 1],
						scale: [0.85, 1],
						filter: ['blur(6px)', 'blur(0px)'],
					},
					{
						type: 'spring',
						stiffness: 440,
						damping: 34,
						delay: 0.1 + distance * 0.07,
					},
				),
			)
		})
	}
	return () => {
		resize.disconnect()
		animations.forEach((a) => a.stop())
	}
}
