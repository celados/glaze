import { expect, test } from '../diagnostics'
import { claimed, hydrated, watchWarnings } from '../hydration'

// The header's JSX meta is read once (its test and its body share it); the
// label is drawn twice on purpose (a ghost reserves the semibold width), and
// both copies claim their server nodes. With `running`, UI SDK gets `open`
// alone, never `open` and `defaultOpen`.
test('ThinkingSteps: a JSX label and meta hydrate on the server nodes, and running passes one open prop', async ({
	page,
}) => {
	const warnings = watchWarnings(page)
	const sdk: string[] = []
	page.on('console', (message) => {
		if (message.text().includes('[ui-sdk]')) sdk.push(message.text())
	})
	await hydrated(page)
	expect(await claimed(page, 'thinking-steps')).toMatchObject({
		connected: true,
	})
	const header = page.getByTestId('thinking-header')
	await expect(header.locator('b')).toHaveCount(1)
	await expect(header.locator('i')).toHaveCount(2)
	await expect(header).toHaveAttribute('aria-expanded', 'false')
	await header.click()
	await expect(header).toHaveAttribute('aria-expanded', 'true')
	expect(sdk).toEqual([])
	expect(warnings).toEqual([])
})
