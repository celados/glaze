// Playwright JSON reports → a Markdown summary: per suite totals, failed tests,
// and flaky ones (failed, then passed on the CI retry). Flaky tests do not fail
// the run; they are listed here so they get fixed (docs/storybook.md#flaky-tests).
// Tests tagged @flaky are known; any other flaky test is new.
//
// node scripts/e2e-summary.mjs <report.json...>   (appends to $GITHUB_STEP_SUMMARY in CI)
import { appendFileSync, existsSync, readFileSync } from 'node:fs'
import path from 'node:path'

/** Every test of a report with its spec location, title path and tags. */
function collectTests(report) {
	const tests = []
	const visit = (suite, titles) => {
		const here =
			suite.title && !suite.file?.endsWith(suite.title)
				? [...titles, suite.title]
				: titles
		for (const spec of suite.specs ?? [])
			for (const test of spec.tests ?? [])
				tests.push({
					title: [...here, spec.title].join(' › '),
					location: `${spec.file}:${spec.line}`,
					known: (spec.tags ?? []).some(
						(tag) => tag.replace(/^@/, '') === 'flaky',
					),
					status: test.status,
				})
		for (const child of suite.suites ?? []) visit(child, here)
	}
	for (const suite of report.suites ?? []) visit(suite, [])
	return tests
}

const minutes = (ms) => `${(ms / 60_000).toFixed(1)} min`

/** Markdown for one suite's report. */
function summarize(name, report) {
	const tests = collectTests(report)
	const count = (status) =>
		tests.filter((test) => test.status === status).length
	const lines = [
		`### ${name}`,
		'',
		`${count('expected')} passed, ${count('unexpected')} failed, ${count('flaky')} flaky, ${count('skipped')} skipped in ${minutes(report.stats?.duration ?? 0)}`,
	]
	const list = (heading, items) => {
		if (!items.length) return
		lines.push('', heading, '')
		for (const test of items) lines.push(`- \`${test.location}\` ${test.title}`)
	}
	list(
		'**Failed**',
		tests.filter((test) => test.status === 'unexpected'),
	)
	list(
		'**Flaky, new** (failed, then passed on retry; not tagged @flaky)',
		tests.filter((test) => test.status === 'flaky' && !test.known),
	)
	list(
		'**Flaky, known** (tagged @flaky)',
		tests.filter((test) => test.status === 'flaky' && test.known),
	)
	return lines.join('\n')
}

if (import.meta.main ?? process.argv[1] === import.meta.filename) {
	const files = process.argv.slice(2).filter((file) => existsSync(file))
	const sections = files.map((file) =>
		summarize(
			path.basename(file, '.json'),
			JSON.parse(readFileSync(file, 'utf8')),
		),
	)
	const markdown = sections.length
		? sections.join('\n\n')
		: 'No Playwright report was written.'
	console.log(markdown)
	if (process.env.GITHUB_STEP_SUMMARY)
		appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${markdown}\n`)
}
