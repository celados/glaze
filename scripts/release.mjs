import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const numeric = /^(0|[1-9]\d*)$/
const identifier = /^(?:0|[1-9]\d*|\d*[A-Za-z-][0-9A-Za-z-]*)$/

/** `x.y.z` or a semver prerelease `x.y.z-<ids>`; no build metadata. */
function parseVersion(value) {
	const match =
		/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z.-]+))?$/.exec(
			String(value),
		)
	const pre = match?.[4]?.split('.') ?? []
	if (!match || !pre.every((id) => identifier.test(id)))
		throw new Error(
			`Only x.y.z or x.y.z-<prerelease> versions are supported: ${value}`,
		)
	return { core: match.slice(1, 4).map(BigInt), pre }
}

/** Semver precedence: a prerelease sorts before its release. */
export function compareVersions(a, b) {
	const left = parseVersion(a)
	const right = parseVersion(b)
	for (let i = 0; i < 3; i++) {
		if (left.core[i] !== right.core[i])
			return left.core[i] > right.core[i] ? 1 : -1
	}
	if (!left.pre.length || !right.pre.length)
		return Math.sign(right.pre.length - left.pre.length)
	for (let i = 0; i < Math.max(left.pre.length, right.pre.length); i++) {
		const x = left.pre[i]
		const y = right.pre[i]
		if (x === undefined) return -1
		if (y === undefined) return 1
		if (x === y) continue
		const xn = numeric.test(x)
		const yn = numeric.test(y)
		if (xn && yn) return BigInt(x) > BigInt(y) ? 1 : -1
		if (xn !== yn) return xn ? -1 : 1
		return x > y ? 1 : -1
	}
	return 0
}

/**
 * The dist-tag a version publishes under: a prerelease goes to `beta` and
 * never moves `latest`; a release goes to `latest`.
 */
export function distTag(version) {
	return parseVersion(version).pre.length ? 'beta' : 'latest'
}

/**
 * A release is a pushed tag `v<version>` on a commit of `main`
 * (.github/workflows/release.yml): the tag must name package.json's version,
 * and the tagged commit must be on `main`, so nothing publishes from a branch.
 */
export function releasePlan({ ref, version, onMain }) {
	compareVersions(version, version)
	if (ref !== `refs/tags/v${version}`)
		throw new Error(
			`The tag (${ref}) must be v${version}, package.json's version at the tagged commit`,
		)
	if (!onMain)
		throw new Error(
			'The tagged commit is not on main: push it to main first, then tag it',
		)
	return { version, tag: distTag(version) }
}

export async function registryMetadata(url, token, fetcher = fetch) {
	const response = await fetcher(url, {
		headers: { Authorization: `Bearer ${token}` },
		signal: AbortSignal.timeout(30_000),
	})
	if (response.status === 404) return null
	if (!response.ok)
		throw new Error(`Registry lookup failed: HTTP ${response.status}`)
	const metadata = await response.json()
	if (!metadata?.versions || !metadata?.['dist-tags'])
		throw new Error('Registry returned an invalid package document')
	const latest = metadata['dist-tags'].latest
	if (latest && !metadata.versions[latest])
		throw new Error('Registry latest points to a missing version')
	return metadata
}

/**
 * Publish, skip an identical existing version, or refuse. `current` is the
 * version the release's dist-tag points at now: `beta` for a prerelease,
 * `latest` for a release. Neither tag moves backward, so an older tag that
 * finishes after a newer one fails instead of repointing the tag.
 */
export function publishDecision({ version, integrity, existing, current }) {
	if (existing) {
		if (existing.version !== version || existing.dist?.integrity !== integrity)
			throw new Error(
				'Version already exists with a different artifact; bump package.json version',
			)
		return 'skip'
	}
	if (current && compareVersions(version, current.version) < 0)
		throw new Error(
			`Refusing to move ${distTag(version)} backward from ${current.version} to ${version}`,
		)
	return 'publish'
}

async function main() {
	const manifest = JSON.parse(readFileSync('package.json', 'utf8'))
	const mode = process.argv[2]
	if (mode === 'plan') {
		let onMain = true
		try {
			execFileSync('git', [
				'merge-base',
				'--is-ancestor',
				'HEAD',
				'origin/main',
			])
		} catch {
			onMain = false
		}
		const plan = releasePlan({
			ref: process.env.GITHUB_REF,
			version: manifest.version,
			onMain,
		})
		for (const [key, value] of Object.entries(plan))
			appendFileSync(process.env.GITHUB_OUTPUT, `${key}=${value}\n`)
		console.log(plan)
		return
	}
	if (!['check', 'publish'].includes(mode))
		throw new Error('Use plan, check or publish')
	if (
		manifest.name !== '@celados/glaze' ||
		manifest.publishConfig.registry !== 'https://npm.celados.com'
	)
		throw new Error('Unexpected package or registry')
	// The token the shared setup action (celados/.github setup-celados-npm)
	// renders into the job's npm user config; the registry reads below need it
	// directly. One name for the whole job: release.yml sets it at job level.
	const token = process.env.CELADOS_NPM_TOKEN
	if (!token) throw new Error('CELADOS_NPM_TOKEN is required')
	const tarball = '.scratch/release/glaze.tgz'
	const packed = JSON.parse(
		execFileSync('tar', ['-xOf', tarball, 'package/package.json'], {
			encoding: 'utf8',
		}),
	)
	if (packed.name !== manifest.name || packed.version !== manifest.version)
		throw new Error('Packed identity differs from the checkout')
	const integrity = `sha512-${createHash('sha512').update(readFileSync(tarball)).digest('base64')}`
	const base = `${manifest.publishConfig.registry}/${manifest.name.replace('/', '%2f')}`
	// npflared exposes a packument, not npm's optional /<version> endpoint.
	const metadata = await registryMetadata(base, token)
	const existing = metadata?.versions?.[manifest.version]
	const tag = distTag(manifest.version)
	const current = metadata?.versions?.[metadata?.['dist-tags']?.[tag]]
	const decision = publishDecision({
		version: manifest.version,
		integrity,
		existing,
		current,
	})
	if (mode === 'publish' && decision === 'publish')
		execFileSync(
			'bun',
			['publish', tarball, '--access', 'public', '--tag', tag],
			{ stdio: 'inherit' },
		)
	if (mode === 'publish') {
		const confirmed = await registryMetadata(base, token)
		const published = confirmed?.versions?.[manifest.version]
		if (
			!published ||
			publishDecision({
				version: manifest.version,
				integrity,
				existing: published,
			}) !== 'skip'
		)
			throw new Error('Published artifact verification failed')
		// A re-run of an already published version leaves the tag where a
		// newer release may have moved it.
		if (
			decision === 'publish' &&
			confirmed?.['dist-tags']?.[tag] !== manifest.version
		)
			throw new Error(`Registry ${tag} does not match this release`)
	}
	const receipt = {
		name: manifest.name,
		version: manifest.version,
		registry: manifest.publishConfig.registry,
		integrity,
		mode,
		decision,
		tag,
		commit: process.env.GITHUB_SHA,
	}
	writeFileSync(
		'.scratch/release/package.json',
		JSON.stringify(receipt, null, 2) + '\n',
	)
	console.log(receipt)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
	await main()
