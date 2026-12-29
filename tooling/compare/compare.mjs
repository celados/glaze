// The engine: for every page pair and viewport, capture both sides in fresh
// contexts, pair their targets, run each target on both sides, diff, report.

import { chromium } from '@playwright/test'
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'

import {
	contextOptions,
	matchTargets,
	measureOverflow,
	openSide,
	restoreIfDirty,
	runTarget,
	slug,
	widerOverflow,
} from './capture.mjs'
import { defaultThresholds, findingsFor, pixelDiff } from './diff.mjs'
import { writeReport } from './report.mjs'
import {
	readServerLogs,
	serverFindings,
	startServerLogs,
} from './server-logs.mjs'

export const defaultViewports = {
	desktop: { name: 'desktop', width: 1280, height: 800 },
	phone: { name: 'phone', width: 390, height: 844, mobile: true },
}

/**
 * @typedef {{ key: string; label: string; before: string; after: string }} PagePair
 * @typedef {{
 * 	before: string
 * 	after: string
 * 	pages: PagePair[]
 * 	unmatched?: { before: string[]; after: string[] }
 * 	viewports: import('./capture.mjs').Viewport[]
 * 	outDir: string
 * 	concurrency?: number
 * 	caps?: { popups: number; tabs: number; hoverLists: number }
 * 	openMs?: number
 * 	settleMs?: number
 * 	thresholds?: Partial<typeof defaultThresholds>
 * 	pageReady?: (page: import('@playwright/test').Page, info: { side: string }) => Promise<void>
 * 	login?: (args: { page: import('@playwright/test').Page; side: 'before' | 'after'; base: string }) => Promise<void>
 * 	ready?: (args: { page: import('@playwright/test').Page; side: 'before' | 'after'; base: string }) => Promise<void>
 * 	flows?: import('./capture.mjs').Flow[]
 * 	locale?: string
 * 	nested?: number
 * 	serverLogs?: { before?: string; after?: string; pattern?: RegExp }
 * 	browser?: import('@playwright/test').Browser
 * 	onProgress?: (done: number, total: number, label: string) => void
 * }} RunOptions
 */

/** @param {RunOptions} run */
export async function compare(run) {
	const started = Date.now()
	const browser =
		run.browser ?? (await chromium.launch({ channel: 'chromium' }))
	const thresholds = { ...defaultThresholds, ...run.thresholds }
	const shots = path.join(run.outDir, 'shots')
	mkdirSync(path.join(shots, 'confirm'), { recursive: true })
	const base = {
		caps: { popups: 6, tabs: 2, hoverLists: 2, ...run.caps },
		openMs: run.openMs ?? 400,
		settleMs: run.settleMs ?? 150,
		pageReady: run.pageReady,
		locale: run.locale,
		nested: run.nested ?? 3,
	}
	const logs = run.serverLogs ? startServerLogs(run.serverLogs) : null
	// Log in once per side, then the `ready` hook (seed data, dismiss a tour);
	// every page context starts from that storage state.
	const storage = {}
	for (const side of ['before', 'after']) {
		if (!run.login && !run.ready) break
		const context = await browser.newContext(
			contextOptions(run.viewports[0], { locale: run.locale }),
		)
		const page = await context.newPage()
		if (run.login) await run.login({ page, side, base: run[side] })
		if (run.ready) await run.ready({ page, side, base: run[side] })
		storage[side] = await context.storageState()
		await context.close()
	}

	// A flow is a page whose state only a script reaches: compared like one.
	const flowPages = (run.flows ?? []).map((flow) => ({
		key: `flow:${flow.name}`,
		label: `flow ${flow.name}`,
		before: run.before,
		after: run.after,
		flow,
	}))
	const pages = [...run.pages, ...flowPages]
	const jobs = pages.flatMap((p) =>
		run.viewports.map((v) => ({ page: p, viewport: v })),
	)
	const results = []
	let done = 0
	let next = 0
	const worker = async () => {
		while (next < jobs.length) {
			const job = jobs[next++]
			const result = await comparePage(
				browser,
				job.page,
				job.viewport,
				{ ...base },
				storage,
				shots,
			)
			if (!result.error) {
				try {
					const diff = path.join(
						shots,
						`${slug(job.page.key)}-${job.viewport.name}-diff.png`,
					)
					result.pixel = {
						...pixelDiff(
							result.sides.before.shots.page,
							result.sides.after.shots.page,
							diff,
						),
						diff,
					}
				} catch (error) {
					result.pixel = null
				}
			}
			results.push(result)
			run.onProgress?.(++done, jobs.length, job.page.label)
		}
	}
	await Promise.all(Array.from({ length: run.concurrency ?? 4 }, worker))

	// Confirm pass: a lost-motion or popup finding can come from a frame missed
	// under load. Re-run those pages alone; a finding that does not recur is
	// downgraded to minor.
	let findings = results.flatMap((r) => findingsFor(r, thresholds))
	const flaky = (f) =>
		f.severity === 'major' &&
		['motion', 'hover', 'tabs', 'popup', 'placement', 'clipping'].includes(
			f.kind,
		)
	const recheck = new Map()
	for (const f of findings.filter(flaky))
		recheck.set(`${f.pageKey}|${f.viewport}`, f)
	if (recheck.size && run.confirm !== false) {
		const again = []
		for (const r of results.filter((x) =>
			recheck.has(`${x.page.key}|${x.viewport.name}`),
		))
			again.push(
				...findingsFor(
					await comparePage(
						browser,
						r.page,
						r.viewport,
						{ ...base },
						storage,
						path.join(shots, 'confirm'),
					),
					thresholds,
				),
			)
		const sig = (f) =>
			`${f.pageKey}|${f.viewport}|${f.kind}|${f.target ?? ''}|${f.symptom.split(/[(:]/)[0]}`
		const seen = new Set(again.filter(flaky).map(sig))
		findings = findings.map((f) =>
			flaky(f) && !seen.has(sig(f))
				? {
						...f,
						severity: 'minor',
						symptom: `${f.symptom} [did not recur on a second run]`,
					}
				: f,
		)
	}
	const unmatchedTargets = results.flatMap((r) =>
		['before', 'after'].flatMap((side) =>
			(r.unmatchedTargets?.[side] ?? []).map((t) => ({
				page: r.page.label,
				viewport: r.viewport.name,
				side,
				kind: t.kind,
				role: t.role,
				name: t.name,
			})),
		),
	)
	const report = {
		before: run.before,
		after: run.after,
		pairs: pages.length,
		viewports: run.viewports.map((v) => v.name),
		durationMs: Date.now() - started,
		thresholds,
		findings,
		unmatched: run.unmatched ?? { before: [], after: [] },
		unmatchedTargets,
		pages: results.map((r) => ({
			key: r.page.key,
			viewport: r.viewport.name,
			error: r.error,
			pixel: r.pixel && { ratio: r.pixel.ratio, pixels: r.pixel.pixels },
			targets: r.targets?.length ?? 0,
		})),
	}
	if (logs) {
		const server = readServerLogs(logs)
		report.server = server
		findings.push(...serverFindings(server))
	}
	if (!run.browser) await browser.close()
	// Every measurement, for debugging a finding or tuning a threshold.
	writeFileSync(path.join(run.outDir, 'raw.json'), JSON.stringify(results))
	const counts = writeReport(run.outDir, report)
	return { report, counts, path: path.join(run.outDir, 'report.html') }
}

