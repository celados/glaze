import type { AnimationPlaybackControlsWithThen } from 'motion-dom'

import { animate } from 'motion'

import { buttonSwapSpring, easeOut } from '../../shared/presets'

export type StatefulButtonMotionController = {
	sync: () => void
}

export type StatefulButtonMotionOptions = {
	onController?: (controller: StatefulButtonMotionController) => void
}

type IconSnapshot = {
	key: string
	position: string
	element: HTMLElement
}

const iconWidth = 24
const cascadeStagger = 0.025

function currentIcons(content: HTMLElement) {
	return [...content.querySelectorAll<HTMLElement>('[data-stateful-icon]')].map(
		(element) => ({
			key: element.dataset.iconKey ?? '',
			position: element.dataset.iconPosition ?? 'left',
			element,
		}),
	)
}

export function attachStatefulButton(
	element: HTMLElement,
	options: StatefulButtonMotionOptions,
) {
	const content = element.querySelector<HTMLElement>('[data-stateful-content]')
	const textSlot = element.querySelector<HTMLElement>(
		'[data-stateful-text-slot]',
	)
	const measure = element.querySelector<HTMLElement>('[data-stateful-measure]')
	const reduced = matchMedia('(prefers-reduced-motion: reduce)')
	let animations: AnimationPlaybackControlsWithThen[] = []
	let previousText = ''
	let previousIcons: IconSnapshot[] = []
	let generation = 0
	let initialized = false

	const stopAnimations = () => {
		for (const animation of animations) animation.stop()
		animations = []
		for (const exiting of [
			...element.querySelectorAll('[data-stateful-exiting]'),
		])
			exiting.remove()
	}
	const currentTextElement = () =>
		element.querySelector<HTMLElement>('[data-current-text]')
	const animateTextTo = (target: HTMLElement, direction: 'enter' | 'exit') => {
		const letters = [
			...target.querySelectorAll<HTMLElement>('[data-stateful-letter]'),
		]
		const subjects = letters.length ? letters : [target]
		subjects.forEach((subject, index) => {
			if (reduced.matches) {
				animations.push(
					animate(
						subject,
						{ opacity: direction === 'enter' ? 1 : 0 },
						{ duration: 0.15 },
					),
				)
				return
			}
			const delay = index * cascadeStagger * (direction === 'exit' ? 0.5 : 1)
			animations.push(
				direction === 'enter'
					? animate(
							subject,
							{
								y: ['105%', '0%'],
								opacity: [0, 1],
								filter: ['blur(6px)', 'blur(0px)'],
							},
							{ ...buttonSwapSpring, delay },
						)
					: animate(
							subject,
							{
								y: ['0%', '-105%'],
								opacity: [1, 0],
								filter: ['blur(0px)', 'blur(6px)'],
							},
							{ duration: 0.16, ease: easeOut, delay },
						),
			)
		})
	}
	const exitPreviousText = () => {
		if (!previousText || !textSlot) return
		const template = document.createElement('template')
		template.innerHTML = previousText
		const exiting = template.content.firstElementChild
		if (!(exiting instanceof HTMLElement)) return
		exiting.dataset.statefulExiting = ''
		exiting.style.position = 'absolute'
		exiting.style.insetInlineStart = '0'
		exiting.style.insetBlockStart = '0'
		textSlot.appendChild(exiting)
		const animationCount = animations.length
		animateTextTo(exiting, 'exit')
		void Promise.all(
			animations
				.slice(animationCount)
				.map((animation) => animation.then(() => undefined)),
		).then(() => exiting.remove())
	}
	const animateIcon = (
		target: HTMLElement,
		direction: 'enter' | 'exit',
		position: string,
	) => {
		if (reduced.matches) {
			animations.push(
				animate(
					target,
					{ opacity: direction === 'enter' ? 1 : 0 },
					{ duration: 0.15 },
				),
			)
			return
		}
		if (direction === 'enter') target.style.width = '0px'
		animations.push(
			direction === 'enter'
				? animate(
						target,
						{
							width: [0, `${iconWidth}px`],
							opacity: [0, 1],
							scale: [0.7, 1],
							filter: ['blur(6px)', 'blur(0px)'],
						},
						buttonSwapSpring,
					)
				: animate(
						target,
						{
							width: [`${iconWidth}px`, 0],
							opacity: [1, 0],
							scale: [1, 0.7],
							filter: ['blur(0px)', 'blur(6px)'],
						},
						{ duration: 0.16, ease: easeOut },
					),
		)
		if (direction === 'exit') {
			target.style.position = 'absolute'
			target.style.insetBlockStart = '0'
			if (position === 'left') target.style.insetInlineStart = '0'
			else target.style.insetInlineEnd = '0'
		}
	}
	const exitPreviousIcons = (next: IconSnapshot[]) => {
		if (!content) return
		const nextKeys = new Set(next.map((icon) => icon.key))
		for (const snapshot of previousIcons) {
			if (nextKeys.has(snapshot.key)) continue
			const template = document.createElement('template')
			template.innerHTML = snapshot.element.outerHTML
			const exiting = template.content.firstElementChild
			if (!(exiting instanceof HTMLElement)) continue
			exiting.dataset.statefulExiting = ''
			content.appendChild(exiting)
			animateIcon(exiting, 'exit', snapshot.position)
			void animations[animations.length - 1]?.then(() => exiting.remove())
		}
	}
	const sync = () => {
		const id = ++generation
		const current = currentTextElement()
		const width = measure?.offsetWidth
		if (!current || !textSlot || width === undefined) return
		const nextIcons = content ? currentIcons(content) : []
		const changedText = !initialized || current.outerHTML !== previousText
		const nextKeys = new Set(nextIcons.map((icon) => icon.key))
		const changedIcons =
			initialized &&
			(previousIcons.some((icon) => !nextKeys.has(icon.key)) ||
				nextIcons.some(
					(icon) =>
						!previousIcons.some((previous) => previous.key === icon.key),
				))

		stopAnimations()
		if (changedText) exitPreviousText()
		if (content && changedIcons) exitPreviousIcons(nextIcons)
		if (reduced.matches || !initialized) {
			textSlot.style.width = `${width}px`
			if (initialized && changedText) animateTextTo(current, 'enter')
			if (initialized && changedIcons)
				for (const icon of nextIcons)
					animateIcon(icon.element, 'enter', icon.position)
		} else {
			animations.push(
				animate(textSlot, { width: `${width}px` }, buttonSwapSpring),
			)
			if (changedText) animateTextTo(current, 'enter')
			if (changedIcons)
				for (const icon of nextIcons)
					animateIcon(icon.element, 'enter', icon.position)
		}
		previousText = current.outerHTML
		previousIcons = nextIcons
		initialized = true
		void id
	}
	const reducedChanged = () => {
		if (!reduced.matches) return
		stopAnimations()
		sync()
	}

	reduced.addEventListener('change', reducedChanged)
	sync()
	options.onController?.({ sync })

	return () => {
		generation++
		stopAnimations()
		reduced.removeEventListener('change', reducedChanged)
	}
}
