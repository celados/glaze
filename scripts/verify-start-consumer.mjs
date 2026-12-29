// Packed consumer in the shape of a Solid start app on Workers:
// Solid start mode with SSR, filesystem routes, StyleX through its plugin,
// and Cloudflare's Vite plugin owning the `ssr` environment, so build and
// preview run the Worker in workerd. Installs the packed tarball, builds,
// type-checks, serves the build with `vp preview` and asserts on the server's
// HTML and in Chrome. See verification/start/ and README "Solid start mode on
// Cloudflare Workers".
import { chromium } from '@playwright/test'
import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import {
	cpSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	realpathSync,
	rmSync,
	writeFileSync,
} from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import path from 'node:path'

import { assertStylexVars } from './assert-stylex-vars.mjs'
import {
	amendManifest,
	consumerBin,
	consumerInstall,
} from './consumer-install.mjs'

const root = path.resolve(import.meta.dirname, '..')
const fixture = path.join(root, 'verification/start')
const cwd = mkdtempSync(path.join(tmpdir(), 'glaze-start-consumer-'))
// Each run's install is ~800 MB: remove it however the run ends, unless
// `--keep` asks to look inside it.
if (!process.argv.includes('--keep'))
	process.once('exit', () => rmSync(cwd, { recursive: true, force: true }))
const tarball = process.env.GLAZE_TARBALL ?? path.join(cwd, 'glaze.tgz')
const run = (command, args) =>
	execFileSync(command, args, { cwd, stdio: 'inherit' })
if (!process.env.GLAZE_TARBALL)
	execFileSync('bun', ['pm', 'pack', '--filename', tarball, '--quiet'], {
		cwd: root,
		stdio: 'pipe',
	})
cpSync(fixture, cwd, {
	recursive: true,
	filter: (source) =>
		!/(^|\/)(node_modules|\.cloudflare|\.wrangler|file-routes\.d\.ts)(\/|$)/.test(
			path.relative(fixture, source),
		),
})
// The fixture's stack, Solid overrides and StyleX alias are
// verification/start/package.json's. Glaze comes from the tarball. workerd and
// esbuild ship platform binaries through install scripts.
const manifest = JSON.parse(
	readFileSync(path.join(cwd, 'package.json'), 'utf8'),
)
amendManifest(cwd, {
	dependencies: {
		...manifest.dependencies,
		'@celados/glaze': `file:${tarball}`,
	},
	trustedDependencies: ['esbuild', 'workerd'],
})
consumerInstall(cwd, { stdio: 'inherit' })
// What the declared ranges resolved to, for the report. The isolated linker
// puts a package's own dependencies beside it: signals is solid-js's.
const versionAt = (directory) =>
	JSON.parse(readFileSync(path.join(directory, 'package.json'), 'utf8')).version
const installed = (name) => realpathSync(path.join(cwd, 'node_modules', name))
const resolved = Object.fromEntries(
	[
		...Object.keys(manifest.dependencies),
		...Object.keys(manifest.devDependencies),
	].map((name) => [name, versionAt(installed(name))]),
)
resolved['@solidjs/signals'] = versionAt(
	path.join(installed('solid-js'), '../@solidjs/signals'),
)
run(consumerBin(cwd, 'vp'), ['build'])
// After the build: `fileRoutes({ types: true })` writes file-routes.d.ts.
// Glaze ships TypeScript source, checked here under the consumer's options.
run(consumerBin(cwd, 'tsrs'), ['--noEmit', '-p', 'tsconfig.json'])

// cf Build Output Specification v1: the client build is the Worker's static
// assets.
const assets = path.join(cwd, '.cloudflare/output/v1/workers/default/assets')
assert(existsSync(assets), `No client build at ${assets}`)
const stylexVars = assertStylexVars(assets)
assert(
	stylexVars.definitions > 0,
	'StyleX emitted no Glaze token definitions into the client CSS',
)

const socket = createServer()
await new Promise((resolve) => socket.listen(0, '127.0.0.1', resolve))
const port = socket.address().port
await new Promise((resolve) => socket.close(resolve))
const url = `http://127.0.0.1:${port}`
// Its own process group, so the cleanup below stops vp, Vite and workerd and
// nothing else.
const server = spawn(
	consumerBin(cwd, 'vp'),
	['preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'],
	{ cwd, stdio: 'pipe', detached: true },
)
// A cancelled run (Ctrl-C, a cancelled CI job) skips `finally`: stop the
// group before exiting.
const stopServer = () => {
	try {
		process.kill(-server.pid, 'SIGTERM')
	} catch (error) {
		if (error.code !== 'ESRCH') throw error
	}
}
for (const signal of ['SIGINT', 'SIGTERM'])
	process.once(signal, () => {
		stopServer()
		process.exit(130)
	})
