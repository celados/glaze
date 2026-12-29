import { expect, test } from '../diagnostics'
import {
	claimed,
	held,
	hydrateNow,
	serverSection,
	watchWarnings,
} from '../hydration'

test('radial hydration preserves the selected SVG through data, size and controlled selection updates', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'radial-chart')
	expect(html).toContain('transform="rotate(135)"')
	await held(page)
	const fixture = page.getByTestId('radial-hydration-chart')
	const svg = fixture.locator('svg')
	await expect(svg).toBeVisible()
	const original = await svg.elementHandle()
	const writes = await svg
		.locator('[data-radial-scrubber]')
		.evaluateHandle((scrubber) => {
			const records: MutationRecord[] = []
			const observer = new MutationObserver((batch) => records.push(...batch))
			observer.observe(scrubber, {
				attributes: true,
				attributeFilter: ['transform'],
			})
			return () => {
				observer.disconnect()
				return records.length
			}
		})
	await hydrateNow(page)
	expect(await writes.evaluate((count) => count())).toBe(1)
	expect(await claimed(page, 'radial-chart')).toMatchObject({
		count: 2,
		connected: true,
	})
	await svg.focus()
	await expect(fixture.getByText('Beta', { exact: true })).toBeVisible()
	await page.keyboard.press('u')
	await expect(svg).toHaveAttribute('viewBox', '-320 -320 640 640')
	await expect(svg).toBeFocused()
	expect(await svg.evaluate((node, before) => node === before, original)).toBe(
		true,
	)
	const artwork = await svg.evaluateHandle((node) => [
		...node.querySelectorAll('*'),
	])
	for (const part of ['mark', 'scrubber', 'cursor', 'now'])
		expect(await svg.locator(`[data-radial-${part}]`).count()).toBeGreaterThan(
			0,
		)
	const overlay = fixture.locator('[data-overlay-initial]')
	await expect(overlay).toHaveText('1')
	const overlayBefore = await overlay.elementHandle()
	await fixture
		.getByRole('button', { name: 'Reset radial selection', exact: true })
		.dispatchEvent('click')
	await expect(fixture.getByText('Alpha', { exact: true })).toBeVisible()
	await expect(overlay).toHaveText('0')
	await expect(overlay).toHaveAttribute('data-overlay-initial', '1')
	expect(
		await overlay.evaluate((node, before) => node === before, overlayBefore),
	).toBe(true)
	expect(
		await svg.evaluate((node, before) => {
			const after = [...node.querySelectorAll('*')]
			return (
				after.length === before.length &&
				after.every((child, i) => child === before[i])
			)
		}, artwork),
	).toBe(true)
	await page.keyboard.press('ArrowRight')
	await expect(fixture.getByText('Beta', { exact: true })).toBeVisible()
	expect(warnings).toEqual([])
})

test('radial motion rebinds rebuilt artwork while a bin and legend item are selected', async ({
	page,
}) => {
	await held(page)
	await hydrateNow(page)
	const fixture = page.getByTestId('radial-hydration-chart')
	const svg = fixture.locator('svg')
	const scrubber = svg.locator('[data-radial-scrubber]')
	const cursor = svg.locator('[data-radial-cursor]')
	const mark = (bin: number, series: number) =>
		svg.locator(
			`[data-radial-bin="${bin}"][data-radial-series-mark="${series}"]`,
		)
	await fixture
		.getByRole('button', { name: 'Reset radial selection', exact: true })
		.dispatchEvent('click')
	const legend = fixture
		.locator('[data-slot="legend"]')
		.getByRole('button', { name: /value/ })
	await legend.focus()
	await expect(mark(0, 0)).toHaveAttribute('opacity', '1')
	await expect(mark(0, 1)).toHaveAttribute('opacity', '0.35')
	const cursorBefore = await cursor.getAttribute('cx')
	expect(cursorBefore).not.toBeNull()
	for (const action of ['Add axis', 'Rename radial chart']) {
		const before = await scrubber.elementHandle()
		await fixture
			.getByRole('button', { name: action, exact: true })
			.dispatchEvent('click')
		await expect(cursor).toHaveAttribute('opacity', '1')
		await expect(cursor).toHaveAttribute('cx', cursorBefore!)
		await expect(scrubber).toHaveAttribute('transform', 'rotate(45)')
		await expect(mark(1, 0)).toHaveAttribute('opacity', '0.35')
		await expect(mark(0, 0)).toHaveAttribute('opacity', '1')
		await expect(mark(0, 1)).toHaveAttribute('opacity', '0.35')
		await expect(legend).toBeFocused()
		expect(
			await scrubber.evaluate((node, previous) => node === previous, before),
		).toBe(false)
	}
})

test('radial clears derived bin selection and legend focus when their inputs disappear', async ({
	page,
}) => {
	await held(page)
	await hydrateNow(page)
	const fixture = page.getByTestId('radial-hydration-chart')
	const host = fixture.locator('[data-gc-radial]')
	const svg = host.locator('svg')
	const click = (name: string) =>
		fixture.getByRole('button', { name, exact: true }).dispatchEvent('click')
	const mark = svg.locator('[data-radial-bin="0"][data-radial-series-mark="0"]')
	const cursor = svg.locator('[data-radial-cursor]')
	const legend = fixture.locator('[data-slot="legend"]')
	await click('Use local selection')
	await svg.focus()
	await page.keyboard.press('End')
	await expect(host).toHaveAttribute('data-radial-hover', '3')
	await expect(cursor).toHaveAttribute('opacity', '1')
	await click('Shorten data')
	await expect(host).not.toHaveAttribute('data-radial-hover')
	await expect(cursor).toHaveAttribute('opacity', '0')
	await expect(fixture.getByText('All bins', { exact: true })).toBeVisible()
	await page.keyboard.press('Home')
	await expect(host).toHaveAttribute('data-radial-hover', '0')
	await click('Empty data')
	await expect(host).not.toHaveAttribute('data-radial-hover')
	await expect(fixture.getByText('All bins', { exact: true })).toBeVisible()

	await page.reload()
	await hydrateNow(page)
	await click('Use local selection')
	await legend
		.getByRole('button', { name: /comparison/ })
		.dispatchEvent('mouseenter')
	await expect(mark).toHaveAttribute('opacity', '0.35')
	await click('Drop comparison')
	await expect(mark).toHaveAttribute('opacity', '1')
	await expect(legend).not.toHaveAttribute('data-hovered-any')

	await page.reload()
	await hydrateNow(page)
	await click('Use local selection')
	await legend
		.getByRole('button', { name: /comparison/ })
		.dispatchEvent('mouseenter')
	await expect(mark).toHaveAttribute('opacity', '0.35')
	await click('Remove legend')
	await expect(legend).toHaveCount(0)
	await expect(mark).toHaveAttribute('opacity', '1')
})
