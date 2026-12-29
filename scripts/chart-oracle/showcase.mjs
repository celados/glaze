// The reference side of the chart oracle: the bklit-tanstack-charts showcase (React, the migrated
// charts) at pinned commits, with Glaze's reference cases synced in as `/oracle/<id>` routes.
// Lives in the main checkout's `.scratch/` so every worktree shares one clone and one install.
import { execFileSync, spawn } from 'node:child_process'
import {
	copyFileSync,
	cpSync,
	existsSync,
	mkdirSync,
	openSync,
	readFileSync,
	readdirSync,
	rmSync,
	writeFileSync,
} from 'node:fs'
import path from 'node:path'

import { worktreeId, worktreeRoot } from '../worktree.mjs'
import { assertPnpm, SHOWCASE_INSTALLED } from './doctor.mjs'

const REPO = 'https://github.com/toomingos/bklit-tanstack-charts-migration.git'
const REF = '9bdabac'
export const SHOWCASE_PORT = Number(process.env.CHART_ORACLE_PORT ?? 5200)
export const showcaseUrl = `http://localhost:${SHOWCASE_PORT}`

const mainRoot = path.dirname(
	path.resolve(
		worktreeRoot,
		execFileSync('git', ['rev-parse', '--git-common-dir'], {
			cwd: worktreeRoot,
			encoding: 'utf8',
		}).trim(),
	),
)
const cloneDir = path.join(mainRoot, '.scratch/bklit-tanstack-charts-migration')
export const showcaseDir = path.join(cloneDir, 'showcase')
const oracleSrc = path.join(worktreeRoot, 'verification/charts/oracle')
// Each worktree syncs into its own route and source folder, so parallel batches share one server
// and one install without overwriting each other's cases.
const slug = `oracle-${worktreeId}`

/** URL of a case's reference page. */
export const oracleRoute = (id) => `${showcaseUrl}/${slug}/${id}`

const run = (cmd, args, cwd) =>
	execFileSync(cmd, args, { cwd, stdio: 'inherit' })

function ensureClone() {
	if (!existsSync(cloneDir)) {
		run('git', ['clone', '-q', REPO, cloneDir], mainRoot)
		run('git', ['checkout', '-q', REF], cloneDir)
	}
	if (!existsSync(path.join(showcaseDir, 'repos/bklit-ui'))) {
		run('bash', ['scripts/clone-repos.sh'], showcaseDir)
	}
	// A marker, not node_modules itself: an install that failed halfway leaves node_modules behind.
	if (!existsSync(SHOWCASE_INSTALLED)) {
		assertPnpm()
		// The pinned showcase leaves `allowBuilds.sharp` unanswered, which newer pnpm turns into a
		// failed install; the oracle needs no native build (sharp is Next's image optimizer).
		run('pnpm', ['install', '--config.strict-dep-builds=false'], showcaseDir)
		writeFileSync(SHOWCASE_INSTALLED, `${new Date().toISOString()}\n`)
	}
}

// The shared clone can already contain this patch from another worktree. Never
// replace other edits to the pinned stylesheet, and verify the patch after applying it.
function ensureHeatmapCompositing() {
	const stylesheet = 'showcase/migrated/charts/styles.css'
	const patch = path.join(
		oracleSrc,
		'showcase/heatmap-tooltip-compositing.patch',
	)
	const expected = readFileSync(patch, 'utf8')
	const diff = () =>
		execFileSync(
			'git',
			['diff', '--no-ext-diff', '--full-index', REF, '--', stylesheet],
			{ cwd: cloneDir, encoding: 'utf8' },
		)
	const current = diff()
	if (current === expected) return
	if (current === '') {
		run('git', ['apply', patch], cloneDir)
		if (diff() === expected) return
	}
	throw new Error(
		`Unexpected reference heatmap stylesheet in ${cloneDir}; expected ${patch} on ${REF}`,
	)
}

/** Copies the reference cases, fixtures and frame into the showcase and writes one page per case. */
function sync() {
	const dest = path.join(showcaseDir, 'oracle-src', worktreeId)
	rmSync(dest, { recursive: true, force: true })
	for (const dir of ['reference', 'fixtures']) {
		cpSync(path.join(oracleSrc, dir), path.join(dest, dir), { recursive: true })
	}
	copyFileSync(path.join(oracleSrc, 'frame.css'), path.join(dest, 'frame.css'))
	mkdirSync(path.join(showcaseDir, 'public/oracle'), { recursive: true })
	copyFileSync(
		path.join(
			worktreeRoot,
			'node_modules/@fontsource-variable/inter/files/inter-latin-opsz-normal.woff2',
		),
		path.join(showcaseDir, 'public/oracle/inter.woff2'),
	)
	writeFileSync(
		path.join(dest, 'face.css'),
		"@font-face { font-family: 'Inter Variable'; font-style: normal; font-display: block; font-weight: 100 900; src: url(/oracle/inter.woff2) format('woff2-variations'); }\n" +
			// The tooltip surface is Glaze's (styles/chart.stylex.ts): the reference gets Glaze's popover, item radius and muted text, so a diff is the chart's.
			// Same font file as Storybook (@fontsource-variable/inter/opsz.css).
			'.oracle-box { --radius-lg: 8px; --chart-tooltip-background: #fff; --chart-tooltip-muted: #737373; }\n' +
			'@media (prefers-color-scheme: dark) { .oracle-box { --chart-tooltip-background: #252525; --chart-tooltip-muted: #A3A3A3; } }\n',
	)
	const app = path.join(showcaseDir, 'app', slug)
	rmSync(app, { recursive: true, force: true })
	mkdirSync(app, { recursive: true })
	writeFileSync(
		path.join(app, 'layout.tsx'),
		`import '../../oracle-src/${worktreeId}/face.css'\nimport '../../oracle-src/${worktreeId}/frame.css'\nimport type { ReactNode } from 'react'\n\nexport default function OracleLayout({ children }: { children: ReactNode }) {\n\treturn <div id="oracle-root">{children}</div>\n}\n`,
	)
	for (const file of readdirSync(path.join(oracleSrc, 'reference'))) {
		if (!file.endsWith('.tsx')) continue
		const id = file.slice(0, -4)
		mkdirSync(path.join(app, id), { recursive: true })
		writeFileSync(
			path.join(app, id, 'page.tsx'),
			`'use client'\nimport Case from '../../../oracle-src/${worktreeId}/reference/${id}'\n\nexport default function Page() {\n\treturn <Case />\n}\n`,
		)
	}
}

async function up() {
	try {
		const res = await fetch(showcaseUrl, { signal: AbortSignal.timeout(2000) })
		return res.status < 500
	} catch {
		return false
	}
}

/** Clone, install, sync and serve; reuses a running dev server (it hot-reloads the synced files). */
export async function ensureShowcase() {
	ensureClone()
	ensureHeatmapCompositing()
	sync()
	if (await up()) return
	const log = path.join(mainRoot, '.scratch/bklit-showcase-dev.log')
	const child = spawn(
		'pnpm',
		['exec', 'next', 'dev', '--turbopack', '-p', String(SHOWCASE_PORT)],
		{
			cwd: showcaseDir,
			detached: true,
			stdio: ['ignore', openSync(log, 'a'), openSync(log, 'a')],
		},
	)
	child.unref()
	for (let i = 0; i < 120; i++) {
		if (await up()) return
		await new Promise((r) => setTimeout(r, 1000))
	}
	throw new Error(`showcase did not start on ${showcaseUrl}; see ${log}`)
}
