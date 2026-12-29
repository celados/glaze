import { expect } from '@playwright/test'

export async function verifyLayoutConsumer(page) {
	const fixture = page.getByTestId('packed-layout')
	const withList = fixture.getByTestId('tabs-with-list')
	const panel = withList.getByRole('tabpanel')
	await expect(panel).toHaveCSS('margin-top', '0px')
	// The panel starts at the list's margin box: the subtle list's -4px block
	// margin (room for the focus ring) pulls that box inside its border box.
	const list = withList.getByRole('tablist')
	const listBox = await list.boundingBox()
	const marginBottom = await list.evaluate((el) =>
		Number.parseFloat(getComputedStyle(el).marginBottom),
	)
	expect(
		(await panel.boundingBox()).y - listBox.y - listBox.height - marginBottom,
	).toBe(0)
	await withList.getByRole('tab', { name: 'Second panel' }).click()
	// UI SDK unmounts the leaving panel; address the new one.
	await expect(
		withList.getByRole('tabpanel', { name: 'Second panel' }),
	).toHaveText('Second content')
	await expect(withList.getByRole('tabpanel')).toHaveCount(1)
	const standalone = fixture.getByTestId('tabs-without-list')
	await expect(standalone.getByRole('tabpanel')).toHaveCSS('margin-top', '0px')
	expect((await standalone.getByRole('tabpanel').boundingBox()).y).toBe(
		(await standalone.boundingBox()).y,
	)
}
