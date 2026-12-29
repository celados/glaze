import { expect, test } from '../diagnostics'
import { claimed, hydrated, serverSection, watchWarnings } from '../hydration'

test('PieChart, RadarChart, RingChart, GaugeChart and FunnelChart hydrate without warnings', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'polar-charts')
	expect.soft(html.length).toBeGreaterThan(0)
	await hydrated(page)
	expect(await claimed(page, 'polar-charts')).toMatchObject({ connected: true })
	await page.getByRole('button', { name: 'Switch polar look' }).click()
	await expect(page.getByTestId('polar-charts').locator('> div')).toHaveCount(5)
	expect(warnings).toEqual([])
})
