import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
	compareVersions,
	distTag,
	publishDecision,
	registryMetadata,
	releasePlan,
} from './release.mjs'

const tagged = {
	ref: 'refs/tags/v0.4.3',
	version: '0.4.3',
	onMain: true,
}
test('a release is a v<version> tag on a commit of main', () => {
	assert.deepEqual(releasePlan(tagged), { version: '0.4.3', tag: 'latest' })
	assert.deepEqual(
		releasePlan({
			...tagged,
			ref: 'refs/tags/v1.0.0-beta.26',
			version: '1.0.0-beta.26',
		}),
		{ version: '1.0.0-beta.26', tag: 'beta' },
	)
	assert.throws(
		() => releasePlan({ ...tagged, ref: 'refs/tags/v0.4.4' }),
		/must be v0\.4\.3/,
	)
	assert.throws(
		() => releasePlan({ ...tagged, ref: 'refs/heads/main' }),
		/must be v0\.4\.3/,
	)
	assert.throws(() => releasePlan({ ...tagged, onMain: false }), /not on main/)
	assert.throws(
		() =>
			releasePlan({
				...tagged,
				ref: 'refs/tags/v0.5.0+build.1',
				version: '0.5.0+build.1',
			}),
		/x\.y\.z/,
	)
	assert.throws(
		() =>
			releasePlan({
				...tagged,
				ref: 'refs/tags/v0.5.0-beta.01',
				version: '0.5.0-beta.01',
			}),
		/x\.y\.z/,
	)
})
test('versions compare by semver precedence', () => {
	const ordered = [
		'0.33.3',
		'1.0.0-alpha',
		'1.0.0-alpha.1',
		'1.0.0-alpha.beta',
		'1.0.0-beta',
		'1.0.0-beta.2',
		'1.0.0-beta.11',
		'1.0.0-rc.1',
		'1.0.0',
		'1.0.1',
	]
	for (let i = 0; i < ordered.length; i++)
		for (let j = 0; j < ordered.length; j++)
			assert.equal(
				compareVersions(ordered[i], ordered[j]),
				Math.sign(i - j),
				`${ordered[i]} vs ${ordered[j]}`,
			)
})
test('a prerelease publishes under beta, a release under latest', () => {
	assert.equal(distTag('1.0.0-beta.0'), 'beta')
	assert.equal(distTag('1.0.0-rc.1'), 'beta')
	assert.equal(distTag('1.0.0'), 'latest')
	assert.equal(distTag('0.33.4'), 'latest')
})
test('retries accept only identical artifacts and never move a tag backward', () => {
	const input = {
		version: '0.4.3',
		integrity: 'sha512-test',
		current: { version: '0.4.2' },
	}
	assert.equal(publishDecision(input), 'publish')
	assert.equal(publishDecision({ ...input, current: undefined }), 'publish')
	const identical = { version: '0.4.3', dist: { integrity: 'sha512-test' } }
	assert.equal(publishDecision({ ...input, existing: identical }), 'skip')
	// A re-run after a newer release published is still a skip.
	assert.equal(
		publishDecision({
			...input,
			existing: identical,
			current: { version: '0.5.0' },
		}),
		'skip',
	)
	assert.throws(
		() =>
			publishDecision({
				...input,
				existing: { version: '0.4.3', dist: { integrity: 'different' } },
			}),
		/different artifact/,
	)
	assert.throws(
		() => publishDecision({ ...input, current: { version: '0.5.0' } }),
		/latest backward/,
	)
})
test('an older prerelease never moves beta backward', () => {
	const beta = { version: '1.0.0-beta.26', integrity: 'sha512-test' }
	assert.equal(
		publishDecision({ ...beta, current: { version: '1.0.0-beta.25' } }),
		'publish',
	)
	assert.throws(
		() => publishDecision({ ...beta, current: { version: '1.0.0-beta.27' } }),
		/beta backward/,
	)
})
test('auth/server/network failures are never treated as unpublished versions', async () => {
	assert.equal(
		await registryMetadata(
			'https://registry.invalid',
			'test',
			async () => new Response('', { status: 404 }),
		),
		null,
	)
	for (const status of [401, 403, 429, 500])
		await assert.rejects(
			registryMetadata(
				'https://registry.invalid',
				'test',
				async () => new Response('', { status }),
			),
			/Registry lookup failed/,
		)
	await assert.rejects(
		registryMetadata('https://registry.invalid', 'test', async () => {
			throw new Error('network')
		}),
		/network/,
	)
})

// The team registry returns 404 for /<version> even when that version exists.
test('package documents carry existing versions and latest; malformed success is rejected', async () => {
	const document = {
		name: '@celados/glaze',
		versions: {
			'0.4.2': { version: '0.4.2', dist: { integrity: 'sha512-test' } },
		},
		'dist-tags': { latest: '0.4.2' },
	}
	const metadata = await registryMetadata(
		'https://registry.invalid/@celados%2fglaze',
		'test',
		async (url) => {
			assert.equal(url, 'https://registry.invalid/@celados%2fglaze')
			return Response.json(document)
		},
	)
	assert.equal(
		publishDecision({
			version: '0.4.2',
			integrity: 'sha512-test',
			existing: metadata.versions['0.4.2'],
			latest: metadata.versions[metadata['dist-tags'].latest],
		}),
		'skip',
	)
	await assert.rejects(
		registryMetadata('https://registry.invalid', 'test', async () =>
			Response.json({}),
		),
		/invalid package/,
	)
	await assert.rejects(
		registryMetadata('https://registry.invalid', 'test', async () =>
			Response.json({ versions: {}, 'dist-tags': { latest: '0.4.2' } }),
		),
		/missing version/,
	)
})
