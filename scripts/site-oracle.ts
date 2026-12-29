// Site design oracle (docs/site.md#design-oracle): holds Glaze's documentation site to its
// design reference, Fluid Functionalism's site, element by element. For every scenario in
// site/oracle/pairs.ts (pages and UI states) at every viewport and theme it loads both sites
// frozen (reduced motion, animations finished, fonts loaded, Glaze hydrated), measures each
// element pair (box relative to its region, normalized computed style, text), pixel-diffs the
// crops whose content is the same, and fails on any difference site/oracle/deviations.ts does
// not declare. Not in CI (it loads a third-party site): a manual gate for site chrome,
// doc-page frames and demos.
//
//   bun scripts/site-oracle.ts http://127.0.0.1:6054
//       [--ff https://www.fluidfunctionalism.com] [--pages switch,drawer] [--viewports 1440,390]
//       [--themes light,dark] [--shape rounded] [--size default] [--out .scratch/site-oracle]
//       [--refresh-ff] [--ff-max-age 7] [--ff-interval 15]   (FF captures: cached, throttled)
//   bun scripts/site-oracle.ts --calibrate    (FF against itself, then with planted defects)
//
// Output: <out>/report.html (open from disk) and <out>/report.json. Exit 0 when every check
// passes or is declared, 1 on an undeclared difference, 2 when the oracle itself is broken
// (an FF selector that never matches, a page that does not load, calibration missed a defect).
import { chromium } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'

import type { Deviation, Scenario, Settings, Theme } from '../site/oracle/types'

import { deviations as declared } from '../site/oracle/deviations'
import { pairs, scenarios as allScenarios } from '../site/oracle/pairs'
import { capture, type Side } from './site-oracle/capture'
import {
	compare,
	diffImages,
	matchDeviation,
	TOLERANCE,
	type Check,
} from './site-oracle/compare'
import { openReference } from './site-oracle/reference'
import { renderReport, type Run } from './site-oracle/report'

const { values, positionals } = parseArgs({
	allowPositionals: true,
	options: {
		ff: { type: 'string', default: 'https://www.fluidfunctionalism.com' },
		pages: { type: 'string' },
		viewports: { type: 'string' },
		themes: { type: 'string', default: 'light,dark' },
		// The settings both sites load with, matched (docs/site.md#design-oracle): Rounded is
		// Glaze's default shape and the main pass; FF's own default (sharp) is a second pass.
		shape: { type: 'string', default: 'rounded' },
		size: { type: 'string', default: 'default' },
		out: { type: 'string' },
		calibrate: { type: 'boolean', default: false },
		'refresh-ff': { type: 'boolean', default: false },
		'ff-max-age': { type: 'string', default: '7' },
		'ff-interval': { type: 'string', default: '15' },
	},
})

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)))
const ffBase = values.ff!.replace(/\/$/, '')
const calibrate = values.calibrate!
const glazeBase = calibrate ? ffBase : positionals[0]?.replace(/\/$/, '')
if (!glazeBase) {
	console.error(
		'usage: bun scripts/site-oracle.ts <glaze-url> [--ff <url>] [--pages a,b] [--viewports 1440,390] [--themes light,dark] [--out dir] | --calibrate',
	)
	process.exit(2)
}
const out = path.resolve(
	values.out ??
		path.join(
			root,
			'.scratch',
			calibrate ? 'site-oracle-calibration' : 'site-oracle',
		),
)
const themes = values.themes!.split(',') as Theme[]
const settings = { shape: values.shape, size: values.size } as Settings
if (
	!['sharp', 'rounded', 'pill'].includes(settings.shape) ||
	!['default', 'compact'].includes(settings.size)
) {
	console.error('--shape is sharp, rounded or pill; --size default or compact')
	process.exit(2)
}
const onlyViewports = values.viewports?.split(',').map(Number)
const wanted = values.pages?.split(',')
const pick = (list: Scenario[]) =>
	list.filter(
		(s) =>
			!wanted || wanted.some((w) => s.id === w || s.id.split(':')[0] === w),
	)

