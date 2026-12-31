import { expect, test } from '../diagnostics'
import { claimed, hydrated, serverSection, watchWarnings } from '../hydration'

test('VideoPlayer: server-renders region and controls, hydrates without warnings, toggles captions and speed', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'video-player')
	expect.soft(html).toContain('Hydrated clip')
	expect.soft(html).toContain('data-slot="video-player"')
	expect.soft(html).toContain('data-activated="false"')
	expect.soft(html).toContain('preload="none"')
	expect.soft(html).toContain('Opening')
	await hydrated(page)
	expect(await claimed(page, 'video-player')).toMatchObject({
		connected: true,
	})
	const player = page.getByTestId('hydrated-video-player')
	await player.scrollIntoViewIfNeeded()
	await expect(player).toHaveAttribute('data-activated', 'true')
	const speed = player.getByRole('button', { name: 'Playback speed 1x' })
	await speed.click()
	await expect(
		player.getByRole('button', { name: 'Playback speed 1.25x' }),
	).toBeVisible()
	const captionsBtn = player.getByRole('button', { name: 'Show captions' })
	await captionsBtn.click()
	await expect(
		player.getByRole('button', { name: 'Hide captions' }),
	).toHaveAttribute('aria-pressed', 'true')
	await expect(player.getByText('Hydrated caption line.')).toBeVisible()
	expect(warnings).toEqual([])
})
