import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'

import { openStory } from './story'

type StreamReport = {
	partialTableHeaders: string[]
	kept: number
	lost: string[]
	removedElements: number
	cls: number
	updates: number
}

// The stream contract: once a block is complete, later updates never replace
// it. The reply is replayed from the start; once the table's last row has
// arrived, the root's children except the growing tail are marked, and at the
// end every marked node must still be the same node in the document. Elements
// removed after that point and gone at the end, and the layout shift, are
// reported alongside (a wide block moving in and out of its scroll frame
// around each update is removed and put back, not replaced).
// (The same probe on whole-reply HTML set as `innerHTML` per update
// loses every marked block and removes ~650 elements.)
test('streaming keeps completed blocks and does not shift the layout', async ({
	page,
}) => {
	await openStory(page, 'fluid-markdown--streaming')
	const reply = page.getByTestId('reply')
	await expect(reply).not.toHaveAttribute('aria-busy', 'true', {
		timeout: 20_000,
	})

	await page.evaluate(() => {
		const root = document.querySelector<HTMLElement>('[data-testid="reply"]')!
		const state = {
			removed: new Set<Node>(),
			updates: 0,
			cls: 0,
			marked: [] as Element[],
			armed: false,
			partialTableHeaders: [] as string[],
		}
		;(window as unknown as { __md: typeof state }).__md = state
		new MutationObserver((records) => {
			state.updates++
			if (!state.armed) {
				// Sample every chunk. The first row is still receiving its format
				// cell and the second row has not started.
				const table = root.querySelector('table')
				const rows = table?.tBodies[0]?.rows
				if (
					root.getAttribute('aria-busy') === 'true' &&
					table?.tHead &&
					rows?.length === 1 &&
					rows[0].cells[0]?.textContent === '免费版' &&
					rows[0].cells[1]?.textContent === '200' &&
					!rows[0].cells[2]?.textContent?.includes('PDF')
				) {
					state.partialTableHeaders = Array.from(
						table.tHead.rows[0].cells,
						(cell) => cell.textContent,
					)
				}
				if (root.textContent?.includes('专业版')) {
					state.marked = [...root.children].slice(0, -2)
					state.armed = true
				}
				return
			}
			for (const record of records)
				for (const node of record.removedNodes)
					// Fade spans and the caret (both <span>) come and go by design.
					if (node.nodeType === 1 && node.nodeName !== 'SPAN')
						state.removed.add(node)
		}).observe(root, { childList: true, subtree: true, characterData: true })
		new PerformanceObserver((list) => {
			for (const entry of list.getEntries() as unknown as {
				value: number
				hadRecentInput: boolean
			}[])
				if (!entry.hadRecentInput && state.armed) state.cls += entry.value
		}).observe({ type: 'layout-shift' })
	})

	await page.getByRole('button', { name: 'Replay' }).click()
	await expect(reply).toHaveAttribute('aria-busy', 'true')
	await expect(reply).not.toHaveAttribute('aria-busy', 'true', {
		timeout: 20_000,
	})

	const report = await page.evaluate((): StreamReport => {
		const state = (
			window as unknown as {
				__md: {
					partialTableHeaders: string[]
					marked: Element[]
					removed: Set<Node>
					cls: number
					updates: number
				}
			}
		).__md
		return {
			partialTableHeaders: state.partialTableHeaders,
			kept: state.marked.filter((node) => node.isConnected).length,
			lost: state.marked
				.filter((node) => !node.isConnected)
				.map((node) => node.outerHTML.slice(0, 60)),
			removedElements: [...state.removed].filter((node) => !node.isConnected)
				.length,
			cls: state.cls,
			updates: state.updates,
		}
	})
	test
		.info()
		.annotations.push({ type: 'stream', description: JSON.stringify(report) })

	expect(report.partialTableHeaders).toEqual(['方案', '画框上限', '导出格式'])
	expect(report.kept).toBeGreaterThanOrEqual(3)
	expect(report.lost).toEqual([])
	expect(report.removedElements).toBeLessThan(10)
	expect(report.cls).toBeLessThan(0.01)
})

