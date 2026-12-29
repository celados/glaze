// Checks a served Glaze site (docs/site.md) the way a visitor and an agent use
// it: every page llms.txt lists answers 200 and hydrates, its Markdown twin
// answers, an unknown path answers 404, a switch toggles after hydration, a
// theme setting survives a reload, and the old Storybook links redirect. Any
// page error or console error fails it; against the dev server (`--dev`) so
// does any Solid diagnostic outside tests/diagnostics/allowlist.ts. So does a
// native scrollbar (tests/native-scrollbars.ts) on any page, or in a popup a
// component page opens: scrolling regions use Glaze's ScrollArea.
//
// Coverage (site/src/content/coverage.ts): every docs page Fluid
// Functionalism's llms.txt lists has a counterpart here (a page, a section, or
// a declared absence) and no declaration is stale; FF's URLs this site
// redirects land on a 200 page with the anchor; every public component module
// has a page or a helpers line. FF's list is fetched live: when FF cannot be
// reached (offline, Vercel's firewall 403) that part warns and is skipped, so
// a third-party outage never fails CI; the rest still runs.
//
//   bun scripts/site-check.ts http://127.0.0.1:6021          (vp preview site)
//   bun scripts/site-check.ts http://127.0.0.1:6020 --dev    (vp dev site)
//   bun scripts/site-check.ts https://ui.celados.com --storybook
//   bun scripts/site-check.ts http://127.0.0.1:6020 --dev --only /sink   (pages under a prefix)
import { chromium } from '@playwright/test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { basename, join } from 'node:path'

import type { PageMeta } from '../site/src/content/types'

import {
	ffRedirects,
	resolveFf,
	uncoveredModules,
	type PageRef,
} from '../site/src/content/coverage'
import { isAllowed } from '../tests/diagnostics/allowlist'
import { parseDiagnostic, type Finding } from '../tests/diagnostics/sweep'
import {
	nativeScrollbars,
	nativeScrollbarsInPopups,
	SCROLLBAR_LAUNCH,
} from '../tests/native-scrollbars'

const base = (process.argv[2] ?? 'http://127.0.0.1:6021').replace(/\/$/, '')
const dev = process.argv.includes('--dev')
const storybook = process.argv.includes('--storybook')
const onlyAt = process.argv.indexOf('--only')
const only = onlyAt === -1 ? undefined : process.argv[onlyAt + 1]

// A dropped connection (the edge resetting a burst of requests from one CI
// runner) is retried once; an HTTP answer, whatever its status, is not.
const get = async (path: string, headers?: Record<string, string>) => {
	const once = () =>
		fetch(`${base}${path}`, {
			redirect: 'manual',
			signal: AbortSignal.timeout(30_000),
			headers,
		})
	try {
		return await once()
	} catch (error) {
		if ((error as { code?: string }).code !== 'ECONNRESET') throw error
		await new Promise((resolve) => setTimeout(resolve, 1_000))
		return once()
	}
}

// The pages, as llms.txt lists them: `- [Title](<origin>/docs/<slug>.md): …`.
const llms = await (await get('/llms.txt')).text()
const twins = [
	...llms.matchAll(/\]\((?:https?:\/\/[^/]+)?(\/docs[^)]*\.md)\)/g),
].map((match) => match[1]!)
assert(twins.length > 0, 'llms.txt lists no pages')
const pages = [
	'/',
	'/sink',
	...twins.map((twin) => twin.replace(/\.md$/, '')),
].filter((path) => !only || path === only || path.startsWith(`${only}/`))

// In production the gateway Worker answers every page (its routes,
// docs/site.md#edge-cache) and the site Worker what the routes leave out.
if (new URL(base).host === 'ui.celados.com') {
	const routed = [
		'/',
		'/docs',
		'/docs/button',
		'/docs.md',
		'/sink',
		'/llms.txt',
	]
	for (const path of [...routed, '/?gateway-check']) {
		const response = await get(path)
		await response.arrayBuffer()
		assert.equal(
			response.headers.get('x-glaze-gateway'),
			routed.includes(path) ? '1' : null,
			`${path}: ${routed.includes(path) ? 'not' : 'unexpectedly'} answered by the gateway Worker`,
		)
	}
}

