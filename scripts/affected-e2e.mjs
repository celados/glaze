// Changed files → the e2e that can observe them (docs/storybook.md#affected-e2e).
//
// Four suites, two granularities:
// - Solid (`playwright.config.ts`, story iframes): per spec. A spec is affected
//   when a changed file is in its own import closure (helpers, shared semantics)
//   or in the closure of a stories file it opens: specs address stories by id
//   (`<title>--<export>`) or by fluid case (`case=fluid-x`), so the id prefixes
//   and cases in the spec's own code name its stories files.
// - Styled hydration (`tests/ssr/hydration`): all or nothing.
// - Start consumer (`verification/start`, the packed package on workerd): all
//   or nothing, by path (CONSUMER below): any shipped source, the fixture and
//   its scripts. `--full` selects it; a FULL path alone does not.
// - Solid diagnostics sweep (`tests/diagnostics`, Storybook dev): all or nothing,
//   on changes to component code, style functions, CSS, patterns, stories or the sweep.
// Shared layers (FULL below) select every suite in full: they reach nearly
// every story, and StyleX themes and motion act through CSS and timing that an
// import edge does not show.
//
// bun scripts/affected-e2e.mjs [--base <ref>] [--full] [--json] [--run] [files...]
//   --base    diff against merge-base(<ref>, HEAD); default origin/main. Local
//             runs add uncommitted and untracked files.
//   --full    select everything.
//   --json    print the selection as JSON (default: a readable summary).
//   --run     run the selected suites (`bun run test:affected`).
//   files     use these changed files instead of git.
import { spawnSync } from 'node:child_process'
import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'

import { worktreeRoot as root } from './worktree.mjs'

/** Paths whose change selects every suite in full. */
const FULL = [
	/^src\/motion\//,
	/^src\/styles\//,
	/^src\/(tokens\.ts|reset\.css|vite\.js)$/,
	/^\.storybook\//,
	/^tests\/(?!.*\.spec\.ts$)(?!conformance\/[^/]+\.contract\.ts$)(?!ssr\/)(?!diagnostics\/)/, // e2e helpers (story.ts, …)
	/^(playwright\.config\.ts|vite\.config\.ts|tsconfig\.json)$/,
	/^tooling\/ssr\/playwright[^/]*\.ts$/,
	/^(package\.json|bun\.lock)$/,
	/^patches\//,
	/^scripts\/(affected-e2e|worktree|storybook-server)\.mjs$/,
	/^\.github\/(workflows\/ci\.yml|actions\/)/,
]

const SOURCE = /\.(m?[jt]sx?)$/
/**
 * Paths the packed Solid start consumer can observe
 * (scripts/verify-start-consumer.mjs): everything the package ships from `src`,
 * which the consumer installs, compiles and type-checks.
 */
const CONSUMER = [
	/^src\//,
	/^verification\/start\//,
	/^scripts\/(verify-start-consumer|consumer-install|assert-stylex-vars)\.mjs$/,
	/^(package\.json|bun\.lock)$/,
	/^scripts\/affected-e2e\.mjs$/,
	/^\.github\/(workflows\/(ci|release)\.yml|actions\/)/,
]

/** Solid diagnostics and animation lifetime share the same story traversal. */
const DIAGNOSTICS =
	/^(?:src\/(?:components|stylex)\/|src\/.*\.css$|(?:patterns|stories|tests\/diagnostics|tooling\/diagnostics)\/)/