test('finished text renders every block kind with safe links', async ({
	page,
}) => {
	await openStory(page, 'fluid-markdown--finished')
	const reply = page.getByTestId('reply')
	await expect(
		reply.getByRole('heading', { name: '导出白板为 PDF' }),
	).toBeVisible()
	await expect(reply.getByRole('table')).toContainText('专业版')
	await expect(reply.locator('pre')).toContainText("format: 'pdf'")
	await expect(reply.getByRole('link', { name: '导出文档' })).toHaveAttribute(
		'href',
		'https://example.com/docs/export',
	)
	await expect(reply).not.toHaveAttribute('aria-busy', 'true')
})

test('renderMarkdown HTML on its own root has the same look', async ({
	page,
}) => {
	await openStory(page, 'fluid-markdown--server-html')
	const reply = page.getByTestId('reply')
	await expect(reply.getByRole('table')).toContainText('专业版')
	await expect(reply.locator('pre')).toContainText("format: 'pdf'")
	await expect(reply).toHaveCSS('white-space', 'normal')
	// A nested default root owns its spacing even inside an article.
	await reply.evaluate((root) => {
		root.parentElement!.style.setProperty('--md-heading-gap', '1.8em')
		root.parentElement!.style.setProperty('--md-hr-gap', '2em')
	})
	await expect(reply).toHaveCSS('--md-heading-gap', '1.4em')
	await expect(reply).toHaveCSS('--md-hr-gap', '1.5em')
})

test('a component inside an article keeps its own look', async ({ page }) => {
	await openStory(page, 'fluid-markdown--component-in-article')
	const reply = page.getByTestId('reply')
	const embed = page.getByTestId('embed')
	await expect(embed.getByRole('heading')).toHaveCSS('font-size', '13px')
	await expect(embed.getByRole('heading')).toHaveCSS('margin', '0px')
	for (const tag of ['ol', 'p'])
		await expect(embed.locator(tag)).toHaveCSS('margin', '0px')
	// The article's own elements still have its look, and a style on the root wins.
	const heading = reply.getByRole('heading', { name: 'Export limits' })
	await expect(heading).toHaveCSS('font-weight', '600')
	await expect(reply).toHaveCSS('font-size', '15px')
})

test('a table without a scroll frame keeps words whole and scrolls', async ({
	page,
}) => {
	await page.setViewportSize({ width: 360, height: 700 })
	await openStory(page, 'fluid-markdown--server-html')
	const table = page.getByTestId('reply').getByRole('table')
	await expect(table).toHaveCSS('scrollbar-width', 'none')
	await table.evaluate((node) => {
		for (const cell of node.querySelectorAll('th'))
			cell.textContent = 'Uninterruptedly'
	})
	const seen = await table.evaluate((node) => ({
		scrolls: node.scrollWidth > node.clientWidth,
		lines: [...node.querySelectorAll('th')].map((cell) => {
			const range = document.createRange()
			range.selectNodeContents(cell)
			return range.getClientRects().length
		}),
	}))
	expect(seen).toEqual({ scrolls: true, lines: [1, 1, 1] })
})

test('an island keeps its state across edits and follows accepts', async ({
	page,
}) => {
	await openStory(page, 'fluid-markdown--island')
	const reply = page.getByTestId('reply')
	const action = reply.getByRole('button', { name: /^转人工客服 · / })
	await expect(action).toHaveText('转人工客服 · 0')
	// The text fallback is hidden once the component is mounted.
	await expect(reply.locator('[hidden]')).toHaveText('转人工客服')
	await action.click()
	await action.click()
	// A paragraph before the fence and a new label: same id, same component.
	await page.getByRole('button', { name: 'Edit the reply' }).click()
	await expect(reply).toContainText('补充一句')
	await expect(reply.getByRole('button', { name: /^联系人工 · / })).toHaveText(
		'联系人工 · 2',
	)
	// `accepts` now rejects it: the component goes, the fallback text returns.
	await page.getByRole('button', { name: 'Close escalation' }).click()
	await expect(reply.getByRole('button', { name: /^联系人工 · / })).toHaveCount(
		0,
	)
	await expect(reply.getByText('转人工客服', { exact: true })).toBeVisible()
})

