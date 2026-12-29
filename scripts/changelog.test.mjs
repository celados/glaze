import assert from 'node:assert/strict'
import test from 'node:test'

import {
	groupNotes,
	headline,
	noteLines,
	parseSubject,
	publicModules,
	releaseCommits,
} from './changelog.mjs'

const commit = (sha, date, subject, version) =>
	[
		`\x1e${sha}\x1f${date}\x1f${subject}`,
		'',
		'diff --git a/package.json b/package.json',
		...(version
			? [`-\t"version": "0.0.0",`, `+\t"version": "${version}",`]
			: []),
	].join('\n')

test('a release is a commit that raised the version; reverts and lowerings are not', () => {
	// git log order: newest first.
	const log = [
		commit('e', '2026-12-05', 'deps', undefined),
		commit('d', '2026-12-04', 'release: 1.0.0', '1.0.0'),
		commit('c', '2026-12-03', 'revert release', '0.9.0'),
		commit('b', '2026-12-02', 'release: 1.0.0-beta.2', '1.0.0-beta.2'),
		commit('a', '2026-12-01', 'release: 0.9.0', '0.9.0'),
	].join('\n')
	assert.deepEqual(
		releaseCommits(log).map((r) => [r.sha, r.version]),
		[
			['a', '0.9.0'],
			['b', '1.0.0-beta.2'],
			['d', '1.0.0'],
		],
	)
})

test('subjects: conventional, component-scoped and free-form', () => {
	assert.deepEqual(parseSubject('feat(charts): keep the axis'), {
		type: 'feat',
		scope: 'charts',
		text: 'keep the axis',
	})
	assert.deepEqual(parseSubject('button: shorter selectors'), {
		type: 'other',
		scope: 'button',
		text: 'shorter selectors',
	})
	assert.deepEqual(parseSubject('Fix Solid 2 lifecycles'), {
		type: 'other',
		text: 'Fix Solid 2 lifecycles',
	})
})

test('notes are grouped; housekeeping and internal scopes are left out', () => {
	assert.deepEqual(
		groupNotes([
			'feat(charts): sparkline',
			'fix(release): retry the gate',
			'fix: focus ring',
			'docs: typo',
			'chore(release): 1.0.0',
			'perf(motion): fewer frames',
		]),
		[
			{ title: 'Features', entries: ['**charts:** Sparkline'] },
			{ title: 'Fixes', entries: ['Focus ring'] },
			{ title: 'Changes', entries: ['**motion:** Fewer frames'] },
		],
	)
})

test('a release subject’s gist becomes its headline', () => {
	assert.equal(
		headline(
			'release: 1.0.0-beta.25 — FF sync, lightbox fixes',
			'1.0.0-beta.25',
		),
		'FF sync, lightbox fixes',
	)
	assert.equal(
		headline('release: 1.0.0-beta.21 (Sparkline)', '1.0.0-beta.21'),
		'Sparkline',
	)
	assert.equal(
		headline('chore(release): 1.0.0-beta.23', '1.0.0-beta.23'),
		undefined,
	)
	assert.equal(
		headline('feat(next): Menu; 1.0.0-beta.1', '1.0.0-beta.1'),
		undefined,
	)
})

test('a Release-note trailer is a line of the notes beside its subject', () => {
	const log = [
		'\x1efix(styles): FF type pairs\x1ffix(typography): lineHeight1 is 12px, was 14px\x1ffeat(kbd): KeyCaps\n',
		'\x1edocs: typo\x1f\n',
	].join('')
	const lines = noteLines(log)
	assert.deepEqual(lines, [
		'fix(styles): FF type pairs',
		'fix(typography): lineHeight1 is 12px, was 14px',
		'feat(kbd): KeyCaps',
		'docs: typo',
	])
	assert.deepEqual(groupNotes(lines), [
		{ title: 'Features', entries: ['**kbd:** KeyCaps'] },
		{
			title: 'Fixes',
			entries: [
				'**styles:** FF type pairs',
				'**typography:** LineHeight1 is 12px, was 14px',
			],
		},
	])
})

test("a release's public modules are its exports whose files it ships", () => {
	const exports = {
		'./springs': './src/motion/fluid/springs.ts',
		'./gone': './src/gone.ts',
		'./stylex/*': './src/stylex/*.ts',
		'./*': './src/components/*.tsx',
		'./package.json': './package.json',
	}
	const files = [
		'src/motion/fluid/springs.ts',
		'src/stylex/button.ts',
		'src/stylex/deep/inner.ts',
		'src/components/switch.tsx',
		'src/components/switch.test.ts',
	]
	assert.deepEqual([...publicModules(exports, files)].sort(), [
		'springs',
		'stylex/button',
		'switch',
	])
})
