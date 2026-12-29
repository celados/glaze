// Side-by-side sheets of /sink against upstream (docs/sink-porting.md#verify):
// each row is one tile as https://ui-sdk.dev/sink draws it, then the local
// tile in light and in dark, all shot at the same 1440px viewport. Upstream's
// tiles do not follow the color scheme, so it has one column.
//
//   bun scripts/sink-pairs.ts http://127.0.0.1:6020 /tmp/sink-pairs [--only <tile-id-prefix>] [--per 6]
//
// Writes <dir>/{up,light,dark}/<id>.png and <dir>/sheets/NN.png.
import { chromium, type Page } from '@playwright/test'
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

const base = (process.argv[2] ?? 'http://127.0.0.1:6020').replace(/\/$/, '')
const out = process.argv[3] ?? '/tmp/sink-pairs'
const arg = (name: string) => {
	const at = process.argv.indexOf(name)
	return at === -1 ? undefined : process.argv[at + 1]
}
const only = arg('--only')
const per = Number(arg('--per') ?? 6)
const UPSTREAM = 'https://ui-sdk.dev/sink'

for (const dir of ['up', 'light', 'dark', 'sheets'])
	mkdirSync(path.join(out, dir), { recursive: true })
const browser = await chromium.launch({ channel: 'chromium' })

async function shootAll(page: Page, dir: string, want?: string[]) {
	const found = await page
		.locator('article[id]')
		.evaluateAll((els) => els.map((el) => el.id))
	const ids = (want ?? found).filter(
		(id) => found.includes(id) && (!only || id.startsWith(only)),
	)
	for (const id of ids) {
		const tile = page.locator(`article[id="${id}"]`)
		await tile.scrollIntoViewIfNeeded()
		await page.waitForTimeout(150)
		await tile.screenshot({ path: path.join(out, dir, `${id}.png`) })
	}
	return ids
}

let ids: string[] = []
try {
	for (const mode of ['light', 'dark']) {
		const context = await browser.newContext({
			viewport: { width: 1440, height: 1000 },
		})
		await context.addCookies([
			{
				name: 'glaze-site',
				value: encodeURIComponent(`mode=${mode}`),
				url: base,
			},
		])
		const page = await context.newPage()
		await page.goto(`${base}/sink`)
		await page.waitForSelector('html[data-hydrated]', { timeout: 60_000 })
		ids = await shootAll(page, mode)
		await context.close()
	}
	const context = await browser.newContext({
		viewport: { width: 1440, height: 1000 },
	})
	const page = await context.newPage()
	await page.goto(UPSTREAM, { waitUntil: 'networkidle' })
	await shootAll(page, 'up', ids)
	await context.close()

	const sheet = await browser.newPage({
		viewport: { width: 1800, height: 1000 },
	})
	const img = (file: string) =>
		existsSync(file)
			? `<img src="data:image/png;base64,${readFileSync(file).toString('base64')}">`
			: '<p>missing</p>'
	for (let i = 0; i < ids.length; i += per) {
		const rows = ids
			.slice(i, i + per)
			.map(
				(id) =>
					`<section><h2>${id}</h2><div>${['up', 'light', 'dark'].map((dir) => img(path.join(out, dir, `${id}.png`))).join('')}</div></section>`,
			)
			.join('')
		await sheet.setContent(
			`<style>body{margin:0;padding:8px;background:#888;font:13px monospace}h2{margin:4px 0;font-size:13px}section>div{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;align-items:start}img{max-width:100%;display:block}</style>${rows}`,
		)
		await sheet.screenshot({
			path: path.join(
				out,
				'sheets',
				`${String(i / per + 1).padStart(2, '0')}.png`,
			),
			fullPage: true,
		})
	}
} finally {
	await browser.close()
}
console.log(`${ids.length} tiles; sheets in ${path.join(out, 'sheets')}`)
