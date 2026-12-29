import type { Locator, Page } from '@playwright/test'

import { expect, test } from '@playwright/test'

import { isAllowed } from '../diagnostics/allowlist'
import { collectFindings, type Finding } from '../diagnostics/sweep'
import { detachedElements, skipOnDevServer } from './leaks'
import { collectErrors, openStory, switchStory } from './story'

// File Input on UI SDK (docs/ui-sdk-migration/components/file-input.md): the
// picker, drops, pastes, the rows, limits, forms and Glaze's layering. The
// list's keys and names are the conformance contract
// (tests/conformance/file-input.contract.ts).

const story = (name: string) => `fluid-file-input--${name}`

// UI SDK's FileInputItem warns in dev (vercel-labs/ui#579): the sweep's
// allowlist entry (tests/diagnostics/allowlist.ts), one rule for every gate.

async function open(page: Page, name: string) {
	const errors = collectErrors(page)
	const findings: Finding[] = []
	collectFindings(page, () => name, findings)
	await openStory(page, story(name))
	return () => {
		expect(errors).toEqual([])
		expect(findings.filter((finding) => !isAllowed(finding))).toEqual([])
	}
}

const readout = (page: Page, name: string) =>
	page.locator(`[data-readout="${name}"]`)
const style = (locator: Locator, property: string) =>
	locator.evaluate((n, p) => getComputedStyle(n).getPropertyValue(p), property)
const file = (name: string, mimeType: string, bytes = 5) => ({
	name,
	mimeType,
	buffer: Buffer.alloc(bytes),
})
type Drag = { name: string; type: string; bytes?: number }
/** Dispatches a drag of files at the zone: `enter`, then `drop` or `leave`. */
const drag = (zone: Locator, event: string, files: Drag[]) =>
	zone.evaluate(
		(node, args) => {
			const data = new DataTransfer()
			for (const f of args.files)
				data.items.add(
					new File([new Uint8Array(f.bytes ?? 5)], f.name, { type: f.type }),
				)
			node.dispatchEvent(
				new DragEvent(args.event, {
					dataTransfer: data,
					bubbles: true,
					cancelable: true,
				}),
			)
		},
		{ event, files },
	)

