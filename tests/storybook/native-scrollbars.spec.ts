import { expect, test } from '@playwright/test'

import { loadStory } from '../diagnostics/sweep'
import {
	EXEMPT_SELECTOR,
	findNativeScrollbars,
	nativeScrollbars,
	nativeScrollbarsInPopups,
	SCROLLBAR_LAUNCH,
} from '../native-scrollbars'

// The native scrollbar sweep (tests/native-scrollbars.ts): every story is
// loaded and checked, then its popup triggers are opened one at a time and the
// open popup checked, once at the default viewport and once in a short one
// (SHORT), where a popup's body has to scroll; any element showing the
// platform's scrollbar fails. The browser lays out classic scrollbars
// (SCROLLBAR_LAUNCH), whose gutters the check measures.
// Scrolling regions use Glaze's ScrollArea (AGENTS.md, Standing rules). The
// stories are split into CHUNKS tests so CI's `--shard` spreads them, each
// driving PAGES pages at once; GLAZE_SWEEP_ONLY (a regex over story ids)
// narrows a local run.

const CHUNKS = 8
const PAGES = 4
const SHORT = { width: 650, height: 260 }
const only = process.env.GLAZE_SWEEP_ONLY

test.use({ launchOptions: SCROLLBAR_LAUNCH })

for (let chunk = 0; chunk < CHUNKS; chunk++) {
	test(`no story shows a native scrollbar (${chunk + 1}/${CHUNKS})`, async ({
		context,
		request,
	}) => {
		test.setTimeout(0)
		const index = (await (await request.get('/index.json')).json()) as {
			entries: Record<string, { type: string; id: string; tags?: string[] }>
		}
		const stories = Object.values(index.entries).filter(
			(entry) => entry.type === 'story',
		)
		const tagsOf = new Map(stories.map((entry) => [entry.id, entry.tags ?? []]))
		const queue = stories
			.map((entry) => entry.id)
			.filter((id) => !only || new RegExp(only).test(id))
			.sort()
			.filter((_, at) => at % CHUNKS === chunk)
		const found: string[] = []
		const errors: string[] = []
		await Promise.all(
			Array.from({ length: PAGES }, async () => {
				const page = await context.newPage()
				for (let id = queue.shift(); id; id = queue.shift()) {
					try {
						await loadStory(page, id, tagsOf.get(id))
						await page.waitForTimeout(150)
						const hits = [
							...(await nativeScrollbars(page)),
							...(await nativeScrollbarsInPopups(page, 4)),
						]
						const size = page.viewportSize()!
						await page.setViewportSize(SHORT)
						for (const hit of await nativeScrollbarsInPopups(page, 4))
							hits.push({ ...hit, at: `short viewport: ${hit.at}` })
						await page.setViewportSize(size)
						for (const hit of hits) found.push(`${id}: ${hit.at} (${hit.axes})`)
					} catch (error) {
						errors.push(`${id}: ${(error as Error).message.split('\n')[0]}`)
					}
				}
				await page.close()
			}),
		)
		if (found.length) console.log(found.join('\n'))
		expect(found).toEqual([])
		expect(errors).toEqual([])
	})
}

// The detector's own claims, on a plain page (no story): each case is one
// element, and the check must see exactly the ones that show a bar.
test('the detector: an overflowing native scroller is found, by a pixel too; hidden bars (scrollbar-width, ::-webkit-scrollbar), fitting content, editors and the page are not', async ({
	page,
}) => {
	const box = 'height: 40px; width: 120px;'
	const tall = '<div style="height: 200px"></div>'
	await page.setContent(`
		<div id="auto" style="${box} overflow-y: auto">${tall}</div>
		<div id="thin" style="${box} overflow: auto; scrollbar-width: thin">${tall}</div>
		<div id="always" style="${box} overflow-y: scroll"></div>
		<div id="one-px" style="height: 40px; width: 120px; overflow-y: auto; border: 1px solid"><div style="height: 41px"></div></div>
		<div id="sideways" style="${box} overflow-x: auto; white-space: nowrap">${'x'.repeat(200)}</div>
		<div id="hidden-bar" style="${box} overflow-y: auto; scrollbar-width: none">${tall}</div>
		<style>#webkit-hidden::-webkit-scrollbar { display: none }</style>
		<div id="webkit-hidden" style="${box} overflow-y: auto">${tall}</div>
		<div id="fits" style="${box} overflow-y: auto">short</div>
		<div id="clipped" style="${box} overflow: hidden">${tall}</div>
		<div id="invisible" style="${box} overflow-y: auto; visibility: hidden">${tall}</div>
		<textarea id="editor" style="${box}">${'line\n'.repeat(20)}</textarea>
		<div data-native-scrollbar-demo><div id="demo" style="${box} overflow-y: auto">${tall}</div></div>
		<div style="height: 3000px"></div>
	`)
	const found = await page.evaluate(findNativeScrollbars, EXEMPT_SELECTOR)
	expect(
		found.map((hit) => `${hit.at.split(' > ').at(-1)} ${hit.axes}`),
	).toEqual([
		'div#auto y',
		'div#thin y',
		'div#always y',
		'div#one-px y',
		'div#sideways x',
	])
})
