// Screenshots of Storybook stories, for looking at a story before calling it
// done (stories/AGENTS.md). Ensures this worktree's server, resolves each query
// against its index (an exact story id, else every id containing the query),
// and writes `.scratch/sb/shots/<id>[.dark].png`, printing each path.
//
//   bun run sb:shot <query...> [--dark] [--both] [--width 1100] [--height 760]
//
//   bun run sb:shot fluid-input-message--steer
//   bun run sb:shot queued-stack --both      every Queued Stack story, light and dark
//
// A page error, console error or a theme that did not apply is printed next
// to the path and fails the run: a story that throws is not a story that
// renders. Captures the story at rest; an interaction state (open, hovered,
// expanded) needs a script of its own.

import { chromium } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { parseArgs } from 'node:util'

import { ensureStorybook } from './storybook-server.mjs'
import { worktreeRoot } from './worktree.mjs'

const { values, positionals } = parseArgs({
	allowPositionals: true,
	options: {
		dark: { type: 'boolean', default: false },
		both: { type: 'boolean', default: false },
		width: { type: 'string', default: '1100' },
		height: { type: 'string', default: '760' },
	},
})
if (positionals.length === 0) {
	console.error(
		'usage: bun run sb:shot <story-id or part of one...> [--dark] [--both] [--width N] [--height N]',
	)
	process.exit(2)
}

const { url } = await ensureStorybook()
const index = await (await fetch(`${url}/index.json`)).json()
const storyIds = Object.values(index.entries)
	.filter((entry) => entry.type === 'story')
	.map((entry) => entry.id)

const ids = []
for (const query of positionals) {
	const q = query.toLowerCase()
	const hits = storyIds.includes(q)
		? [q]
		: storyIds.filter((id) => id.includes(q))
	if (hits.length === 0) {
		console.error(`no story matches "${query}"`)
		process.exit(1)
	}
	for (const id of hits) if (!ids.includes(id)) ids.push(id)
}

const schemes = values.both
	? ['light', 'dark']
	: [values.dark ? 'dark' : 'light']
const out = path.join(worktreeRoot, '.scratch/sb/shots')
mkdirSync(out, { recursive: true })

let failed = 0
const browser = await chromium.launch({ channel: 'chromium' })
try {
	for (const scheme of schemes) {
		const context = await browser.newContext({
			viewport: { width: Number(values.width), height: Number(values.height) },
			deviceScaleFactor: 2,
			colorScheme: scheme,
		})
		const page = await context.newPage()
		for (const id of ids) {
			const errors = []
			const onError = (error) => errors.push(String(error.message ?? error))
			const onConsole = (message) => {
				if (message.type() === 'error') errors.push(message.text())
			}
			page.on('pageerror', onError)
			page.on('console', onConsole)
			await page.goto(
				`${url}/iframe.html?id=${id}&viewMode=story&globals=theme:${scheme}`,
				{
					waitUntil: 'networkidle',
				},
			)
			// Mounted: something rendered into the root, then the review stage's
			// `data-ready` where the story has a stage (most do; bare stories
			// have none, so that wait is short and optional).
			await page.waitForFunction(
				() =>
					(document.querySelector('#storybook-root')?.childElementCount ?? 0) >
					0,
				undefined,
				{ timeout: 15_000 },
			)
			await page
				.locator('[data-ready]')
				.first()
				.waitFor({ timeout: 2_000 })
				.catch(() => {})
			await page.evaluate(() => document.fonts.ready)
			// The theme asked for is the theme on the page: the first opaque
			// background behind the top-left corner is dark exactly in dark mode.
			const dark = await page.evaluate(() => {
				for (
					let el = document.elementFromPoint(2, 2);
					el;
					el = el.parentElement
				) {
					const [r, g, b, a = 1] = (
						getComputedStyle(el).backgroundColor.match(/[\d.]+/g) ?? []
					).map(Number)
					if (a > 0.5) return 0.2126 * r + 0.7152 * g + 0.0722 * b < 128
				}
				return false
			})
			if (dark !== (scheme === 'dark'))
				errors.push(`theme ${scheme} requested, the page is not ${scheme}`)
			// Settle entrances, and keep the pointer off the story.
			await page.mouse.move(1, 1)
			await page.waitForTimeout(800)
			const file = path.join(
				out,
				`${id}${scheme === 'dark' ? '.dark' : ''}.png`,
			)
			await page.screenshot({ path: file })
			page.off('pageerror', onError)
			page.off('console', onConsole)
			if (errors.length) failed += 1
			console.log(
				`${path.relative(process.cwd(), file)}${errors.length ? `  ERRORS: ${errors.join(' | ')}` : ''}`,
			)
		}
		await context.close()
	}
} finally {
	await browser.close()
}
if (failed) {
	console.error(`${failed} screenshot(s) with errors`)
	process.exit(1)
}
