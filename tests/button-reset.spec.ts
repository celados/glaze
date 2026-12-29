import { test, expect } from '@playwright/test'

import { storyUrl } from './storybook/story'

test('disabling or disposing a pressed button cannot revive its cached scale', async ({
	page,
}) => {
	// The metallic button keeps the beUI press-scale attachment.
	await page.goto(storyUrl('patterns-effects-metallic-button--default'))
	const result = await page
		.getByRole('button', { name: 'Continue', exact: true })
		.evaluate(async (button: HTMLButtonElement) => {
			const frame = () => new Promise(requestAnimationFrame)
			const press = async () => {
				button.dispatchEvent(
					new PointerEvent('pointerdown', { button: 0, pointerId: 7 }),
				)
				await new Promise((resolve) => setTimeout(resolve, 150))
				return new DOMMatrixReadOnly(getComputedStyle(button).transform).a
			}
			const sample = async () => {
				const values: number[] = []
				for (let i = 0; i < 5; i++) {
					await frame()
					values.push(
						new DOMMatrixReadOnly(getComputedStyle(button).transform).a,
					)
				}
				return values
			}
			const pressed = await press()
			button.disabled = true
			await frame()
			const disabled = await sample()
			button.disabled = false
			const enabled = await sample()
			await press()
			// Switching to another story disposes the real owner (framework cleanup).
			;(
				window as unknown as {
					__STORYBOOK_PREVIEW__: {
						channel: { emit: (...args: unknown[]) => void }
					}
				}
			).__STORYBOOK_PREVIEW__.channel.emit('setCurrentStory', {
				storyId: 'patterns-agents-todo-list--default',
				viewMode: 'story',
			})
			// Storybook loads the next story before it disposes this one.
			for (let i = 0; i < 600 && button.isConnected; i++) await frame()
			if (button.isConnected) throw new Error('the story was not disposed')
			const detached: string[] = []
			for (let i = 0; i < 5; i++) {
				await frame()
				detached.push(button.style.transform)
			}
			return { pressed, disabled, enabled, detached }
		})
	expect(result.pressed).toBeLessThan(0.99)
	expect(
		[...result.disabled, ...result.enabled].every(
			(scale) => Math.abs(scale - 1) < 0.001,
		),
	).toBe(true)
	expect(
		result.detached.every(
			(transform) => transform === '' || transform === 'none',
		),
	).toBe(true)
})
