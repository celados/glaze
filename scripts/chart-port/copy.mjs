// Copies source files of the bklit-tanstack-charts migration into Glaze's chart layers
// (docs/charts/port-plan.md#layers), rewriting relative imports to the new locations and the
// `bkm` prefix to `gc`. Pure TypeScript lands ready to use; a file that imports React lands where
// its Solid translation belongs and is marked for translation at the top.
//
//   bun scripts/chart-port/copy.mjs <path under migrated/charts/...> [--closure] [--force] [--dry]
//
// --closure follows relative imports from the given files. Existing targets are kept unless
// --force (a translated file is never overwritten by accident). Files the port drops (the
// children-carrier machinery) are skipped and listed.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { parseArgs } from 'node:util'

import { showcaseDir } from '../chart-oracle/showcase.mjs'
import { worktreeRoot } from '../worktree.mjs'

const { values, positionals } = parseArgs({
	allowPositionals: true,
	options: {
		closure: { type: 'boolean', default: false },
		force: { type: 'boolean', default: false },
		dry: { type: 'boolean', default: false },
	},
})

export const sourceRoot = path.join(showcaseDir, 'migrated/charts')

/** Children-carrier machinery and React-only plumbing the data-props API replaces. */
export const DROPPED = new Set([
	'children.ts',
	'kit/carrier-registry.tsx',
	'kit/carrier-props.ts',
	'kit/stable-children.tsx',
	'kit/role.ts',
	'kit/cartesian/carriers.ts',
	'kit/cartesian/overlay-carriers.ts',
	'kit/cartesian/background-carrier.ts',
	'kit/use-sanitized-id.ts',
	'kit/use-hydrating.ts',
])

/** Source modules replaced by a Glaze module: imports are pointed at it, nothing is copied. Files
 *  split during the port are listed here once their Glaze home exists, so later copies import it. */
export const REPLACED = new Map([
	['kit/read-children.ts', 'src/charts/table.ts'],
	['kit/cn.ts', 'src/charts/table.ts'],
	['kit/theme.ts', 'src/charts/theme.ts'],
	['kit/types.ts', 'src/charts/types.ts'],
	['kit/gradients.ts', 'src/charts/gradients.ts'],
	['kit/cartesian/plot-size.ts', 'src/charts/cartesian/plot-size.ts'],
	['kit/cartesian/chart-config.tsx', 'src/motion/chart/config.ts'],
	['kit/cartesian/features.ts', 'src/charts/cartesian/features.ts'],
])

/** Framework-neutral DOM attachments and motion values: src/motion/chart. */
const MOTION = new Map([
	['kit/cartesian/hover-overlay.ts', 'hover-overlay.ts'],
	['kit/tooltip/box-motion.ts', 'tooltip/box-motion.ts'],
	['kit/tooltip/bklit-tooltip-portal.ts', 'tooltip/tooltip-portal.ts'],
	['kit/tooltip/bklit-tooltip.ts', 'tooltip/tooltip-presence.ts'],
	[
		'kit/tooltip/sized-tooltip-placement.ts',
		'tooltip/sized-tooltip-placement.ts',
	],
	['kit/tooltip/track-panel-size.ts', 'tooltip/track-panel-size.ts'],
	['kit/tooltip/write-placement.ts', 'tooltip/write-placement.ts'],
	['kit/entrance/entrance-origin.ts', 'entrance-origin.ts'],
	['kit/host-write.ts', 'host-write.ts'],
	['kit/motion/band-spring.ts', 'band-spring.ts'],
])

const isReact = (src) =>
	/from ["']react["']|from ["']react\//.test(src) ||
	/from ["']@tanstack\/react-charts/.test(src)

/** Glaze path (relative to the worktree) of a source file, or null when the port drops it. */
export function target(rel, src) {
	if (DROPPED.has(rel)) return null
	if (REPLACED.has(rel)) return REPLACED.get(rel)
	if (rel === 'styles.css') return 'src/chart.css'
	if (MOTION.has(rel)) return `src/motion/chart/${MOTION.get(rel)}`
	if (rel.startsWith('kit/motion/'))
		return `src/motion/chart/${rel.slice('kit/motion/'.length)}`
	const inner = rel.startsWith('kit/') ? rel.slice(4) : rel
	// Top-level chart files become the public components; everything else is the chart kit (src/charts),
	// the Solid shells included: a public layer, so an app composes its own chart from it.
	if (isReact(src) && !rel.includes('/')) return `src/components/${inner}`
	return `src/charts/${inner}`
}

function resolve(fromRel, spec) {
	if (!spec.startsWith('.')) return null
	const base = path.normalize(path.join(path.dirname(fromRel), spec))
	for (const ext of ['.ts', '.tsx', '/index.ts', '/index.tsx', '']) {
		const p = base + ext
		if (existsSync(path.join(sourceRoot, p)) && !p.endsWith('/')) {
			try {
				readFileSync(path.join(sourceRoot, p))
				return p
			} catch {}
		}
	}
	return null
}

const IMPORT =
	/((?:import|export)\s[^'"]*?from\s+|import\(\s*)(['"])([^'"]+)\2/g

function rewrite(rel, dest, src) {
	return src
		.replace(IMPORT, (m, head, q, spec) => {
			const r = resolve(rel, spec)
			if (!r) return m
			const t = target(r, readFileSync(path.join(sourceRoot, r), 'utf8'))
			if (!t) return `${head}${q}${spec}${q} /* PORT: dropped module ${r} */`
			let next = path.relative(path.dirname(dest), t).replace(/\.(tsx?)$/, '')
			if (!next.startsWith('.')) next = `./${next}`
			return `${head}${q}${next}${q}`
		})
		.replaceAll('bkm', 'gc')
}

const queue = positionals.map((p) => path.normalize(p))
const seen = new Set()
const written = []
const kept = []
const dropped = []
while (queue.length) {
	const rel = queue.shift()
	if (seen.has(rel)) continue
	seen.add(rel)
	const src = readFileSync(path.join(sourceRoot, rel), 'utf8')
	const dest = target(rel, src)
	if (values.closure) {
		for (const m of src.matchAll(IMPORT)) {
			const r = resolve(rel, m[3])
			if (r && !seen.has(r)) queue.push(r)
		}
	}
	if (!dest || REPLACED.has(rel)) {
		dropped.push(rel)
		continue
	}
	const abs = path.join(worktreeRoot, dest)
	if (existsSync(abs) && !values.force) {
		kept.push(dest)
		continue
	}
	let out = rewrite(rel, dest, src)
	const header = `// Ported from bklit-tanstack-charts (MIT) migrated/charts/${rel} at 9bdabac.\n`
	out = isReact(src)
		? `// @ts-nocheck -- PORT: pending translation (docs/charts/port-plan.md); not imported by any ported chart yet.\n${header}// PORT: React -> Solid 2 translation pending (docs/charts/solid-translation.md).\n${out}`
		: `${header}${out}`
	if (rel === 'styles.css') out = out.replace(/^\/\/ (.*)\n/gm, '/* $1 */\n')
	written.push(`${isReact(src) ? 'R' : '-'} ${dest}`)
	if (!values.dry) {
		mkdirSync(path.dirname(abs), { recursive: true })
		writeFileSync(abs, out)
	}
}
console.log(written.join('\n'))
if (kept.length)
	console.log(
		`kept ${kept.length} existing (use --force to overwrite): ${kept.join(', ')}`,
	)
if (dropped.length) console.log(`dropped: ${dropped.join(', ')}`)
