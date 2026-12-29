import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

import { compareVersions } from './release.mjs'

/**
 * The changelog, derived from git: a release is a first-parent commit on main
 * that raised `package.json`'s version (release.yml publishes exactly those
 * pushes), and its notes are the commits since the previous release that touch
 * what the package ships (`files`). Nothing is kept by hand: tags and GitHub
 * Releases stopped being cut at 0.4.3, the version history did not.
 *
 * Releases up to the one that opened this repository are in
 * changelog-archive.json: their commits are not in its history.
 *
 * `node scripts/changelog.mjs` prints it as Markdown; the site reads it at
 * build time (site/vite/changelog.ts). Needs the full history: a shallow
 * clone throws instead of publishing a truncated changelog.
 */

const REPO = 'https://github.com/celados/glaze'
const ARCHIVE = new URL('./changelog-archive.json', import.meta.url)

/** Conventional types shown, in order; every other type is left out. */
const GROUPS = [
	{ title: 'Features', types: ['feat'] },
	{ title: 'Fixes', types: ['fix'] },
	{ title: 'Changes', types: ['perf', 'other'] },
]
const HIDDEN = new Set([
	'build',
	'chore',
	'ci',
	'docs',
	'refactor',
	'release',
	'revert',
	'style',
	'test',
	'tests',
	'wip',
])
/** Scopes that name the repo's own machinery, not what the package does. */
const INTERNAL_SCOPES = new Set([
	'ci',
	'docs',
	'e2e',
	'oracle',
	'release',
	'site',
	'stories',
	'storybook',
	'test',
	'tests',
])

function git(cwd, args) {
	return execFileSync('git', args, {
		cwd,
		encoding: 'utf8',
		maxBuffer: 64 * 1024 * 1024,
	})
}

/**
 * The commits on main's first-parent line that raised the version, oldest
 * first: `{ sha, date, subject, version }`. A lowered or repeated version (a
 * revert, a merge of an older branch) is not a release.
 */
export function releaseCommits(log) {
	const changes = []
	let current
	for (const line of log.split('\n')) {
		if (line.startsWith('\x1e')) {
			const [sha, date, subject] = line.slice(1).split('\x1f')
			current = { sha, date, subject }
			changes.push(current)
			continue
		}
		const match = /^\+\s*"version":\s*"([^"]+)"/.exec(line)
		if (match && current && !current.version) current.version = match[1]
	}
	const releases = []
	for (const change of changes.reverse()) {
		if (!change.version) continue
		const last = releases.at(-1)?.version
		try {
			if (last && compareVersions(change.version, last) <= 0) continue
		} catch {
			continue
		}
		releases.push(change)
	}
	return releases
}

/** `feat(charts): keep the axis` → `{ type: 'feat', scope: 'charts', text: 'keep the axis' }`. */
export function parseSubject(subject) {
	const match = /^([A-Za-z][\w-]*)(?:\(([^)]*)\))?(!)?:\s+(.+)$/.exec(subject)
	if (!match) return { type: 'other', text: subject.trim() }
	const [, word, scope, , text] = match
	const type = word.toLowerCase()
	if (HIDDEN.has(type) || GROUPS.some((group) => group.types.includes(type)))
		return { type, scope, text: text.trim() }
	// `button: …`, `ff content: …`: a component named in place of a type.
	return { type: 'other', scope: word, text: text.trim() }
}

/** What a release commit's subject says beyond its version: `release: 1.2.0 — the gist`. */
export function headline(subject, version) {
	const rest = subject
		.replace(/^(?:chore\()?release\)?:\s*/i, '')
		.replace(/^prepare\s+/i, '')
	if (!rest.startsWith(version)) return undefined
	const tail = rest
		.slice(version.length)
		.trim()
		.replace(/^[—–-]\s*/, '')
		.replace(/^\((.*)\)$/, '$1')
		.trim()
	return tail ? capitalize(tail) : undefined
}

const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1)

function entry({ scope, text }) {
	const line = capitalize(text)
	return scope ? `**${scope}:** ${line}` : line
}

/**
 * The trailer that adds a line to the notes beyond the subject, written like a
 * subject (`Release-note: fix(dialog): the radius is 12px, was 16px`): one
 * commit that changes several things an app sees says each of them.
 */
const TRAILER = 'Release-note'

/**
 * A `log` of `\x1e subject \x1f note \x1f note…` records → the subjects and
 * their `Release-note` lines, in order.
 */
export function noteLines(log) {
	return log
		.split('\x1e')
		.flatMap((record) => record.trim().split('\x1f'))
		.map((line) => line.trim())
		.filter(Boolean)
}