let log = ''
server.stdout.on('data', (chunk) => (log += chunk))
server.stderr.on('data', (chunk) => (log += chunk))
let browser
try {
	let ready = false
	for (let attempt = 0; attempt < 300 && !ready; attempt++) {
		if (server.exitCode !== null) throw new Error(log)
		try {
			ready = (await fetch(url, { signal: AbortSignal.timeout(2_000) })).ok
		} catch {}
		if (!ready) await new Promise((resolve) => setTimeout(resolve, 100))
	}
	assert(ready, `Preview did not start: ${log}`)

	const ssr = {}
	for (const route of ['/', '/prose']) ssr[route] = await checkServerHtml(route)

	browser = await chromium.launch({ channel: 'chromium' })
	const hydration = await checkBrowser(browser)
	// Every failure Solid handles in a server render prints one line
	// (src/instrument.ts).
	assert.doesNotMatch(log, /^\{"solid":/m, `Server render failed:\n${log}`)

	const report = {
		source: process.env.GLAZE_TARBALL ? 'release tarball' : 'packed tarball',
		cwd,
		stack: resolved,
		runtime: 'workerd (vp preview, @cloudflare/vite-plugin)',
		ssr,
		hydration,
		stylexVars,
	}
	// The committed report is the release gate's record: written in CI or with
	// `--record`, so a local run leaves the checkout clean.
	if (process.env.CI || process.argv.includes('--record')) {
		mkdirSync(path.join(root, 'verification/results'), { recursive: true })
		writeFileSync(
			path.join(root, 'verification/results/start-consumer.json'),
			JSON.stringify(report, null, 2) + '\n',
		)
	}
	console.log(JSON.stringify(report, null, 2))
} finally {
	await browser?.close()
	stopServer()
}

/**
 * The server's HTML for `route`, as a browser receives it before any script
 * runs: every stylesheet it links is served as CSS, the linked CSS ranks
 * Glaze's reset below the app's `prose` layer and both below StyleX, and every
 * StyleX class the server rendered has a rule there.
 */
async function checkServerHtml(route) {
	const response = await fetch(url + route, {
		// A browser's user agent, so the response is what a visitor gets.
		headers: {
			'User-Agent':
				'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36',
		},
	})
	assert.equal(response.status, 200, `${route} answered ${response.status}`)
	const html = await response.text()
	assert.match(
		html,
		/data-testid="smoke"/,
		`${route} rendered no smoke section`,
	)
	const sheets = [
		...html.matchAll(/<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"/g),
	].map((match) => match[1])
	assert(sheets.length > 0, `${route} links no stylesheet`)
	let css = ''
	for (const href of sheets) {
		// The Worker answers an unknown path with a page, so a missing file is
		// a 200 text/html, not a 404: the type is the test.
		const sheet = await fetch(new URL(href, url))
		const type = sheet.headers.get('content-type') ?? ''
		assert(
			sheet.ok && type.startsWith('text/css'),
			`${route} links ${href}, which the server answers ${sheet.status} ${type}: the client build did not emit it`,
		)
		css += (await sheet.text()) + '\n'
	}

	const layers = []
	for (const [, names] of css.matchAll(/@layer\s+([^{;]+)[{;]/g))
		for (const name of names.split(',').map((part) => part.trim()))
			if (!layers.includes(name)) layers.push(name)
	const rank = (name) => layers.indexOf(name)
	const stylexLayers = layers.filter((name) => name.startsWith('stylex'))
	assert(
		rank('reset') !== -1 &&
			rank('prose') !== -1 &&
			stylexLayers.length > 0 &&
			rank('reset') < rank('prose') &&
			stylexLayers.every((name) => rank(name) > rank('prose')),
		`${route}: the linked CSS declares its layers as ${layers.join(', ')}; want reset, then prose, then StyleX's`,
	)
	// An unlayered rule outranks every layer: a reset outside `@layer reset`
	// would beat the StyleX recipes it sits under. One rule is meant to: what a
	// busy button holds gives way to the spinner (src/reset.css).
	const unlayered = topLevel(css).filter(
		(prelude) =>
			!/^@(layer|property|keyframes|font-face|import|charset)\b/.test(
				prelude,
			) && !/^:where\(\[aria-busy=['"]?true['"]?\]\)\s*>\s*\*$/.test(prelude),
	)
	assert.deepEqual(
		unlayered,
		[],
		`${route}: the linked CSS has rules outside any layer`,
	)

	const classes = new Set(
		[...html.matchAll(/\sclass="([^"]*)"/g)].flatMap((match) =>
			match[1].split(/\s+/).filter((name) => /^x[a-z0-9]{5,}$/.test(name)),
		),
	)
	assert(classes.size > 0, `${route} rendered no StyleX classes`)
	const missing = [...classes].filter(
		(name) => !new RegExp(`\\.${name}(?![a-z0-9])`).test(css),
	)
	assert.deepEqual(
		missing,
		[],
		`${route} renders StyleX classes no linked stylesheet defines`,
	)
	return { sheets, layers, classes: classes.size }
}

/** The prelude of every top-level statement and block in `css`. */
function topLevel(css) {
	const preludes = []
	let depth = 0
	let start = 0
	let quote = null
	for (let index = 0; index < css.length; index++) {
		const char = css[index]
		if (quote) {
			if (char === '\\') index++
			else if (char === quote) quote = null
		} else if (char === '"' || char === "'") quote = char
		else if (char === '{') {
			if (depth++ === 0) preludes.push(css.slice(start, index).trim())
		} else if (char === '}') {
			if (--depth === 0) start = index + 1
		} else if (char === ';' && depth === 0) {
			preludes.push(css.slice(start, index).trim())
			start = index + 1
		}
	}
	return preludes.filter(Boolean)
}

/**
 * In Chrome: `/` and `/prose` loaded directly and `/prose` reached by client
 * navigation hydrate with no console error, page error or failed request; the
 * button and the switch are styled and respond.
 */
async function checkBrowser(browser) {
	const page = await browser.newPage({ baseURL: url })
	const errors = []
	page.on('console', (message) => {
		if (message.type() === 'error') errors.push(message.text())
	})
	page.on('pageerror', (error) => errors.push(error.message))
	page.on('requestfailed', (request) =>
		errors.push(`${request.failure()?.errorText} ${request.url()}`),
	)
	page.on('response', (response) => {
		if (response.status() >= 400)
			errors.push(`${response.status()} ${response.url()}`)
	})

	const hydrated = () =>
		page.waitForSelector('html[data-hydrated]', {
			state: 'attached',
			timeout: 15_000,
		})
	const styled = async () => {
		const button = page.getByTestId('button')
		// The switch is the track (UI SDK's <button role="switch">).
		const track = page.getByTestId('switch')
		const look = {
			button: await button.evaluate((element) => {
				const style = getComputedStyle(element)
				return {
					height: element.getBoundingClientRect().height,
					radius: style.borderTopLeftRadius,
					fill: getComputedStyle(element, '::before').backgroundColor,
				}
			}),
			track: await track.evaluate((element) => {
				const style = getComputedStyle(element)
				return {
					width: element.getBoundingClientRect().width,
					radius: style.borderTopLeftRadius,
					fill: style.backgroundColor,
				}
			}),
		}
		const transparent = 'rgba(0, 0, 0, 0)'
		assert(
			look.button.height >= 24 &&
				look.button.radius !== '0px' &&
				look.button.fill !== transparent &&
				look.track.width >= 24 &&
				look.track.radius !== '0px' &&
				look.track.fill !== transparent,
			`${page.url()}: Glaze's button and switch are unstyled: ${JSON.stringify(look)}`,
		)
		return look
	}
	const interact = async () => {
		const button = page.getByTestId('button')
		await button.click()
		await page.waitForFunction(
			() =>
				document.querySelector('[data-testid="button"]')?.textContent ===
				'Saved 1',
		)
		const toggle = page.getByTestId('switch')
		await toggle.click()
		await page.waitForFunction(
			() =>
				document
					.querySelector('[data-testid="switch"]')
					?.getAttribute('aria-checked') === 'true',
		)
	}
	const proseStyled = async () => {
		const spacing = await page
			.getByTestId('prose')
			.evaluate((element) => getComputedStyle(element).letterSpacing)
		assert.equal(
			spacing,
			'0.5px',
			`${page.url()}: the route's stylesheet is not applied`,
		)
	}

	await page.goto('/')
	await hydrated()
	const look = await styled()
	await interact()

	await page.goto('/prose')
	await hydrated()
	await styled()
	await proseStyled()
	await interact()

	await page.goto('/')
	await hydrated()
	await page.evaluate(() => {
		window.sameDocument = true
	})
	await page.getByRole('link', { name: 'Prose' }).click()
	await page.waitForURL('**/prose')
	await page.getByTestId('prose').waitFor()
	assert(
		await page.evaluate(() => window.sameDocument === true),
		'/prose was a document load, not client navigation',
	)
	await styled()
	await proseStyled()

	await page.close()
	assert.deepEqual(errors, [], 'The browser reported errors')
	return { routes: ['/', '/prose', '/ → /prose (client)'], look }
}
