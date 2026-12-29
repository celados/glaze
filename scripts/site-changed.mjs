// Whether ui.celados.com (the site and Storybook under /storybook/) needs a deploy: something it renders changed since
// the commit of the last run of site.yml whose Deploy step succeeded. The
// nightly run skips the build otherwise (.github/workflows/site.yml).
//
// node scripts/site-changed.mjs   (in Actions: GITHUB_TOKEN, GITHUB_REPOSITORY, GITHUB_OUTPUT)
import { execFileSync } from 'node:child_process'
import { appendFileSync } from 'node:fs'

/** What the site renders or how it is built and deployed (git pathspecs). */
const SITE = [
	'src',
	'site',
	'patterns',
	'stories',
	'.storybook',
	'public',
	'verification/fluid',
	':(glob)tsconfig*.json',
	'scripts/servers.mjs',
	'scripts/verify-storybook-site.mjs',
	'scripts/site-changed.mjs',
	'scripts/site-check.ts',
	'scripts/site-gateway.ts',
	'scripts/discovery-groups.json',
	'verification/start/tooling',
	'package.json',
	'bun.lock',
	'.github/actions',
	'.github/workflows/site.yml',
]

const api = async (path) => {
	const response = await fetch(
		`${process.env.GITHUB_API_URL ?? 'https://api.github.com'}/repos/${process.env.GITHUB_REPOSITORY}/${path}`,
		{
			headers: {
				Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
				Accept: 'application/vnd.github+json',
			},
			signal: AbortSignal.timeout(30_000),
		},
	)
	if (!response.ok) throw new Error(`GET ${path}: HTTP ${response.status}`)
	return response.json()
}

/**
 * The commit of the newest run on main that deployed (its Deploy step
 * succeeded).
 */
async function lastDeployed() {
	const { workflow_runs: runs } = await api(
		'actions/workflows/site.yml/runs?branch=main&status=success&per_page=30',
	)
	for (const run of runs) {
		const { jobs } = await api(`actions/runs/${run.id}/jobs`)
		const deployed = jobs.some((job) =>
			job.steps?.some(
				(step) => step.name === 'Deploy' && step.conclusion === 'success',
			),
		)
		if (deployed) return run.head_sha
	}
	return undefined
}

const git = (...args) =>
	execFileSync('git', args, { encoding: 'utf8', stdio: 'pipe' })
const isAncestor = (sha) => {
	try {
		git('merge-base', '--is-ancestor', sha, 'HEAD')
		return true
	} catch {
		return false
	}
}
const unchangedSince = (sha) => {
	try {
		git('diff', '--quiet', sha, 'HEAD', '--', ...SITE)
		return true
	} catch {
		return false
	}
}

if (import.meta.main ?? process.argv[1] === import.meta.filename) {
	const sha = await lastDeployed()
	const changed = !sha || !isAncestor(sha) || !unchangedSince(sha)
	const reason = !sha
		? 'no earlier deploy found'
		: !isAncestor(sha)
			? `last deploy ${sha.slice(0, 8)} is not an ancestor of HEAD`
			: changed
				? `the site changed since ${sha.slice(0, 8)}`
				: `nothing the site renders changed since ${sha.slice(0, 8)}`
	console.log(`changed=${changed}: ${reason}`)
	if (process.env.GITHUB_OUTPUT)
		appendFileSync(process.env.GITHUB_OUTPUT, `changed=${changed}\n`)
	if (process.env.GITHUB_STEP_SUMMARY)
		appendFileSync(
			process.env.GITHUB_STEP_SUMMARY,
			`Site: ${changed ? 'deploying' : 'skipped'} (${reason})\n`,
		)
}
