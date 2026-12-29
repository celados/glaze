import { expect, test, type Page } from '@playwright/test'

import { storyUrl } from './story'

// ImageReveal (patterns/effects/image-reveal) through ImagePreview in
// stories/previews/visual-effects-preview.tsx; restored from 0b602f58^
// tests/visual-effects.spec.ts. The reveal is found by its busy state inside
// the preview; its first canvas is the shader.

const reveal = (page: Page) =>
	page.getByTestId('image-reveal-preview').locator('[aria-busy]')
const shader = (page: Page) => reveal(page).locator('canvas').first()

for (const preset of ['organic', 'mechanic', 'sweep']) {
	test(`image ${preset} reveals, regenerates and handles failure`, async ({
		page,
	}) => {
		const errors: string[] = []
		page.on('pageerror', (error) => errors.push(error.message))
		await page.goto(storyUrl('patterns-agents-image-reveal--controls'))
		const root = reveal(page)
		// The shader runs only on GPU-accelerated WebGL; on software GL (GPU-less
		// CI) the component keeps the native image by design
		// (covered by the software WebGL tests below). Probe the browser here and
		// require the component to agree before skipping the shader path.
		const hardwareWebGL = await page.evaluate(() => {
			const gl = document
				.createElement('canvas')
				.getContext('webgl2', { failIfMajorPerformanceCaveat: true })
			if (!gl) return false
			const info = gl.getExtension('WEBGL_debug_renderer_info')
			const renderer = info
				? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
				: ''
			gl.getExtension('WEBGL_lose_context')?.loseContext()
			return !/swiftshader|llvmpipe|softpipe|software|basic render/i.test(
				renderer,
			)
		})
		if (!hardwareWebGL) {
			await expect(shader(page)).toBeHidden()
			test.skip(true, 'The reveal shader needs hardware WebGL')
		}
		await page.getByRole('combobox', { name: 'Image effect' }).click()
		await page
			.getByRole('option', {
				name: preset[0]!.toUpperCase() + preset.slice(1),
			})
			.click()
		await expect(root).toHaveAttribute('aria-busy', 'true')
		// Actual painted pixels distinguish a working shader from a silent native fallback.
		await expect
			.poll(() =>
				shader(page).evaluate((canvas: HTMLCanvasElement) =>
					canvas
						.getContext('2d')!
						.getImageData(0, 0, canvas.width, canvas.height)
						.data.some((value, index) => index % 4 === 3 && value > 0),
				),
			)
			.toBe(true)
		await page
			.getByRole('button', { name: 'Reveal image', exact: true })
			.click()
		await expect(root).toHaveAttribute('aria-busy', 'false', {
			timeout: 15000,
		})
		await expect(
			page.getByRole('img', {
				name: 'Layered green mountains beneath a pale sun',
			}),
		).toBeVisible()
		await page.getByRole('button', { name: 'Regenerate', exact: true }).click()
		await expect(root).toHaveAttribute('aria-busy', 'true')
		await page.getByRole('button', { name: 'Broken image' }).click()
		await expect(root).toHaveAttribute('aria-busy', 'false')
		await expect(
			page.getByText('Image unavailable', { exact: true }),
		).toBeVisible()
		await page.getByRole('button', { name: 'Toggle mount' }).click()
		await expect(root).toHaveCount(0)
		expect(errors).toEqual([])
	})
}

test('image reduced motion and unavailable WebGL keep the native result', async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: 'reduce' })
	await page.goto(
		storyUrl('patterns-agents-image-reveal--default', { theme: 'dark' }),
	)
	const root = reveal(page)
	await expect(root).toHaveCSS('color-scheme', 'dark')
	await page.getByRole('button', { name: 'Reveal image', exact: true }).click()
	await expect(root).toHaveAttribute('aria-busy', 'false')
	await expect(shader(page)).toBeHidden()
	await page.emulateMedia({ reducedMotion: 'no-preference' })
	await page.addInitScript(() => {
		const original = HTMLCanvasElement.prototype.getContext
		HTMLCanvasElement.prototype.getContext = function (
			this: HTMLCanvasElement,
			name: string,
			...args: unknown[]
		) {
			if (name.startsWith('webgl')) return null
			return original.call(this, name as '2d', ...args)
		} as typeof original
	})
	await page.reload()
	await page.getByRole('button', { name: 'Reveal image', exact: true }).click()
	await expect(root).toHaveAttribute('aria-busy', 'false')
	await expect(root.locator('img')).toBeVisible()
})

