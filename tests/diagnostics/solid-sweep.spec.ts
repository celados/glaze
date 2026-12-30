import { installBrowserProbe } from '@celados/harness/browser'
import { expect, test, type Page } from '@playwright/test'
import { mkdirSync, writeFileSync } from 'node:fs'

import { switchStory } from '../storybook/story'
import { isAllowed, isPageResource } from './allowlist'
import {
	collectFindings,
	interact,
	loadStory,
	STORY_READY_MS,
	type Finding,
} from './sweep'

/** Solid diagnostics that compare compute time with a budget. */
const TIMED = new Set(['HOT_SCOPE_TIME'])

// The Solid dev-diagnostics sweep: every story of the
// Storybook dev server is loaded in a fresh page and, in `full` mode, driven
// with light interaction; any Solid dev diagnostic fails the run. Allowed
// findings live in ./allowlist.ts with a reason. Modes and the CI split are
// documented in docs/contributing.md#solid-diagnostics-sweep.

const mode = process.env.GLAZE_SWEEP ?? 'full'
const shard = process.env.GLAZE_SWEEP_SHARD // "i/n"
const only = process.env.GLAZE_SWEEP_ONLY // regex over story ids

// Storybook dev serves our sources directly. Catch a changed URL mapping
// with a real timer-owning story even when a filtered sweep only visits
// presentational components.
const source = { include: '^/(src|patterns)/' }

async function finishStory(page: Page, id: string) {
	if (await page.evaluate(() => window.__harnessBrowser.beginUnmount())) {
		const root = await page.$('#storybook-root > :first-child')
		if (!root) throw new Error('Missing story root before unmount')
		await switchStory(
			page,
			id === 'fluid-button--variants'
				? 'fluid-button--sizes'
				: 'fluid-button--variants',
		)
		await page.waitForFunction((node) => !node.isConnected, root, {
			timeout: STORY_READY_MS,
		})
		await root.dispose()
	}
	return page.evaluate(() => window.__harnessBrowser.finish())
}

test('Harness observes and releases resources of a real ThinkingIndicator', async ({
	page,
}) => {
	await page.addInitScript(installBrowserProbe, source)
	const id = 'fluid-thinking-indicator--basic'
	await loadStory(page, id)
	expect(await page.evaluate(() => window.__harnessBrowser.inspect())).toEqual(
		[],
	)
	const { observed, issues } = await finishStory(page, id)
	await expect(page.getByRole('button').first()).toBeVisible()
	expect(observed).toBeGreaterThan(0)
	expect(issues).toEqual([])
})

test('every story passes Solid and browser diagnostics', async ({
	context,
	request,
}) => {
	test.setTimeout(0)
	const coverage = { scenarios: 0, observed: 0, failures: 0 }
	// An interrupted, filtered or sharded sweep cannot certify a full run.
	const full = mode === 'full' && !only && !shard
	const record = () => {
		if (!full) return
		mkdirSync('.scratch', { recursive: true })
		writeFileSync('.scratch/harness-browser.json', JSON.stringify(coverage))
	}
	record()
	const index = (await (await request.get('/index.json')).json()) as {
		entries: Record<string, { type: string; id: string; tags?: string[] }>
	}
	const stories = Object.values(index.entries).filter(
		(entry) => entry.type === 'story',
	)
	const tagsOf = new Map(stories.map((entry) => [entry.id, entry.tags ?? []]))
	let ids = stories.map((entry) => entry.id).sort()
	if (only) ids = ids.filter((id) => new RegExp(only).test(id))
	if (shard) {
		const [i, n] = shard.split('/').map(Number) as [number, number]
		ids = ids.filter((_, index) => index % n === i - 1)
	}

	const findings: Finding[] = []
	const errors: string[] = []
	const queue = [...ids]
	const pages = Number(process.env.GLAZE_SWEEP_PAGES ?? 4)
	await Promise.all(
		Array.from({ length: pages }, async () => {
			const worker = await context.newPage()
			await worker.addInitScript(installBrowserProbe, source)
			let current = ''
			collectFindings(worker, () => current, findings)
			worker.on('pageerror', (error) =>
				errors.push(`${current}: ${error.message}`),
			)
			for (let id = queue.shift(); id; id = queue.shift()) {
				current = id
				let phase = 'load'
				try {
					await loadStory(worker, id, tagsOf.get(id))
					const inspect = () =>
						worker.evaluate(() => window.__harnessBrowser.inspect())
					phase = 'inspect'
					const issues = new Set(await inspect())
					if (mode === 'full') {
						phase = 'interact'
						await interact(worker)
						// Past the StyleX check's delay (100 ms), so the last popup counts.
						await worker.waitForTimeout(120)
						phase = 'inspect after interaction'
						for (const issue of await inspect()) issues.add(issue)
					}
					phase = 'unmount'
					const result = await finishStory(worker, id)
					coverage.scenarios++
					coverage.observed += result.observed
					for (const issue of result.issues) issues.add(issue)
					for (const issue of issues)
						if (!isPageResource(issue)) errors.push(id + ': ' + issue)
				} catch (error) {
					errors.push(
						`${id} (${phase}): ${(error as Error).message.split('\n')[0]}`,
					)
				}
			}
			await worker.close()
		}),
	)

	// Wall-clock budgets measure the machine as much as the code: on a shared CI
	// pod the same story trips them at different sites run to run. They are
	// printed, not gated; every other code is deterministic and fails.
	const timed = findings.filter((finding) => TIMED.has(finding.code))
	for (const f of timed)
		console.log(`(not gated) ${f.code} ${f.at} [${f.owner}] ${f.story}`)
	const failures = findings.filter(
		(finding) => !TIMED.has(finding.code) && !isAllowed(finding),
	)

	const groups = new Map<string, { count: number; stories: Set<string> }>()
	for (const f of failures) {
		const key = `${f.code} ${f.at || '(no location)'} [${f.owner}] ${f.message}`
		const group = groups.get(key) ?? { count: 0, stories: new Set<string>() }
		group.count++
		group.stories.add(f.story)
		groups.set(key, group)
	}
	const byCode: Record<string, number> = {}
	for (const f of failures) byCode[f.code] = (byCode[f.code] ?? 0) + 1
	if (!coverage.scenarios)
		errors.push('No stories completed the diagnostics sweep')
	if (!only && !coverage.observed)
		errors.push('Harness observed no resources from src/ or patterns/')
	coverage.failures = failures.length + errors.length
	record()
	const report = {
		coverage,
		mode,
		stories: ids.length,
		byCode,
		groups: [...groups].map(([key, g]) => ({
			site: key,
			count: g.count,
			stories: [...g.stories],
		})),
		errors,
	}
	mkdirSync('test-results', { recursive: true })
	writeFileSync(
		`test-results/solid-sweep-${shard?.replace('/', 'of') ?? 'all'}.json`,
		JSON.stringify(report, null, 2),
	)
	console.log(
		`sweep ${mode}: ${coverage.scenarios}/${ids.length} stories, ${coverage.observed} resources, ${coverage.failures} findings`,
		byCode,
	)
	expect(
		report.groups.map(
			(g) => `${g.count}x ${g.site} (${g.stories.slice(0, 3)})`,
		),
	).toEqual([])
	expect(errors).toEqual([])
})
