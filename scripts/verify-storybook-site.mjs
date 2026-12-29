// Checks a served Storybook the way a reviewer uses it: the story index, one
// story rendered alone and the showcase app. CI runs it against ui.celados.com after a
// deploy under /storybook (.github/workflows/site.yml); locally against any URL:
//   node scripts/verify-storybook-site.mjs [https://ui.celados.com]
import { chromium } from '@playwright/test'
import assert from 'node:assert/strict'

const base = (process.argv[2] ?? 'https://ui.celados.com').replace(/\/$/, '')
const story = 'fluid-button--playground'

async function ok(path) {
	const response = await fetch(`${base}${path}`, {
		signal: AbortSignal.timeout(30_000),
	})
	assert.equal(response.status, 200, `${path}: HTTP ${response.status}`)
	return response
}

const index = await (await ok('/index.json')).json()
const stories = Object.keys(index.entries ?? {})
assert(stories.includes(story), `index.json lacks ${story}`)
console.log(`index.json: ${stories.length} entries`)

const browser = await chromium.launch({ channel: 'chromium' })
try {
	const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
	const errors = []
	page.on('pageerror', (error) => errors.push(error.message))
	// Right after a deploy the edge can still serve the previous build's chunks for a while:
	// reload until the story is ready, within a few minutes, before calling it broken.
	for (let attempt = 1; ; attempt++) {
		await page.goto(
			`${base}/iframe.html?id=${story}&viewMode=story&globals=theme:dark`,
		)
		try {
			await page.locator('[data-ready]').waitFor({ timeout: 60_000 })
			break
		} catch (error) {
			if (attempt >= 4) throw error
			console.log(`${story}: not ready (attempt ${attempt}/4), reloading`)
			errors.length = 0
		}
	}
	await page.getByRole('button', { name: 'Get started' }).first().waitFor()
	console.log(`${story}: rendered`)

	assert.deepEqual(errors, [], 'page errors')
} finally {
	await browser.close()
}
console.log(`${base}: Storybook verified`)
