// Deploys the Glaze site (glaze-explorer) and its edge-cache gateway
// (glaze-site-gateway) in the order that keeps cross-version cache poisoning
// unreachable even if any step fails (docs/site.md#edge-cache):
//
//   1. `wrangler versions upload` the built site Worker (0% traffic; static
//      assets stay isolated to this version's manifest until promoted). Read
//      the uploaded `version_id` from WRANGLER_OUTPUT_FILE_PATH.
//   2. `bun scripts/site-gateway.ts deploy --site-version <version_id>` so the
//      gateway prefixes `cf.cacheKey` and expects `<version_id>` before traffic
//      moves to it (`V_old` answers `no-store` for the seconds in between).
//   3. `wrangler versions deploy <version_id>@100% --yes` to promote the site.
//
// Usage:
//   bun scripts/site-deploy.ts
//
// Rerun this single command to recover from any partial failure, or run
// `bun scripts/site-gateway.ts deploy` to re-pin the gateway to whatever
// `glaze-explorer` version is currently serving 100% (e.g. after a rollback).
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const ROOT = resolve(import.meta.dirname, '..')
const BUILT_SITE_CONFIG = join(ROOT, 'site/dist/server/wrangler.json')
const GATEWAY_SCRIPT = join(ROOT, 'scripts/site-gateway.ts')
const SITE_WORKER_NAME = 'glaze-explorer'

type WranglerOutputEntry = {
	type?: string
	worker_name?: string
	version_id?: string | null
}

/**
 * Extracts the uploaded `version_id` from Wrangler's ND-JSON output file
 * (`WRANGLER_OUTPUT_FILE_PATH`). Throws if no matching `version-upload` record
 * with a non-empty `version_id` is present.
 */
export function parseUploadedVersionId(
	ndjson: string,
	expectedWorker = SITE_WORKER_NAME,
): string {
	let found: string | undefined
	for (const raw of ndjson.split(/\r?\n/)) {
		const line = raw.trim()
		if (!line) continue
		let entry: WranglerOutputEntry
		try {
			entry = JSON.parse(line) as WranglerOutputEntry
		} catch (error) {
			throw new Error(
				`site-deploy: invalid JSON in Wrangler output file (${(error as Error).message})`,
			)
		}
		if (entry.type !== 'version-upload') continue
		if (expectedWorker && entry.worker_name !== expectedWorker) continue
		const id =
			typeof entry.version_id === 'string' ? entry.version_id.trim() : ''
		if (id) found = id
	}
	if (!found)
		throw new Error(
			`site-deploy: no version-upload record with version_id for ${expectedWorker} in Wrangler output`,
		)
	return found
}

function run(
	command: string,
	args: string[],
	extraEnv?: Record<string, string>,
) {
	const result = spawnSync(command, args, {
		cwd: ROOT,
		stdio: 'inherit',
		env: {
			...process.env,
			WRANGLER_SEND_METRICS: 'false',
			WRANGLER_HIDE_BANNER: 'true',
			...extraEnv,
		},
	})
	if (result.status !== 0)
		throw new Error(
			`site-deploy: \`${command} ${args.join(' ')}\` exited with status ${result.status ?? 'signal'}`,
		)
}

function uploadSite(): string {
	const dir = mkdtempSync(join(tmpdir(), 'glaze-site-upload-'))
	const outputFile = join(dir, 'wrangler-output.ndjson')
	try {
		run(
			'bunx',
			['wrangler', 'versions', 'upload', '--config', BUILT_SITE_CONFIG],
			{ WRANGLER_OUTPUT_FILE_PATH: outputFile },
		)
		return parseUploadedVersionId(readFileSync(outputFile, 'utf8'))
	} finally {
		rmSync(dir, { recursive: true, force: true })
	}
}

if (
	process.argv[1] &&
	resolve(process.argv[1]) === resolve(import.meta.filename)
) {
	try {
		const versionId = uploadSite()
		console.log(
			`site-deploy: uploaded ${SITE_WORKER_NAME} version ${versionId}`,
		)
		run('bun', [GATEWAY_SCRIPT, 'deploy', '--site-version', versionId])
		run('bunx', [
			'wrangler',
			'versions',
			'deploy',
			`${versionId}@100%`,
			'--yes',
			'--config',
			BUILT_SITE_CONFIG,
		])
		console.log(`site-deploy: promoted ${SITE_WORKER_NAME} ${versionId}@100%`)
	} catch (error) {
		console.error((error as Error).message)
		process.exit(1)
	}
}
