// Checks the site's /sink bento in a browser (docs/sink-porting.md): the page
// answers 200 and hydrates with no page error, console error or Solid
// diagnostic (outside tests/diagnostics/allowlist.ts), every tile renders a
// non-empty demo, and every tile stays readable (the contrast guard,
// scripts/sink-contrast.ts: no text under 3:1, no slider, switch or box under 3:1
// against its ground), in light and dark. With --sheets <dir> it also writes
// contact sheets (16 tiles each, per mode) for a person to look at; with --aa
// it lists the text that clears 3:1 but not WCAG AA (4.5:1) instead of
// counting it.
//
//   bun scripts/sink-check.ts http://127.0.0.1:6020 [--sheets /tmp/sink-sheets] [--only <tile-id-prefix>] [--aa]
import { chromium, type Page } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import path from 'node:path'

import { isAllowed } from '../tests/diagnostics/allowlist'
import { parseDiagnostic } from '../tests/diagnostics/sweep'
import {
	findContrastProblems,
	type ContrastExemption,
	type ContrastFinding,
} from './sink-contrast'

const base = (process.argv[2] ?? 'http://127.0.0.1:6020').replace(/\/$/, '')
const arg = (name: string) => {
	const at = process.argv.indexOf(name)
	return at === -1 ? undefined : process.argv[at + 1]
}
const sheets = arg('--sheets')
const only = arg('--only')
const listAA = process.argv.includes('--aa')
const PER_SHEET = 16

// Text under this fails: unreadable, whatever the design. Text between it and
// WCAG AA (4.5:1 for body text) is counted, not failed: most of it is muted ink
// on a muted ground (4.31:1), FF's value (#737373 on #F4F4F5, measured equal on
// FF's site), not a tile's call.
const TEXT_FLOOR = 3

// Ink a tile keeps faint on purpose, or a look that is the library's call
// rather than the tile's. Each entry must still match something, or the check
// fails (a stale exemption hides nothing).
const CONTRAST_EXEMPT: ContrastExemption[] = [
	{
		selector: '#studio-timer [data-ghost]',
		reason:
			'the unlit segments behind the LCD digits (88:88), drawn faint as on a real display; aria-hidden',
	},
	{
		selector: '#motion-wheel [role=option]:not([aria-selected="true"])',
		reason:
			'the wheel fades its rows by their distance from the pick, as a drum does; the picked row is full ink',
	},
	// FF's values, in the tiles that use Glaze's Checkbox, Radio, Switch and
	// Slider as they are (a tile drawing its own is measured). Each was measured
	// on FF's site with this guard's method, light and dark, and Glaze equals it;
	// Glaze carries FF's design values, so these stay.
	{
		selector:
			':is(#forms-alerts, #forms-checkout, #forms-bags, #collections-offline-sync, #language-agent, #forms-payment-method, #forms-cabin) :is([data-slot="checkbox"], [data-slot="radio"])[data-unchecked]',
		reason:
			"FF's value: the unchecked box's 1.5px hairline in colors.border (foreground at 12%), 1.28:1 light, 1.4:1 dark on FF's site and Glaze alike; checked boxes are measured",
	},
	{
		selector:
			':is(#forms-alerts, #reference-switches, #language-agent, #collections-activity-feed, #collections-board-history) [data-slot="switch"]',
		reason:
			"FF's value: the off track is colors.accent under a white knob (1.26:1 light), the on track the accent #6B97FF under it (2.8:1 light), on FF's site and Glaze alike; dark clears 3:1",
	},
	{
		selector:
			':is(#reference-volume, #collections-activity-feed) [data-slot="slider"]',
		reason:
			"FF's value: the range is colors.selectedFill under a white knob (1.2:1 light, 1.3:1 dark on FF's site and Glaze alike); the value reads in the knob's place and the label. `highContrast` makes it ink for an app that needs 3:1",
	},
]
const usedExemptions = new Set<string>()
const belowAA: ContrastFinding[] = []

const problems: string[] = []
const browser = await chromium.launch({ channel: 'chromium' })