// Calibration: the checker must pass FF against itself and catch defects planted in one copy.
// Each planted rule names the check it must trip; anything else failing is noise to explain.
const PLANTED: { css: string; pair: string; check: string }[] = [
	{
		css: 'main h1{letter-spacing:.4px!important}',
		pair: 'page.title',
		check: 'style.letter-spacing',
	},
	{
		css: '[data-component-preview]{border-color:rgb(200 0 0)!important}',
		pair: 'example',
		check: 'style.border',
	},
	{
		css: '[data-site-right-panel] aside{translate:2px 0}',
		pair: 'panel',
		check: 'geometry.x',
	},
	{
		css: 'div[data-slot="sidebar"] a[href="/docs/accordion"]{padding-left:11px!important}',
		pair: 'rail.item-idle',
		check: 'style.padding',
	},
	{
		css: '[data-preview-stage] [role="switch"]{outline:2px solid #e11!important;outline-offset:-2px}',
		pair: 'example.stage',
		check: 'pixels',
	},
]

const sha = (() => {
	try {
		return execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: root })
			.toString()
			.trim()
	} catch {
		return 'unknown'
	}
})()

type Reference = Awaited<ReturnType<typeof openReference>>

/**
 * Captures every scenario × viewport × theme on FF (cached) and on `subject`, and compares
 * them. `subject.as === 'ff'` is the calibration: FF loaded live, never from the cache.
 */
async function runAll(
	reference: Reference,
	scenarios: Scenario[],
	subject: Side,
	label: string,
	deviations: Deviation[],
) {
	const dir = path.join(out, label)
	rmSync(dir, { recursive: true, force: true })
	const browser =
		subject.as === 'glaze'
			? await chromium.launch({ channel: 'chromium' })
			: undefined
	const context = await browser?.newContext({ deviceScaleFactor: 1 })
	const runs: Run[] = []
	const ffSide: Side = { id: 'ff', base: ffBase, as: 'ff', settings }
	try {
		for (const scenario of scenarios)
			for (const viewport of scenario.viewports.filter(
				(v) => !onlyViewports || onlyViewports.includes(v),
			))
				for (const theme of themes) {
					const runDir = path.join(
						dir,
						scenario.id.replace(/:/g, '--'),
						`${viewport}-${theme}`,
					)
					mkdirSync(runDir, { recursive: true })
					const a = await reference.capture(
						ffSide,
						scenario,
						pairs,
						viewport,
						theme,
						runDir,
					)
					const b = context
						? await capture(
								context,
								subject,
								scenario,
								pairs,
								viewport,
								theme,
								runDir,
							)
						: await reference.capture(
								subject,
								scenario,
								pairs,
								viewport,
								theme,
								runDir,
								false,
							)
					const rel = (file: string) => path.relative(out, file)
					const diff = path.join(runDir, 'screen.diff.png')
					const screenRatio = diffImages(a.screenshot, b.screenshot, diff)
					const checks = compare(
						scenario,
						pairs,
						viewport,
						theme,
						a,
						b,
						runDir,
						rel,
						deviations,
					)
					const fails = checks.filter((c) => c.status === 'fail').length
					console.log(
						`${label} ${scenario.id} ${viewport} ${theme}: ${fails ? `${fails} fail` : 'pass'} (${checks.length} checks; FF ${a.cached ? `cached ${a.capturedAt.slice(0, 16)}` : 'live'})`,
					)
					runs.push({
						scenario: scenario.id,
						viewport,
						theme,
						ff: {
							url: a.url,
							screenshot: rel(a.screenshot),
							capturedAt: a.capturedAt,
						},
						glaze: { url: b.url, screenshot: rel(b.screenshot) },
						diff: rel(diff),
						screenRatio,
						errors: [
							...a.errors.map((e) => `FF: ${e}`),
							...b.errors.map((e) => `Glaze: ${e}`),
						],
						checks,
						ffPresent: Object.fromEntries(
							Object.entries(a.measures).map(([k, m]) => [k, m.present]),
						),
					})
				}
	} finally {
		await browser?.close()
	}
	return runs
}