// Software rasterizers run the reveal shader on the CPU; ImageReveal's first frame then
// blocks the main thread for ~28s. Both detection signals must keep the
// native image and never create the WebGL renderer.
for (const signal of ['performance caveat', 'software renderer string']) {
	test(`image stays static on software WebGL (${signal})`, async ({ page }) => {
		await page.addInitScript((signal) => {
			const original = HTMLCanvasElement.prototype.getContext
			let renderersCreated = 0
			;(window as { __glContexts?: () => number }).__glContexts = () =>
				renderersCreated
			HTMLCanvasElement.prototype.getContext = function (
				this: HTMLCanvasElement,
				name: string,
				...args: unknown[]
			) {
				if (name.startsWith('webgl')) {
					const attributes = args[0] as WebGLContextAttributes | undefined
					if (
						signal === 'performance caveat' &&
						attributes?.failIfMajorPerformanceCaveat
					)
						return null
					// Anything but the capability probe is a renderer being built.
					if (!attributes?.failIfMajorPerformanceCaveat) renderersCreated++
				}
				return original.call(this, name as '2d', ...args)
			} as typeof original
			if (signal === 'software renderer string') {
				const getParameter = WebGL2RenderingContext.prototype.getParameter
				WebGL2RenderingContext.prototype.getParameter = function (
					this: WebGL2RenderingContext,
					parameter: number,
				) {
					// UNMASKED_RENDERER_WEBGL
					if (parameter === 0x9246)
						return 'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)'
					return getParameter.call(this, parameter)
				}
			}
		}, signal)
		await page.goto(storyUrl('patterns-agents-image-reveal--default'))
		const root = reveal(page)
		await expect(shader(page)).toBeHidden()
		await page
			.getByRole('button', { name: 'Reveal image', exact: true })
			.click()
		await expect(root).toHaveAttribute('aria-busy', 'false')
		await expect(root.locator('img')).toBeVisible()
		expect(
			await page.evaluate(() =>
				(window as { __glContexts?: () => number }).__glContexts!(),
			),
		).toBe(0)
	})
}

test('image ignores a stale source and cancels work on unmount', async ({
	page,
}) => {
	let release: (() => void) | undefined
	const held = new Promise<void>((resolve) => {
		release = resolve
	})
	await page.route('**/slow-image.svg', async (route) => {
		await held
		await route.fulfill({
			contentType: 'image/svg+xml',
			body: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"><rect width="20" height="20" fill="red"/></svg>',
		})
	})
	await page.emulateMedia({ reducedMotion: 'reduce' })
	await page.goto(storyUrl('patterns-agents-image-reveal--controls'))
	const root = reveal(page)
	await page.getByRole('button', { name: 'Slow image', exact: true }).click()
	await expect(root).toHaveAttribute('aria-busy', 'true')
	await page.getByRole('button', { name: 'Ready image', exact: true }).click()
	await expect(root).toHaveAttribute('aria-busy', 'false')
	release!()
	await page.waitForTimeout(150)
	await expect(root.locator('img')).toHaveAttribute('src', /^data:image/)
	await expect(root).toHaveAttribute('aria-busy', 'false')
	await page.emulateMedia({ reducedMotion: 'no-preference' })
	await page.getByRole('button', { name: 'Regenerate', exact: true }).click()
	const canvas = await shader(page).elementHandle()
	await page.getByRole('button', { name: 'Toggle mount', exact: true }).click()
	const frame = await canvas!.evaluate((node: HTMLCanvasElement) =>
		node.toDataURL(),
	)
	await page.waitForTimeout(200)
	expect(
		await canvas!.evaluate((node: HTMLCanvasElement) => node.toDataURL()),
	).toBe(frame)
	await page.getByRole('button', { name: 'Toggle mount', exact: true }).click()
	await expect(root).toHaveAttribute('aria-busy', 'true')
})