async function comparePage(
	browser,
	pagePair,
	viewport,
	options,
	storage,
	shots,
) {
	const result = {
		page: pagePair,
		viewport,
		sides: {},
		targets: [],
		unmatchedTargets: null,
	}
	const name = `${slug(pagePair.key)}-${viewport.name}`
	const sides = {}
	try {
		const [b, a] = await Promise.all(
			['before', 'after'].map((side) =>
				openSide(
					browser,
					pagePair[side],
					viewport,
					{
						...options,
						storageState: storage[side],
						side,
						base: pagePair[side],
					},
					path.join(shots, `${name}-${side}`),
					pagePair.flow,
				),
			),
		)
		sides.before = b
		sides.after = a
		const { pairs, unmatchedBefore, unmatchedAfter } = matchTargets(
			b.targets,
			a.targets,
		)
		result.unmatchedTargets = { before: unmatchedBefore, after: unmatchedAfter }
		// Both sides run their half of each pair in step, so a page's targets
		// see the same history on both sides.
		for (const [i, pair] of pairs.entries()) {
			const results = {}
			await Promise.all(
				['before', 'after'].map(async (side) => {
					const s = sides[side]
					const target =
						s.targets.find((t) => t.id === pair[side].id) ?? pair[side]
					results[side] = await runTarget(
						s,
						target,
						path.join(shots, `${name}-${side}-t${i}`),
					)
					// An interaction can widen the page (a long value in a trigger).
					s.overflow = widerOverflow(
						s.overflow,
						await measureOverflow(
							s.page,
							`after ${target.kind} "${target.name.slice(0, 40)}"`,
						),
					)
					const reloaded = await restoreIfDirty(s).catch(() => false)
					if (reloaded) results[side].reloaded = true
				}),
			)
			result.targets.push({ ...pair, results })
		}
	} catch (error) {
		result.error = String(error.message ?? error).split('\n')[0]
	} finally {
		for (const side of ['before', 'after'])
			if (sides[side])
				result.sides[side] = {
					shots: sides[side].shots,
					invariants: sides[side].invariants,
					overflow: sides[side].overflow,
					text: sides[side].text,
					log: sides[side].log,
					targets: sides[side].targets,
				}
		await Promise.all(
			Object.values(sides).map((s) => s.context.close().catch(() => {})),
		)
	}
	return result
}