/** Reach: every pair must be present on FF somewhere in the run, or its FF selector is dead. */
function deadSelectors(runs: Run[], scenarios: Scenario[]) {
	const seen = new Set<string>()
	for (const run of runs)
		for (const [id, present] of Object.entries(run.ffPresent))
			if (present) seen.add(id)
	const listed = new Set(scenarios.flatMap((s) => s.pairs))
	return [...listed].filter(
		(id) => pairs.find((p) => p.id === id)!.sel.ff !== null && !seen.has(id),
	)
}

function write(report: Parameters<typeof renderReport>[0], checks: Check[]) {
	mkdirSync(out, { recursive: true })
	writeFileSync(path.join(out, 'report.html'), renderReport(report))
	writeFileSync(
		path.join(out, 'report.json'),
		JSON.stringify(
			{
				...report,
				runs: report.runs.map(({ ffPresent: _, ...r }) => ({
					...r,
					checks: r.checks.filter((c) => c.status !== 'pass'),
				})),
				passes: checks.filter((c) => c.status === 'pass').length,
			},
			null,
			'\t',
		),
	)
}

const started = new Date().toISOString()
const reference = await openReference({
	base: ffBase,
	dir: path.join(root, '.scratch', 'site-oracle-ff'),
	maxAgeDays: Number(values['ff-max-age']),
	refresh: values['refresh-ff']!,
	intervalMs: Number(values['ff-interval']) * 1000,
	backoffMs: 120_000,
	retries: 4,
})
process.on('exit', () => void reference.close())
if (calibrate) {
	const scenarios = allScenarios
		.filter((s) => s.id === 'switch')
		.map((s) => ({ ...s, viewports: [1440] }))
	const self = await runAll(
		reference,
		scenarios,
		{ id: 'glaze', base: ffBase, as: 'ff', settings },
		'self',
		[],
	)
	const planted = await runAll(
		reference,
		scenarios,
		{
			id: 'glaze',
			base: ffBase,
			as: 'ff',
			settings,
			css: PLANTED.map((p) => p.css).join('\n'),
		},
		'planted',
		[],
	)
	const noise = self.flatMap((r) => r.checks).filter((c) => c.status === 'fail')
	const caught = planted
		.flatMap((r) => r.checks)
		.filter((c) => c.status === 'fail')
	const missed = PLANTED.filter(
		(p) => !caught.some((c) => c.pair === p.pair && c.check === p.check),
	)
	const unexpected = caught.filter(
		(c) =>
			!PLANTED.some((p) => p.pair === c.pair) &&
			!noise.some((n) => n.pair === c.pair && n.check === c.check),
	)
	const ok = noise.length === 0 && missed.length === 0
	const floor = Math.max(
		0,
		...self
			.flatMap((r) => r.checks)
			.filter((c) => c.check === 'pixels')
			.map((c) => Number.parseFloat(c.note ?? '0')),
	)
	const runs = [
		...self.map((r) => ({ ...r, scenario: `self:${r.scenario}` })),
		...planted.map((r) => ({ ...r, scenario: `planted:${r.scenario}` })),
	]
	const report = {
		title: 'Site design oracle: calibration',
		meta: { reference: ffBase, sha, started, out },
		verdict: ok
			? `Calibrated: FF against itself 0 failures; ${PLANTED.length}/${PLANTED.length} planted defects caught.`
			: `Not calibrated: ${noise.length} failure(s) of FF against itself, ${missed.length} planted defect(s) missed.`,
		ok,
		health: [
			{
				label: 'Noise floor',
				items: [
					`Largest pixel difference of FF against itself: ${floor}% (tolerance ${TOLERANCE.pixelRatio * 100}%)`,
				],
			},
			{
				label: 'Noise (FF against itself)',
				items: noise.map(
					(c) =>
						`${c.scenario} ${c.viewport} ${c.theme} ${c.pair} ${c.check}: ${c.ff} → ${c.glaze}`,
				),
			},
			{
				label: 'Planted defects missed',
				items: missed.map((p) => `${p.pair} ${p.check} (${p.css})`),
			},
			{
				label: 'Planted defects caught',
				items: PLANTED.filter((p) => !missed.includes(p)).map(
					(p) => `${p.pair} ${p.check}`,
				),
			},
			{
				label: 'Collateral failures (outside a planted pair)',
				items: unexpected.map((c) => `${c.pair} ${c.check}`),
			},
		],
		runs,
	}
	write(
		report,
		runs.flatMap((r) => r.checks),
	)
	await reference.close()
	console.log(`${report.verdict}\n${path.join(out, 'report.html')}`)
	process.exit(ok ? 0 : 2)
}