test('in a pre-wrap ChatMessage, blocks keep their own spacing', async ({
	page,
}) => {
	await openStory(page, 'fluid-markdown--in-chat-message')
	const reply = page.getByTestId('reply')
	// words' newlines between blocks must not become blank lines.
	await expect(reply).toHaveCSS('white-space', 'normal')
	const gaps = await reply
		.locator('ol > li')
		.evaluateAll((items) =>
			items
				.slice(1)
				.map(
					(item, i) =>
						item.getBoundingClientRect().top -
						items[i]!.getBoundingClientRect().bottom,
				),
		)
	expect(gaps.length).toBeGreaterThan(0)
	for (const gap of gaps) expect(gap).toBeLessThan(6)
	// Code keeps its own line breaks.
	await expect(reply.locator('pre code').first()).toHaveCSS(
		'white-space',
		'pre',
	)
})

// Reply prose reads at a reading ratio at both sizes: compact shrinks the
// type, not the leading, and a paragraph or list item gap stays clearly
// wider than the space between two lines (#391).
test('reply leading is a reading ratio at both sizes', async ({ page }) => {
	await openStory(page, 'fluid-markdown--cjk-reply')
	for (const [id, px] of [
		['reply-default', 13],
		['reply-compact', 12],
	] as const) {
		const reply = page.getByTestId(id)
		await expect(reply.locator('li').first()).toBeVisible()
		const m = await reply.evaluate((root) => {
			const style = getComputedStyle(root)
			const p = root.querySelector('p')!
			const li = root.querySelector('li + li')!
			return {
				size: parseFloat(style.fontSize),
				line: parseFloat(style.lineHeight),
				block: parseFloat(getComputedStyle(p).marginBlockEnd),
				item: parseFloat(getComputedStyle(li).marginBlockStart),
			}
		})
		expect(m.size).toBe(px)
		expect(m.line / m.size).toBeGreaterThanOrEqual(1.65)
		expect(m.block).toBeGreaterThanOrEqual(0.85 * px)
		expect(m.item).toBeGreaterThanOrEqual(0.35 * px)
	}
})

// Wide blocks scroll in Glaze's ScrollArea, not natively: each fence's <pre>
// and each table no longer scrolls itself, a ScrollArea viewport around it
// does (its native bar hidden), and
// the copy button still copies the fence's code. Streamed, the blocks end in
// their frames with the full text.
for (const story of ['wide-blocks', 'wide-blocks-streaming']) {
	test(`${story}: code and tables scroll in ScrollArea`, async ({
		page,
		context,
	}) => {
		await context.grantPermissions(['clipboard-read', 'clipboard-write'])
		await openStory(page, `fluid-markdown--${story}`)
		const reply = page.getByTestId('reply')
		await expect(reply).not.toHaveAttribute('aria-busy', 'true', {
			timeout: 20_000,
		})
		// Each block's scroller is the nearest ancestor that scrolls: a
		// ScrollArea viewport (native bar hidden), never the block itself.
		const frames = await reply.evaluate((root) =>
			[...root.querySelectorAll('pre, table')].map((block) => {
				let viewport = block.parentElement
				while (
					viewport &&
					viewport !== root &&
					!/auto|scroll/.test(getComputedStyle(viewport).overflowX)
				)
					viewport = viewport.parentElement
				const own = getComputedStyle(block)
				return {
					holds: block.tagName,
					blockScrolls: /auto|scroll/.test(own.overflowX + own.overflowY),
					inViewport: !!viewport && viewport !== root,
					overflowsX: !!viewport && viewport.scrollWidth > viewport.clientWidth,
					nativeBar:
						!!viewport && getComputedStyle(viewport).scrollbarWidth !== 'none',
				}
			}),
		)
		expect(frames).toEqual([
			{
				holds: 'PRE',
				blockScrolls: false,
				inViewport: true,
				overflowsX: true,
				nativeBar: false,
			},
			{
				holds: 'TABLE',
				blockScrolls: false,
				inViewport: true,
				overflowsX: true,
				nativeBar: false,
			},
			{
				holds: 'PRE',
				blockScrolls: false,
				inViewport: true,
				overflowsX: false,
				nativeBar: false,
			},
		])
		await expect(reply.locator('pre').last()).toContainText(
			'[export] frame 40/40 rendered',
		)
		await reply.getByRole('button', { name: /copy/i }).first().click()
		expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
			"orientation: 'landscape'",
		)
	})
}

