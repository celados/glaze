#!/usr/bin/env node
// The review router (docs/review-router.md): maps a change to the rule sets,
// docs and skills its reviewer must read, from docs/review-router.json.
//
//   bun run review:plan [--base <ref>]   the brief for the change against the
//                                        merge base with <ref> (default
//                                        origin/next), uncommitted and
//                                        untracked files included
//   bun run review:plan --all            every route
//   --json                               the plan as data
//   --check                              (in lint) every `read` path exists,
//                                        every glob matches a tracked file and
//                                        every tracked file under `covers` has
//                                        a route
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const routerFile = 'docs/review-router.json'

/** `**` any depth, `*` within one segment; everything else literal. */
export const globToRegExp = (glob) =>
	new RegExp(
		`^${glob
			.split(/(\*\*\/?|\*)/)
			.map((part) =>
				part === '**/' || part === '**'
					? '.*'
					: part === '*'
						? '[^/]*'
						: part.replace(/[.+?^${}()|[\]\\]/g, '\\$&'),
			)
			.join('')}$`,
	)

/** The first route whose globs match wins, so order routes specific first. */
export function routeOf(router, file) {
	return router.routes.find((route) =>
		route.paths.some((glob) => globToRegExp(glob).test(file)),
	)
}

/**
 * A cross-cutting rule set (`rules` in the router) applies to a file wherever
 * its route is: the file matches one of its `always` globs, or one of its
 * `paths` globs and, when the rule has `contains`, its text matches that
 * pattern (Solid code is any `.tsx`, or a `.ts` that imports Solid). A route answers "what governs this directory";
 * a rule answers "what governs this kind of code".
 */
export function rulesOf(router, file, read) {
	const matches = (globs = []) =>
		globs.some((glob) => globToRegExp(glob).test(file))
	return (router.rules ?? []).filter(
		(rule) =>
			matches(rule.always) ||
			(matches(rule.paths) &&
				(!rule.contains || new RegExp(rule.contains, 'm').test(read(file)))),
	)
}

/** A `read` entry: repo-relative, or `~/…` in the workspace. */
export const resolveRead = (root, file) =>
	file.startsWith('~/')
		? path.join(homedir(), file.slice(2))
		: path.join(root, file)

export function plan(router, files, read = () => '') {
	const byRule = new Map()
	for (const file of files)
		for (const rule of rulesOf(router, file, read))
			byRule.set(rule.id, [...(byRule.get(rule.id) ?? []), file])
	const byRoute = new Map()
	const unrouted = []
	for (const file of files) {
		const route = routeOf(router, file)
		if (!route) unrouted.push(file)
		else byRoute.set(route.id, [...(byRoute.get(route.id) ?? []), file])
	}
	return {
		routes: router.routes
			.filter((route) => byRoute.has(route.id))
			.map((route) => ({ ...route, files: byRoute.get(route.id) })),
		rules: (router.rules ?? [])
			.filter((rule) => byRule.has(rule.id))
			.map((rule) => ({ ...rule, files: byRule.get(rule.id) })),
		unrouted,
	}
}

export function check(router, tracked, exists) {
	const problems = []
	for (const route of [...router.routes, ...(router.rules ?? [])]) {
		for (const file of route.read)
			if (!exists(file))
				problems.push(
					`${routerFile}: ${route.id} reads ${file}, which is missing`,
				)
		for (const glob of route.paths)
			if (
				!route.contains &&
				!tracked.some((file) => globToRegExp(glob).test(file))
			)
				problems.push(
					`${routerFile}: ${route.id} path ${glob} matches no tracked file`,
				)
	}
	const covered = (file) =>
		router.covers.some((dir) => file === dir || file.startsWith(`${dir}/`))
	for (const file of tracked)
		if (covered(file) && !routeOf(router, file))
			problems.push(
				`${file}: no route in ${routerFile}; add its directory to a route`,
			)
	return problems
}

const git = (root, ...args) =>
	spawnSync('git', args, { cwd: root, encoding: 'utf8' }).stdout ?? ''
const lines = (text) => text.split('\n').filter(Boolean)

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	const root = process.cwd()
	const args = process.argv.slice(2)
	const router = JSON.parse(readFileSync(path.join(root, routerFile), 'utf8'))
	const tracked = lines(git(root, 'ls-files'))
	if (args.includes('--check')) {
		const problems = check(router, tracked, (file) =>
			file.startsWith('~/') && process.env.CI
				? true
				: existsSync(resolveRead(root, file)),
		)
		for (const problem of problems) console.error(problem)
		process.exit(problems.length ? 1 : 0)
	}
	let files = tracked
	if (!args.includes('--all')) {
		const base = args.includes('--base')
			? args[args.indexOf('--base') + 1]
			: 'origin/next'
		const fork = git(root, 'merge-base', 'HEAD', base).trim() || base
		files = [
			...new Set([
				...lines(git(root, 'diff', '--name-only', fork)),
				...lines(git(root, 'ls-files', '--others', '--exclude-standard')),
			]),
		]
	}
	const readSource = (file) => {
		const full = path.join(root, file)
		return existsSync(full) ? readFileSync(full, 'utf8') : ''
	}
	const result = plan(router, files, readSource)
	if (args.includes('--json')) console.log(JSON.stringify(result, null, '\t'))
	else {
		for (const route of result.routes) {
			console.log(`## ${route.id} (${route.files.length} files)`)
			console.log(`Read: ${route.read.join(', ')}`)
			console.log(`Check: ${route.check}\n`)
		}
		for (const rule of result.rules) {
			console.log(`## ${rule.id} (cross-cutting, ${rule.files.length} files)`)
			console.log(`Read: ${rule.read.join(', ')}`)
			console.log(`Check: ${rule.check}\n`)
		}
		if (result.unrouted.length)
			console.log(`Unrouted (general review): ${result.unrouted.join(', ')}`)
	}
}
