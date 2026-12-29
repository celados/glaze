// The library/patterns boundary (docs/architecture.md#library-and-patterns):
// - src/ (the published library) never imports patterns/, stories/ or
//   verification/: nothing outside the package may leak into it.
// - patterns/ (source apps copy in) reaches the library only through the
//   public `@celados/glaze/*` specifiers, so a copied pattern compiles in an
//   app unchanged; among patterns, relative imports are allowed.
// - site/ (the documentation site, docs/site.md) is a consumer too: it reaches
//   the library only through `@celados/glaze/*`. It may read patterns/ (as an
//   app copies them), the discovery groups, the changelog generator (its build
//   reads git) and the shared start-mode tooling.
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

const files = (directory) =>
	readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
		const file = path.join(directory, entry.name)
		if (
			entry.isDirectory() &&
			/^(dist|node_modules|\.wrangler)$/.test(entry.name)
		)
			return []
		return entry.isDirectory()
			? files(file)
			: /\.(tsx?|m?js)$/.test(entry.name)
				? [file]
				: []
	})
const specifiers = (source) =>
	[
		...source.matchAll(
			/(?:import|export)\s[^'"]*?from\s*['"]([^'"]+)['"]|import\s*\(\s*['"]([^'"]+)['"]\s*\)|import\s+['"]([^'"]+)['"]/g,
		),
	].map((m) => m[1] ?? m[2] ?? m[3])

const violations = []
const check = (layer, rule) => {
	const root = path.resolve(layer)
	for (const file of files(root)) {
		for (const specifier of specifiers(readFileSync(file, 'utf8'))) {
			if (!specifier.startsWith('.')) continue
			const target = path.relative(
				process.cwd(),
				path.resolve(path.dirname(file), specifier),
			)
			const reason = rule(target)
			if (reason)
				violations.push(
					`${path.relative(process.cwd(), file)}: ${specifier}: ${reason}`,
				)
		}
	}
}

check('src', (target) =>
	/^(patterns|stories|verification|site)(\/|$)/.test(target)
		? 'the library never imports patterns, stories, verification or the site'
		: null,
)
check('patterns', (target) =>
	target.startsWith(`patterns${path.sep}`)
		? null
		: 'a pattern reaches the library through `@celados/glaze/*`, never a relative path out of patterns/',
)

check('site', (target) =>
	/^(site|patterns)(\/|$)/.test(target) ||
	target === path.join('scripts', 'discovery-groups.json') ||
	target === path.join('scripts', 'changelog.mjs') ||
	target.startsWith(path.join('verification', 'start', 'tooling'))
		? null
		: 'the site reaches the library through `@celados/glaze/*`, never a relative path into src/',
)

if (violations.length) {
	console.error(violations.join('\n'))
	process.exitCode = 1
} else {
	console.log('Library/patterns boundary: clean')
}