test.describe('FileInput', () => {
	test('the picker adds files as rows with their name, size and remove button', async ({
		page,
	}) => {
		const done = await open(page, 'default')
		const list = page.getByRole('list', { name: 'Files' })
		await expect(list).toBeHidden()
		await page
			.locator('input[type="file"]')
			.setInputFiles([
				file('a.txt', 'text/plain', 1_200),
				file('b.png', 'image/png'),
			])
		await expect(readout(page, 'files')).toHaveText('a.txt, b.png')
		await expect(readout(page, 'reason')).toHaveText('picker')
		await expect(list.getByRole('listitem')).toHaveCount(2)
		await expect(list.getByRole('listitem').first()).toContainText('1.2 kB')
		await page.getByRole('button', { name: 'Remove a.txt' }).click()
		await expect(readout(page, 'files')).toHaveText('b.png')
		await expect(readout(page, 'reason')).toHaveText('remove-press')
		done()
	})

	test('files over the zone ring it in blue; a drop adds them', async ({
		page,
	}) => {
		const done = await open(page, 'default')
		const zone = page.locator('[data-slot="file-input-dropzone"]')
		const rest = await style(zone, 'box-shadow')
		const files = [{ name: 'c.txt', type: 'text/plain' }]
		await drag(zone, 'dragenter', files)
		await drag(zone, 'dragover', files)
		await expect(zone).toHaveAttribute('data-drag-accept', '')
		await expect.poll(() => style(zone, 'box-shadow')).not.toBe(rest)
		await drag(zone, 'drop', files)
		await expect(readout(page, 'files')).toHaveText('c.txt')
		await expect(readout(page, 'reason')).toHaveText('drop')
		await expect(zone).not.toHaveAttribute('data-dragging', '')
		done()
	})

	test('a type the input refuses rings the zone in danger and is rejected on drop', async ({
		page,
	}) => {
		const done = await open(page, 'limits')
		const zone = page.locator('[data-slot="file-input-dropzone"]')
		const files = [{ name: 'notes.txt', type: 'text/plain' }]
		await drag(zone, 'dragenter', files)
		await drag(zone, 'dragover', files)
		await expect(zone).toHaveAttribute('data-drag-reject', '')
		const reject = await style(zone, 'box-shadow')
		await drag(zone, 'drop', files)
		await expect(readout(page, 'rejected')).toHaveText('notes.txt: file-type')
		await drag(zone, 'dragenter', [{ name: 'a.png', type: 'image/png' }])
		await drag(zone, 'dragover', [{ name: 'a.png', type: 'image/png' }])
		await expect(zone).toHaveAttribute('data-drag-accept', '')
		await expect.poll(() => style(zone, 'box-shadow')).not.toBe(reject)
		done()
	})

	test('limits: too large and too many are rejected with their reasons', async ({
		page,
	}) => {
		const done = await open(page, 'limits')
		await page
			.locator('input[type="file"]')
			.setInputFiles([
				file('a.png', 'image/png'),
				file('huge.png', 'image/png', 2_000_000),
				file('b.png', 'image/png'),
				file('c.png', 'image/png'),
			])
		await expect(readout(page, 'rejected')).toHaveText(
			'huge.png: file-too-large; c.png: too-many-files',
		)
		await expect(
			page.getByRole('list', { name: 'Files' }).getByRole('listitem'),
		).toHaveCount(2)
		done()
	})

	test('one file: a new one replaces it', async ({ page }) => {
		const done = await open(page, 'single')
		const input = page.locator('input[type="file"]')
		await input.setInputFiles([file('first.pdf', 'application/pdf')])
		await expect(readout(page, 'files')).toHaveText('first.pdf')
		await input.setInputFiles([file('second.pdf', 'application/pdf')])
		await expect(readout(page, 'files')).toHaveText('second.pdf')
		done()
	})

	test('pasting files while focus is in the zone adds them', async ({
		page,
	}) => {
		const done = await open(page, 'default')
		const trigger = page.getByRole('button', { name: 'Browse files' })
		await trigger.focus()
		await trigger.evaluate((node) => {
			const data = new DataTransfer()
			data.items.add(new File(['x'], 'shot.png', { type: 'image/png' }))
			node.dispatchEvent(
				new ClipboardEvent('paste', {
					clipboardData: data,
					bubbles: true,
					cancelable: true,
				}),
			)
		})
		await expect(readout(page, 'files')).toHaveText('shot.png')
		await expect(readout(page, 'reason')).toHaveText('paste')
		done()
	})

	test('rows: long names truncate; the list is one tab stop with a whole focus ring; arrows move, Delete removes', async ({
		page,
	}) => {
		const done = await open(page, 'with-files')
		const row = (text: string) =>
			page.getByRole('listitem').filter({ hasText: text })
		const name = row('archive-with').locator('span').first()
		expect(await style(name, 'text-overflow')).toBe('ellipsis')
		expect(await name.evaluate((n) => n.scrollWidth > n.clientWidth)).toBe(true)
		await page.getByRole('button', { name: 'Browse files' }).focus()
		await page.keyboard.press('Tab')
		await expect(row('quarterly-report.pdf')).toBeFocused()
		expect(await style(row('quarterly-report.pdf'), 'outline-style')).toBe(
			'solid',
		)
		expect(await style(row('quarterly-report.pdf'), 'overflow')).toBe('visible')
		await page.keyboard.press('ArrowDown')
		await expect(row('team-photo.jpg')).toBeFocused()
		await page.keyboard.press('ArrowDown')
		await page.keyboard.press('Delete')
		await expect(row('notes.txt')).toHaveCount(0)
		await expect(row('archive-with')).toBeFocused()
		await page.keyboard.press('Home')
		await expect(row('quarterly-report.pdf')).toBeFocused()
		// One tab stop: Tab leaves the list.
		await page.keyboard.press('Tab')
		await expect(row('quarterly-report.pdf')).not.toBeFocused()
		await expect(row('team-photo.jpg')).not.toBeFocused()
		done()
	})

	test('disabled is dimmed, takes no drops and no removals', async ({
		page,
	}) => {
		const done = await open(page, 'disabled')
		const root = page.locator('[data-slot="file-input"]')
		expect(await style(root, 'opacity')).toBe('0.5')
		const zone = page.locator('[data-slot="file-input-dropzone"]')
		await drag(zone, 'dragenter', [{ name: 'x.txt', type: 'text/plain' }])
		await expect(zone).not.toHaveAttribute('data-dragging', '')
		await expect(
			page.getByRole('button', { name: 'Remove locked.pdf' }),
		).toBeDisabled()
		done()
	})

	test('a form submits the files under the name; required blocks an empty one; Reset clears', async ({
		page,
	}) => {
		const done = await open(page, 'form')
		await page.getByRole('button', { name: 'Send' }).click()
		await expect(readout(page, 'submitted')).toHaveText('none')
		await page
			.locator('input[type="file"]')
			.setInputFiles([
				file('one.txt', 'text/plain'),
				file('two.txt', 'text/plain'),
			])
		await page.getByRole('button', { name: 'Send' }).click()
		await expect(readout(page, 'submitted')).toHaveText(
			'attachments=one.txt&attachments=two.txt',
		)
		await page.getByRole('button', { name: 'Reset' }).click()
		await expect(page.getByRole('listitem')).toHaveCount(0)
		done()
	})

	test('a controller adds and clears files from outside', async ({ page }) => {
		const done = await open(page, 'controller')
		await page.getByRole('button', { name: 'Add a CSV' }).click()
		await expect(readout(page, 'files')).toHaveText('added.csv')
		await page.getByRole('button', { name: 'Clear all' }).click()
		await expect(readout(page, 'files')).toHaveText('none')
		done()
	})

	test('composed from the layers: the same picker, rows and removal as the pre-bound input', async ({
		page,
	}) => {
		const done = await open(page, 'composed-from-the-layers')
		const inputs = page.locator('input[type="file"]')
		for (const [index, list] of [
			'Composed files',
			'Pre-bound files',
		].entries()) {
			await inputs
				.nth(index)
				.setInputFiles([file(`${index}.txt`, 'text/plain')])
			const rows = page.getByRole('list', { name: list }).getByRole('listitem')
			await expect(rows).toHaveCount(1)
			await page.getByRole('button', { name: `Remove ${index}.txt` }).click()
			await expect(rows).toHaveCount(0)
		}
		done()
	})

	test('unmounting leaves no file input alive', async ({ page }) => {
		const done = await open(page, 'with-files')
		await skipOnDevServer(page)
		for (let round = 0; round < 5; round++) {
			await switchStory(page, 'fluid-button--variants')
			await page.waitForFunction(
				() => !document.querySelector('[data-slot="file-input"]'),
			)
			await switchStory(page, story('with-files'))
			await page.waitForFunction(
				() => !!document.querySelector('[data-slot="file-input"]'),
			)
		}
		await switchStory(page, 'fluid-button--variants')
		await page.waitForFunction(
			() => !document.querySelector('[data-slot="file-input"]'),
		)
		await expect
			.poll(() => detachedElements(page, '[data-slot^="file-input"]'))
			.toBe(0)
		done()
	})
})
