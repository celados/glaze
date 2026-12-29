import * as stylex from '@stylexjs/stylex'
import { animate, type AnimationPlaybackControls } from 'motion'

import { easeOut } from '../../shared/presets'
import { predictionStyles as s } from './styles'
import { keyedAmountChars } from './utils'
/** Owns display-only glyphs; the native input remains the sole editable value. */
export function attachPredictionAmount(root: HTMLElement) {
	const reduced = matchMedia('(prefers-reduced-motion: reduce)')
	type Glyph = {
		element: HTMLSpanElement
		animations: AnimationPlaybackControls[]
		generation: number
		active: boolean
	}
	const glyphs = new Map<string, Glyph>()
	let mounted = false
	const update = () => {
		const chars = keyedAmountChars(root.dataset.amount || '0'),
			keys = new Set(chars.map((char) => char.id)),
			origin = root.getBoundingClientRect().left
		const previous = new Map(
			Array.from(glyphs, ([key, glyph]) => [
				key,
				glyph.element.getBoundingClientRect().left - origin,
			]),
		)
		for (const [key, glyph] of glyphs)
			if (!keys.has(key) && glyph.active) {
				glyph.active = false
				glyph.generation++
				glyph.animations.forEach((a) => a.stop())
				const generation = glyph.generation
				if (reduced.matches) {
					glyph.element.remove()
					glyphs.delete(key)
					continue
				}
				glyph.element.style.position = 'absolute'
				glyph.element.style.left = `${previous.get(key)}px`
				glyph.element.style.top = '0'
				const animation = animate(
					glyph.element,
					{ opacity: 0, x: 0, y: -14, filter: 'blur(10px)' },
					{ duration: 0.18, ease: easeOut },
				)
				glyph.animations = [animation]
				void Promise.resolve(animation).then(() => {
					if (generation === glyph.generation && !glyph.active) {
						glyph.element.remove()
						glyphs.delete(key)
					}
				})
			}
		for (const char of chars) {
			let glyph = glyphs.get(char.id)
			const fresh = !glyph
			if (!glyph) {
				const element = document.createElement('span')
				element.className = stylex.props(s.digit).class ?? ''
				element.textContent = char.char
				glyph = { element, animations: [], generation: 0, active: true }
				glyphs.set(char.id, glyph)
			}
			glyph.generation++
			glyph.active = true
			glyph.animations.forEach((a) => a.stop())
			glyph.element.style.position = ''
			glyph.element.style.left = ''
			glyph.element.style.top = ''
			root.appendChild(glyph.element)
			const x = fresh
				? 0
				: (previous.get(char.id) ?? glyph.element.offsetLeft) -
					glyph.element.offsetLeft
			glyph.animations = [
				animate(
					glyph.element,
					{
						opacity: !mounted || reduced.matches ? 1 : fresh ? [0, 1] : 1,
						x: reduced.matches ? 0 : [x, 0],
						y: reduced.matches ? 0 : fresh && mounted ? [18, 0] : 0,
						filter: reduced.matches
							? 'blur(0px)'
							: fresh && mounted
								? ['blur(10px)', 'blur(0px)']
								: 'blur(0px)',
					},
					{ duration: !mounted || reduced.matches ? 0 : 0.18, ease: easeOut },
				),
			]
		}
		if (reduced.matches)
			for (const [key, glyph] of glyphs)
				if (!glyph.active) {
					glyph.generation++
					glyph.animations.forEach((a) => a.stop())
					glyph.element.remove()
					glyphs.delete(key)
				}
		mounted = true
	}
	const changes = new MutationObserver(update)
	changes.observe(root, { attributes: true, attributeFilter: ['data-amount'] })
	reduced.addEventListener('change', update)
	update()
	return () => {
		changes.disconnect()
		reduced.removeEventListener('change', update)
		for (const glyph of glyphs.values()) {
			glyph.generation++
			glyph.animations.forEach((a) => a.stop())
			glyph.element.remove()
		}
		glyphs.clear()
	}
}
export function attachPredictionShake(element: HTMLElement) {
	const reduced = matchMedia('(prefers-reduced-motion: reduce)')
	let animation: AnimationPlaybackControls | undefined
	const update = () => {
		animation?.stop()
		animation = animate(
			element,
			{ x: reduced.matches ? 0 : [0, -5, 5, -3, 3, -1, 0] },
			{ duration: reduced.matches ? 0 : 0.38, ease: easeOut },
		)
	}
	const observer = new MutationObserver(update)
	observer.observe(element, {
		attributes: true,
		attributeFilter: ['data-shake'],
	})
	const policy = () => {
		if (reduced.matches) {
			animation?.stop()
			animation = animate(element, { x: 0 }, { duration: 0 })
		}
	}
	reduced.addEventListener('change', policy)
	return () => {
		observer.disconnect()
		reduced.removeEventListener('change', policy)
		animation?.stop()
	}
}
