import { expect, test } from '../diagnostics'
import { claimed, hydrated, serverSection, watchWarnings } from '../hydration'

// TableEmpty's title, description and action are JSX: each is rendered once,
// so the client claims the server's nodes and the action works after
// hydration (a second read built a detached, dead copy).
test('TableEmpty: its JSX slots hydrate once and the action stays live', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'table')
	expect.soft(html.match(/Invite member/g)).toHaveLength(1)
	await hydrated(page)
	expect(await claimed(page, 'table')).toMatchObject({ connected: true })
	const section = page.getByTestId('hydration-table')
	await expect(
		section.getByRole('button', { name: 'Invite member' }),
	).toHaveCount(1)
	await expect(section.getByText('No members yet')).toHaveCount(1)
	await expect(
		section.getByText('People you invite show up here.'),
	).toHaveCount(1)
	await section.getByRole('button', { name: 'Invite member' }).click()
	await expect(page.getByTestId('table-invites')).toHaveText('1')
	expect(warnings).toEqual([])
})