/** Notes grouped for display; empty groups dropped. */
export function groupNotes(subjects) {
	const parsed = subjects
		.map(parseSubject)
		.filter((note) => !INTERNAL_SCOPES.has(note.scope?.toLowerCase()))
	return GROUPS.map((group) => ({
		title: group.title,
		entries: parsed
			.filter((note) => group.types.includes(note.type))
			.map(entry),
	})).filter((group) => group.entries.length)
}

/**
 * The public module ids (`switch`, `stylex/button`, `tokens.stylex`) a tree
 * ships: each `exports` key of its package.json whose target is in the tree,
 * a `*` key once per file its pattern matches.
 */
export function publicModules(exports, files) {
	const present = new Set(files)
	const ids = new Set()
	for (const [key, target] of Object.entries(exports ?? {})) {
		if (typeof target !== 'string' || !key.startsWith('./')) continue
		const id = key.slice(2)
		const path = target.replace(/^\.\//, '')
		if (!id.includes('*')) {
			if (present.has(path)) ids.add(id)
			continue
		}
		const [before, after] = path.split('*')
		for (const file of files) {
			if (!file.startsWith(before) || !file.endsWith(after)) continue
			const stem = file.slice(before.length, file.length - after.length)
			if (stem && !stem.includes('/')) ids.add(id.replace('*', stem))
		}
	}
	return ids
}

/** The public modules a commit's package ships. */
function modulesAt(cwd, sha) {
	const { exports } = JSON.parse(git(cwd, ['show', `${sha}:package.json`]))
	const files = git(cwd, ['ls-tree', '-r', '--name-only', sha, '--', 'src'])
		.split('\n')
		.filter(Boolean)
	return publicModules(exports, files)
}

/**
 * Every release, newest first:
 * `{ version, date, sha, url, headline?, groups: [{ title, entries }], added }`.
 * (an archived release has no `sha` or `url`).
 * `added` lists the public modules the release ships that the one before it did
 * not (a module removed and brought back counts again): the day a module went
 * out, which the site's rail reads to dot a new page.
 */
export function changelog(cwd = process.cwd()) {
	if (git(cwd, ['rev-parse', '--is-shallow-repository']).trim() === 'true')
		throw new Error(
			'The changelog needs the full git history (actions/checkout fetch-depth: 0); this clone is shallow.',
		)
	const files = JSON.parse(readFileSync(`${cwd}/package.json`, 'utf8')).files
	const releases = releaseCommits(
		git(cwd, [
			'log',
			'--first-parent',
			'--format=%x1e%H%x1f%cs%x1f%s',
			'-p',
			'--unified=0',
			'HEAD',
			'--',
			'package.json',
		]),
	)
	const archive = JSON.parse(readFileSync(ARCHIVE, 'utf8'))
	const archived = archive[0]?.version
	// What the archive's last release ships, when its commit is not in the history.
	let shipped = new Set(archive.flatMap((release) => release.added))
	const derived = releases
		.map((release, i) => {
			const modules = modulesAt(cwd, release.sha)
			const added = [...modules].filter((id) => !shipped.has(id)).sort()
			shipped = modules
			const range = i ? `${releases[i - 1].sha}..${release.sha}` : release.sha
			const subjects = noteLines(
				git(cwd, [
					'log',
					'--no-merges',
					`--format=%x1e%s%x1f%(trailers:key=${TRAILER},valueonly,unfold,separator=%x1f)`,
					range,
					'--',
					...files,
				]),
			)
			return {
				version: release.version,
				date: release.date,
				sha: release.sha,
				url: `${REPO}/commit/${release.sha}`,
				headline: headline(release.subject, release.version),
				groups: groupNotes(subjects),
				added,
			}
		})
		.filter(
			({ version }) => !archived || compareVersions(version, archived) > 0,
		)
		.reverse()
	return [...derived, ...archive]
}

/** One release as Markdown, without its heading. */
export function releaseMarkdown(release) {
	const parts = [
		release.sha
			? `${release.date} · [${release.sha.slice(0, 7)}](${release.url})`
			: release.date,
	]
	if (release.headline) parts.push(release.headline)
	for (const group of release.groups)
		parts.push(
			`**${group.title}**`,
			group.entries.map((line) => `- ${line}`).join('\n'),
		)
	if (!release.headline && !release.groups.length)
		parts.push('Maintenance release: no change to what the package ships.')
	return parts.join('\n\n')
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
	console.log(
		changelog()
			.map((release) => `## ${release.version}\n\n${releaseMarkdown(release)}`)
			.join('\n\n'),
	)