for (const twin of twins) {
	const response = await get(twin)
	assert.equal(response.status, 200, `${twin}: HTTP ${response.status}`)
	assert.match(await response.text(), /^# /, `${twin}: not Markdown`)
	// The page's own URL answers Markdown to an agent that asks for it.
	const page = twin.replace(/\.md$/, '')
	const negotiated = await get(page, {
		accept: 'text/markdown, text/html;q=0.5',
	})
	assert.match(
		negotiated.headers.get('content-type') ?? '',
		/^text\/markdown/,
		`${page}: Accept: text/markdown got ${negotiated.headers.get('content-type')}`,
	)
	assert.match(
		await negotiated.text(),
		/^# /,
		`${page}: negotiated body not Markdown`,
	)
}
assert.equal((await get('/no-such-page')).status, 404, '/no-such-page: not 404')
for (const [from, to] of [
	[
		'/?path=/story/fluid-switch--basic',
		'/storybook/?path=/story/fluid-switch--basic',
	],
	[
		'/iframe.html?id=fluid-switch--basic',
		'/storybook/iframe.html?id=fluid-switch--basic',
	],
	['/index.json', '/storybook/index.json'],
]) {
	const response = await get(from!)
	assert.equal(response.status, 301, `${from}: HTTP ${response.status}`)
	assert.equal(
		new URL(response.headers.get('location')!).pathname +
			new URL(response.headers.get('location')!).search,
		to,
	)
}
if (storybook) {
	const response = await get('/storybook/index.json')
	assert.equal(
		response.status,
		200,
		`/storybook/index.json: HTTP ${response.status}`,
	)
}

const problems: string[] = []
const findings: Finding[] = []

// Coverage. The registry's pages from their meta.ts files (pages.ts globs them
// through Vite, which Bun has not).
const root = join(import.meta.dir, '..')
const content = join(root, 'site/src/content')
const registry: PageRef[] = await Promise.all(
	['*/meta.ts', 'patterns/*/meta.ts']
		.flatMap((pattern) => [...new Bun.Glob(pattern).scanSync(content)])
		.map(async (path) => {
			const meta = (await import(join(content, path))).default as PageMeta
			return {
				slug: path.slice(0, -'/meta.ts'.length),
				ff: meta.ff,
				module: meta.module,
			}
		}),
)
// Public component modules: package.json's `./*` export (src/components/*.tsx).
const exportsAll = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
	.exports['./*'] as string
assert.equal(exportsAll, './src/components/*.tsx', 'package.json ./* moved')
const modules = [...new Bun.Glob('src/components/*.tsx').scanSync(root)].map(
	(path) => basename(path, '.tsx'),
)
problems.push(...uncoveredModules(modules, registry))

const FF_LLMS = 'https://www.fluidfunctionalism.com/llms.txt'
const ffList = await fetch(FF_LLMS, { signal: AbortSignal.timeout(15_000) })
	.then((response) =>
		response.ok ? response.text() : Promise.reject(`HTTP ${response.status}`),
	)
	.catch((error: unknown) => {
		console.warn(
			`warning: ${FF_LLMS} unreachable (${error}); FF coverage skipped, redirects still checked`,
		)
		return undefined
	})
if (ffList) {
	const ffSlugs = [
		...new Set(
			[
				...ffList.matchAll(
					/https:\/\/www\.fluidfunctionalism\.com\/docs\/([a-z0-9-]+)\.md/g,
				),
			].map((match) => match[1]!),
		),
	]
	assert(ffSlugs.length > 0, `${FF_LLMS} lists no docs pages`)
	const { rows, errors } = resolveFf(ffSlugs, registry)
	console.log(`FF coverage (${ffSlugs.length} pages):`)
	console.table(
		Object.fromEntries(
			rows.map((row) => [row.ff, { resolution: row.resolution, to: row.to }]),
		),
	)
	problems.push(...errors.map((error) => `coverage: ${error}`))
}
// Every FF URL this site redirects: a 301 to our page, which answers 200 with
// the anchor's id; the `.md` twin redirects to ours, which answers Markdown.
for (const [ff, to] of ffRedirects(registry)) {
	const response = await get(`/docs/${ff}`)
	const location = response.headers.get('location') ?? ''
	const target = location && new URL(location, base)
	if (
		response.status !== 301 ||
		!target ||
		`${target.pathname}${target.hash}` !== to
	) {
		problems.push(
			`/docs/${ff}: HTTP ${response.status} → ${location}, want 301 → ${to}`,
		)
		continue
	}
	const html = await get(target.pathname)
	if (html.status !== 200)
		problems.push(`/docs/${ff} → ${target.pathname}: HTTP ${html.status}`)
	else if (
		target.hash &&
		!(await html.text()).includes(`id="${target.hash.slice(1)}"`)
	)
		problems.push(`/docs/${ff} → ${to}: no element with that id`)
	const twin = await get(`/docs/${ff}.md`)
	const twinTo = twin.headers.get('location') ?? ''
	if (
		twin.status !== 301 ||
		new URL(twinTo, base).pathname !== `${target.pathname}.md`
	)
		problems.push(
			`/docs/${ff}.md: HTTP ${twin.status} → ${twinTo}, want 301 → ${target.pathname}.md`,
		)
	else if ((await get(`${target.pathname}.md`)).status !== 200)
		problems.push(`/docs/${ff}.md → ${target.pathname}.md: not 200`)
}
// Classic scrollbars, so the native scrollbar check measures their gutters.
const browser = await chromium.launch({
	channel: 'chromium',
	...SCROLLBAR_LAUNCH,
})
try {
	const context = await browser.newContext({
		viewport: { width: 1440, height: 900 },
	})
	const page = await context.newPage()
	let current = ''
	// An image on someone else's host (flagcdn.com in the knockout patterns) can
	// refuse a CI runner; the pattern falls back, and the check only warns.
	const isThirdParty = (url: string) =>
		URL.canParse(url) && new URL(url).origin !== new URL(base).origin
	page.on('pageerror', (error) => problems.push(`${current}: ${error.message}`))
	page.on('console', (message) => {
		const finding = parseDiagnostic(message.text(), current)
		if (finding) {
			if (!isAllowed(finding)) findings.push(finding)
			return
		}
		const { url } = message.location()
		if (
			message.text().startsWith('Failed to load resource') &&
			isThirdParty(url)
		) {
			console.warn(`warning: ${current}: ${message.text()} (${url})`)
			return
		}
		// A hydration mismatch is only a warning, in every build, yet a node the
		// client cannot claim is a dead control: fail on it too.
		// A `[glaze]` warning is a dev guard naming a misuse (a second close ✕).
		if (
			message.type() === 'error' ||
			/^\[glaze\]/.test(message.text()) ||
			/hydration (key )?miss|hydration mismatch/i.test(message.text())
		)
			problems.push(`${current}: ${message.text()}`)
	})
	for (const path of pages) {
		current = path
		const response = await page.goto(`${base}${path}`)
		if (response?.status() !== 200)
			problems.push(`${path}: HTTP ${response?.status()}`)
		await page
			.waitForSelector('html[data-hydrated]', { timeout: 30_000 })
			.catch(() => problems.push(`${path}: never hydrated`))
		// The page's demos settle (lazy examples, enter motion) before overflow is
		// measured.
		await page.waitForTimeout(300)
		const scrollbars = await nativeScrollbars(page)
		// Component pages: open each demo's popups too (the site's chrome is
		// checked once, on the home page).
		if (path.startsWith('/docs/'))
			scrollbars.push(...(await nativeScrollbarsInPopups(page, 8, 'main')))
		if (path === '/') {
			scrollbars.push(...(await nativeScrollbarsInPopups(page, 8)))
			// The ⌘K command menu over every page.
			await page.keyboard.press('ControlOrMeta+k')
			await page.waitForTimeout(400)
			for (const hit of await nativeScrollbars(page))
				scrollbars.push({ ...hit, at: `⌘K: ${hit.at}` })
			await page.keyboard.press('Escape')
		}
		for (const hit of scrollbars)
			problems.push(`${path}: native scrollbar on ${hit.at} (${hit.axes})`)
		if (path === '/sink') {
			const mention = page.locator('a[href="#lena-fischer"]')
			assert.equal(await mention.count(), 1, '/sink: missing mention link')
			assert.equal(
				await mention.getAttribute('aria-current'),
				null,
				'/sink: a same-page fragment is not a current page',
			)
		}
		if (path === '/docs') {
			// Prose cross-links to pages are router links; files stay document loads.
			const toPage = page.locator('.doc-prose a[href="/docs/credits"]').first()
			const file = page.locator('.doc-prose a[href="/llms.txt"]').first()
			await file.waitFor({ state: 'attached', timeout: 30_000 })
			assert.equal(
				await toPage.getAttribute('link'),
				'',
				'/docs: a prose link to a page is not a router link',
			)
			assert.equal(
				await file.getAttribute('link'),
				null,
				'/docs: a prose link to /llms.txt must load the document',
			)
		}
	}

	current = '/docs/switch'
	await page.goto(`${base}/docs/switch`)
	await page.waitForSelector('html[data-hydrated]')
	const toggle = page.getByRole('switch', { name: 'Notifications' })
	const before = await toggle.getAttribute('aria-checked')
	// The demo's own switch, not the first on the page (the frame's Inspect).
	const handle = await toggle.elementHandle()
	await toggle.click()
	await page
		.waitForFunction(([el, was]) => el?.getAttribute('aria-checked') !== was, [
			handle,
			before,
		] as const)
		.catch(() => problems.push('switch: did not toggle after hydration'))

	// A theme choice is a cookie: the server renders it after a reload.
	const theme = page.getByRole('combobox', { name: 'Theme' })
	await theme.click()
	await page.getByRole('option', { name: 'Dark' }).click()
	await page.waitForTimeout(200)
	await page.reload()
	await page.waitForSelector('html[data-hydrated]')
	// The settings sentence writes its words in lowercase, its key cap after.
	const dark = (await theme.innerText()).trim()
	if (!dark.toLowerCase().startsWith('dark'))
		problems.push(`theme: Dark not restored after reload (${dark})`)
	const background = await page.evaluate(
		() => getComputedStyle(document.documentElement).colorScheme,
	)
	if (!background.includes('dark'))
		problems.push(`theme: color-scheme ${background} after reload`)
} finally {
	await browser.close()
}

for (const finding of dev ? findings : [])
	problems.push(
		`${finding.story}: [${finding.code}] ${finding.at} ${finding.owner} ${finding.message}`,
	)
if (problems.length) {
	console.error([...new Set(problems)].join('\n'))
	process.exit(1)
}
console.log(
	`${base}: ${pages.length} pages, their Markdown twins and redirects verified`,
)
