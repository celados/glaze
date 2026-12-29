import { expect, test } from '../diagnostics'
import { claimed, hydrated, serverSection, watchWarnings } from '../hydration'

test('ChatMessage: server-renders user and assistant messages with attachments; conditional props hydrate', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'chat-message')
	expect.soft(html).toContain('Summarize the release notes.')
	expect.soft(html).toContain('Wednesday 6:08 PM')
	expect.soft(html).toContain('Here is the summary.')
	await hydrated(page)
	expect(await claimed(page, 'chat-message')).toMatchObject({ connected: true })
	const message = page.getByTestId('chat-conditional')
	await expect(message).toContainText('Wednesday 6:08 PM')
	await page.getByRole('button', { name: 'Compact chat' }).click()
	await expect(message).not.toContainText('Wednesday 6:08 PM')
	expect(warnings).toEqual([])
})