const INTERNAL = /^(\.|\/|#|@celados\/glaze(\/|$))/
const transpiler = new Bun.Transpiler({ loader: 'tsx' })

function walk(dir, match, out = []) {
	for (const entry of readdirSync(path.join(root, dir), {
		withFileTypes: true,
	})) {
		const rel = path.posix.join(dir, entry.name)
		if (entry.isDirectory()) {
			if (entry.name !== 'node_modules') walk(rel, match, out)
		} else if (match.test(rel)) out.push(rel)
	}
	return out
}

const imports = new Map()
/** Repo files a source file imports directly (relative, `@celados/glaze/*`). */
function directImports(file) {
	if (imports.has(file)) return imports.get(file)
	const found = []
	imports.set(file, found)
	if (!SOURCE.test(file)) return found
	let code
	try {
		code = readFileSync(path.join(root, file), 'utf8')
	} catch {
		return found
	}
	let specifiers
	try {
		specifiers = transpiler.scanImports(code).map((entry) => entry.path)
	} catch {
		return found
	}
	const from = path.join(root, path.dirname(file))
	for (const specifier of specifiers) {
		// Only specifiers that can name a repo file: resolving a package would
		// make Bun auto-install it where node_modules is absent (the plan job).
		if (!INTERNAL.test(specifier)) continue
		let resolved
		try {
			resolved = Bun.resolveSync(specifier.split('?')[0], from)
		} catch {
			continue
		}
		const rel = path.relative(root, resolved).split(path.sep).join('/')
		if (rel.startsWith('..')) continue
		found.push(rel)
	}
	return found
}

/** A file and every repo file it reaches through imports. */
function closure(entries) {
	const seen = new Set()
	const stack = [...entries]
	while (stack.length) {
		const file = stack.pop()
		if (seen.has(file)) continue
		seen.add(file)
		stack.push(...directImports(file))
	}
	return seen
}

// Storybook's `toId` sanitizer (tests/storybook/story.ts).
const sanitize = (value) =>
	value
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')

/** Every stories file with the id prefix and fluid/docs cases it renders. */
function storiesIndex() {
	return walk('stories', /\.stories\.tsx$/).map((file) => {
		const source = readFileSync(path.join(root, file), 'utf8')
		const title = /title:\s*'([^']+)'/.exec(source)?.[1]
		const cases = new Set(
			[...source.matchAll(/(?:fluidStory\(|case:)\s*'([^']+)'/g)].map(
				(match) => match[1],
			),
		)
		return { file, prefix: title && sanitize(title), cases }
	})
}

/**
 * Stories a spec opens: id prefixes (`fluid-menu--…`) and cases
 * (`case=fluid-x`) in its own code.
 */
function storiesOfSpec(spec, stories) {
	const own = [...closure([spec])].filter(
		(file) => SOURCE.test(file) && !/^(src|stories)\//.test(file),
	)
	const prefixes = new Set()
	const tokens = new Set()
	for (const file of own) {
		const source = readFileSync(path.join(root, file), 'utf8')
		for (const [, prefix] of source.matchAll(/([a-z0-9]+(?:-[a-z0-9]+)*)--/g))
			prefixes.add(prefix)
		for (const [, token] of source.matchAll(/\b((?:fluid|docs)-[a-z0-9-]+)/g))
			tokens.add(token)
	}
	return stories
		.filter(
			(story) =>
				prefixes.has(story.prefix) ||
				[...story.cases].some((name) => tokens.has(name)),
		)
		.map((story) => story.file)
}