const scenarios = pick(allScenarios)
if (scenarios.length === 0) {
	console.error(
		`no scenario matches --pages ${values.pages}; known: ${allScenarios.map((s) => s.id).join(', ')}`,
	)
	process.exit(2)
}
const runs = await runAll(
	reference,
	scenarios,
	{ id: 'glaze', base: glazeBase, as: 'glaze', settings },
	'runs',
	declared,
)
await reference.close()
const checks = runs.flatMap((r) => r.checks)
const dead = deadSelectors(runs, scenarios)
const ffErrors = runs.flatMap((r) =>
	r.errors
		.filter((e) => e.startsWith('FF:'))
		.map((e) => `${r.scenario} ${r.viewport} ${r.theme}: ${e}`),
)
const glazeErrors = runs.flatMap((r) =>
	r.errors
		.filter((e) => e.startsWith('Glaze:'))
		.map((e) => `${r.scenario} ${r.viewport} ${r.theme}: ${e}`),
)
const full = !values.pages && !values.viewports && themes.length === 2
const stale = full
	? declared.filter(
			(d) =>
				!checks.some(
					(c) => c.status === 'declared' && matchDeviation([d], c) === d,
				),
		)
	: []
const fails = checks.filter((c) => c.status === 'fail')
// In a partial run a pair may only be hidden at the chosen viewports: a warning, not a break.
const broken = (full && dead.length > 0) || ffErrors.length > 0
const ok = fails.length === 0 && !broken
const report = {
	title: 'Site design oracle: Glaze against Fluid Functionalism',
	meta: {
		glaze: glazeBase,
		reference: ffBase,
		sha,
		started,
		scope: full
			? `full run --shape ${settings.shape} --size ${settings.size}`
			: `--pages ${values.pages ?? 'all'} --viewports ${values.viewports ?? 'all'} --themes ${values.themes} --shape ${settings.shape} --size ${settings.size}`,
		out,
	},
	verdict: broken
		? `Oracle broken: ${full ? dead.length : 0} FF selector(s) never matched, ${ffErrors.length} FF load/step error(s). Fix site/oracle/pairs.ts before reading the results.`
		: ok
			? `Pass: ${checks.length} checks, ${checks.filter((c) => c.status === 'declared').length} declared deviations.`
			: `Fail: ${fails.length} undeclared difference(s) in ${new Set(fails.map((c) => `${c.scenario} ${c.viewport} ${c.theme}`)).size} run(s); ${checks.filter((c) => c.status === 'declared').length} declared, ${checks.filter((c) => c.status === 'pass').length} pass.`,
	ok,
	health: [
		{
			label: full
				? 'FF selectors that never matched (oracle broken)'
				: 'Pairs FF never rendered in this partial run (hidden at these viewports, or a dead selector)',
			items: dead,
		},
		{ label: 'FF load or step errors (oracle broken)', items: ffErrors },
		{
			label:
				'Glaze load or step errors (a missing state counts as missing elements)',
			items: glazeErrors,
		},
		{
			label: 'Stale deviations (matched nothing in this full run)',
			items: stale.map((d) => `${d.pair} ${d.check}: ${d.reason}`),
		},
	],
	runs,
}
write(report, checks)
console.log(`${report.verdict}\n${path.join(out, 'report.html')}`)
process.exit(broken ? 2 : ok ? 0 : 1)