// `size="article"` gives long-form prose 16px type, 1.75 leading and a roomier
// block, list and heading rhythm on both `<Markdown size="article" />` and
// `markdown({ size: 'article' })` static HTML, leaving default/compact untouched.
for (const story of ['article', 'server-html-article']) {
	test(`${story}: article size sets 16px, 1.75 leading and roomier block rhythm`, async ({
		page,
	}) => {
		await openStory(page, `fluid-markdown--${story}`)
		const reply = page.getByTestId('reply')
		await expect(reply).not.toHaveAttribute('aria-busy', 'true', {
			timeout: 20_000,
		})
		await expect(reply.locator('li').first()).toBeVisible()
		const m = await reply.evaluate((root) => {
			const style = getComputedStyle(root)
			const p = root.querySelector('p')!
			const li = root.querySelector('li + li')!
			const h2 = root.querySelector('h2')!
			const hr = root.querySelector('hr')!
			return {
				size: parseFloat(style.fontSize),
				line: parseFloat(style.lineHeight),
				block: parseFloat(getComputedStyle(p).marginBlockEnd),
				item: parseFloat(getComputedStyle(li).marginBlockStart),
				headingTop: parseFloat(getComputedStyle(h2).marginBlockStart),
				hrGap: parseFloat(getComputedStyle(hr).marginBlockStart),
			}
		})
		expect(m.size).toBe(16)
		expect(m.line / m.size).toBeCloseTo(1.75, 2)
		expect(m.block).toBeCloseTo(20, 0)
		expect(m.item).toBeCloseTo(8, 0)
		expect(m.headingTop).toBeGreaterThanOrEqual(32)
		expect(m.hrGap).toBeGreaterThanOrEqual(30)
	})
}

test('static code scrolls across a narrow article without a platform scrollbar', async ({
	page,
}) => {
	await page.setViewportSize({ width: 390, height: 844 })
	await openStory(page, 'fluid-markdown--server-html-article')
	const pre = page.getByTestId('reply').locator('pre')
	await expect(pre).toHaveCSS('scrollbar-width', 'none')
	expect(
		await pre.evaluate((el) => {
			el.scrollLeft = el.scrollWidth
			return el.scrollLeft
		}),
	).toBeGreaterThan(0)
})

test('static code actions copy and download source without line numbers, and detach', async ({
	page,
	context,
}) => {
	await context.grantPermissions(['clipboard-read', 'clipboard-write'])
	await openStory(page, 'fluid-markdown--server-html-article')
	const reply = page.getByTestId('reply')
	const copy = reply.getByRole('button', { name: 'Copy code' }).first()
	const code =
		'export function clamp(n: number, lo: number, hi: number) {\n  return n < lo ? lo : n > hi ? hi : n\n}\n'
	await copy.click()
	await expect(copy).toHaveText('Copied')
	expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(code)

	const download = page.waitForEvent('download')
	await reply.getByRole('button', { name: 'Download code' }).first().click()
	const file = await download
	expect(file.suggestedFilename()).toBe('code.ts')
	expect(readFileSync(await file.path(), 'utf8')).toBe(code)

	await copy.click()
	await expect(copy).toHaveText('Copied')
	await page.getByRole('button', { name: 'Detach actions' }).click()
	await expect(copy).toHaveText('Copy')
	await page.evaluate(() => navigator.clipboard.writeText('sentinel'))
	await copy.click()
	expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
		'sentinel',
	)
	await page.getByRole('button', { name: 'Attach actions' }).click()
	await copy.click()
	await expect(copy).toHaveText('Copied')
})