async function shoot(page: Page, mode: string) {
	const tiles = page.locator('article[data-size]')
	const ids = (await tiles.evaluateAll((els) => els.map((el) => el.id))).filter(
		(id) => !only || id.startsWith(only),
	)
	if (ids.length === 0) problems.push(`${mode}: no tiles`)
	const shots: { id: string; data: string }[] = []
	for (const id of ids) {
		const tile = page.locator(`article[id="${id}"]`)
		// The demo is the tile's first child; an empty one is a failed render.
		const empty = await tile.evaluate((el) => {
			const stage = el.firstElementChild as HTMLElement | null
			return (
				!stage ||
				stage.getBoundingClientRect().height < 40 ||
				!stage.firstElementChild
			)
		})
		if (empty) problems.push(`${mode} ${id}: empty demo`)
		await tile.scrollIntoViewIfNeeded()
		const contrast = await findContrastProblems(
			page,
			`article[id="${id}"] > :first-child`,
			CONTRAST_EXEMPT,
		)
		for (const used of contrast.usedExemptions) usedExemptions.add(used)
		for (const f of contrast.findings) {
			if (f.kind === 'text' && f.ratio >= TEXT_FLOOR - 0.05) {
				belowAA.push(f)
				continue
			}
			problems.push(
				`${mode} ${id}: ${f.kind} ${JSON.stringify(f.what)} ${f.ratio}:1 (${f.fg} on ${f.bg}, needs ${f.kind === 'text' ? TEXT_FLOOR : f.need}:1) at ${f.at}`,
			)
		}
		if (sheets) {
			const png = await tile.screenshot()
			shots.push({ id, data: png.toString('base64') })
		}
	}
	if (!sheets) return ids.length
	mkdirSync(sheets, { recursive: true })
	const sheet = await browser.newPage({
		viewport: { width: 1600, height: 1000 },
	})
	for (let i = 0; i < shots.length; i += PER_SHEET) {
		const cells = shots
			.slice(i, i + PER_SHEET)
			.map(
				(s) =>
					`<figure><img src="data:image/png;base64,${s.data}"><figcaption>${s.id}</figcaption></figure>`,
			)
			.join('')
		await sheet.setContent(
			`<style>body{margin:0;padding:12px;background:${mode === 'dark' ? '#111' : '#eee'};font:12px monospace;color:${mode === 'dark' ? '#ccc' : '#333'}}
			main{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;align-items:start}
			figure{margin:0}img{width:100%;display:block}</style><main>${cells}</main>`,
		)
		const file = path.join(
			sheets,
			`${mode}-${String(i / PER_SHEET + 1).padStart(2, '0')}.png`,
		)
		await sheet.screenshot({ path: file, fullPage: true })
	}
	await sheet.close()
	return ids.length
}

try {
	for (const mode of ['light', 'dark']) {
		const context = await browser.newContext({
			viewport: { width: 1600, height: 1000 },
		})
		await context.addCookies([
			{
				name: 'glaze-site',
				value: encodeURIComponent(`mode=${mode}`),
				url: base,
			},
		])
		const page = await context.newPage()
		page.on('pageerror', (error) => problems.push(`${mode}: ${error.message}`))
		page.on('console', (message) => {
			const finding = parseDiagnostic(message.text(), '/sink')
			if (finding) {
				if (!isAllowed(finding))
					problems.push(
						`${mode}: [${finding.code}] ${finding.at} ${finding.message}`,
					)
				return
			}
			if (
				message.type() === 'error' ||
				/hydration (key )?miss|hydration mismatch/i.test(message.text())
			)
				problems.push(`${mode}: ${message.text()}`)
		})
		const response = await page.goto(`${base}/sink`)
		if (response?.status() !== 200)
			problems.push(`${mode}: HTTP ${response?.status()}`)
		await page
			.waitForSelector('html[data-hydrated]', { timeout: 30_000 })
			.catch(() => problems.push(`${mode}: never hydrated`))
		const count = await shoot(page, mode)
		console.log(`${mode}: ${count} tiles`)
		await context.close()
	}
} finally {
	await browser.close()
}

if (!only)
	for (const { selector } of CONTRAST_EXEMPT)
		if (!usedExemptions.has(selector))
			problems.push(`contrast exemption matches nothing: ${selector}`)
if (belowAA.length) {
	if (listAA)
		for (const f of belowAA)
			console.log(
				`below AA: ${f.scope} ${JSON.stringify(f.what)} ${f.ratio}:1 (${f.fg} on ${f.bg}, AA ${f.need}:1)`,
			)
	console.log(
		`${belowAA.length} text runs clear ${TEXT_FLOOR}:1 but not WCAG AA in ${new Set(belowAA.map((f) => f.scope)).size} tiles (--aa lists them)`,
	)
}

if (problems.length) {
	console.error([...new Set(problems)].join('\n'))
	process.exit(1)
}
console.log(`${base}/sink verified${sheets ? `; sheets in ${sheets}` : ''}`)