/** Every Solid spec with the files whose change affects it. */
function solidGraph() {
	const stories = storiesIndex()
	const storyClosure = new Map()
	const closureOf = (file) => {
		if (!storyClosure.has(file)) storyClosure.set(file, closure([file]))
		return storyClosure.get(file)
	}
	// Specs, and conformance contracts (each runs itself; playwright.config.ts).
	return walk('tests', /\.spec\.ts$|^tests\/conformance\/[^/]+\.contract\.ts$/)
		.filter((file) => !/^tests\/(ssr|diagnostics)\//.test(file))
		.sort()
		.map((spec) => {
			const opened = storiesOfSpec(spec, stories)
			const files = new Set(closure([spec]))
			for (const story of opened)
				for (const file of closureOf(story)) files.add(file)
			return { spec, stories: opened, files }
		})
}

const hydrationFiles = () => closure(walk('tests/ssr/hydration', SOURCE))

/**
 * The selection for a set of changed files (repo-relative, `/`-separated).
 * `full` selects everything regardless of the files.
 */
function selectAffected(changed, { full = false } = {}) {
	const trigger = full
		? '--full'
		: changed.find((file) => FULL.some((re) => re.test(file)))
	const consumer =
		full || changed.some((file) => CONSUMER.some((re) => re.test(file)))
	if (trigger)
		return {
			mode: 'full',
			reason: full ? 'full run requested' : `${trigger} is a shared layer`,
			changed,
			solid: { full: true, specs: [] },
			hydration: true,
			consumer,
			diagnostics: true,
		}
	const hit = (files) => changed.some((file) => files.has(file))
	const specs = solidGraph()
		.filter(({ files }) => hit(files))
		.map(({ spec }) => spec)
	const hydration = hit(hydrationFiles())
	const diagnostics = changed.some((file) => DIAGNOSTICS.test(file))
	return {
		mode:
			specs.length || hydration || consumer || diagnostics
				? 'affected'
				: 'none',
		reason: `${changed.length} changed file(s)`,
		changed,
		solid: { full: false, specs },
		hydration,
		consumer,
		diagnostics,
	}
}

function git(...args) {
	const result = spawnSync('git', args, { cwd: root, encoding: 'utf8' })
	if (result.status !== 0)
		throw new Error(`git ${args.join(' ')}: ${result.stderr.trim()}`)
	return result.stdout.split('\n').filter(Boolean)
}

/** Files changed since merge-base(base, HEAD), plus local edits outside CI. */
function changedFiles(base) {
	const [mergeBase] = git('merge-base', base, 'HEAD')
	const files = new Set(git('diff', '--name-only', mergeBase, 'HEAD'))
	if (!process.env.CI) {
		for (const file of git('diff', '--name-only', 'HEAD')) files.add(file)
		for (const file of git('ls-files', '--others', '--exclude-standard'))
			files.add(file)
	}
	return [...files].sort()
}

function summary(selection) {
	const solid = selection.solid.full
		? 'all specs'
		: selection.solid.specs.length
			? selection.solid.specs.map((spec) => `\n  - ${spec}`).join('')
			: 'none'
	return [
		`Mode: ${selection.mode} (${selection.reason})`,
		`Solid e2e: ${solid}`,
		`Styled hydration: ${selection.hydration ? 'yes' : 'no'}`,
		`Start consumer: ${selection.consumer ? 'yes' : 'no'}`,
		`Solid diagnostics sweep: ${selection.diagnostics ? 'yes' : 'no'}`,
	].join('\n')
}

function run(selection) {
	const steps = []
	if (selection.solid.full) steps.push(['playwright', 'test'])
	else if (selection.solid.specs.length)
		steps.push(['playwright', 'test', ...selection.solid.specs])
	if (selection.hydration) steps.push(['bun', 'run', 'test:ssr:hydration'])
	if (selection.consumer) steps.push(['bun', 'run', 'verify:start-consumer'])
	if (selection.diagnostics) steps.push(['bun', 'run', 'test:diagnostics'])
	for (const [command, ...args] of steps) {
		console.log(`\n$ ${command} ${args.join(' ')}`)
		const result = spawnSync(
			command === 'playwright' ? 'bunx' : command,
			command === 'playwright' ? [command, ...args] : args,
			{ cwd: root, stdio: 'inherit' },
		)
		if (result.status !== 0) process.exit(result.status ?? 1)
	}
}

if (import.meta.main) {
	const argv = process.argv.slice(2)
	const flags = argv.filter((arg) => arg.startsWith('--'))
	const base = argv.includes('--base')
		? argv[argv.indexOf('--base') + 1]
		: 'origin/main'
	// Positional arguments are changed files (Bun swallows a leading `--`).
	const files = argv.filter(
		(arg, i) => !arg.startsWith('--') && argv[i - 1] !== '--base',
	)
	const changed = files.length ? files : changedFiles(base)
	const selection = selectAffected(changed, { full: flags.includes('--full') })
	if (flags.includes('--json')) console.log(JSON.stringify(selection, null, 2))
	else console.log(summary(selection))
	if (flags.includes('--run')) run(selection)
}
