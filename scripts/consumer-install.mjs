import { spawnSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

// Packed-consumer fixtures install the way the downstream apps do, with Bun,
// and with the isolated linker: a package sees only what it declares, so a
// dependency Glaze uses without declaring it fails here instead of in an app
// whose layout happens not to hoist it.

/**
 * Merges install policy (`overrides`, `trustedDependencies`) into a fixture's
 * package.json.
 */
export function amendManifest(cwd, fields) {
	const file = path.join(cwd, 'package.json')
	const manifest = JSON.parse(readFileSync(file, 'utf8'))
	writeFileSync(file, JSON.stringify({ ...manifest, ...fields }, null, 2))
}

function redactInstallOutput(output) {
	for (const name of ['CELADOS_NPM_TOKEN', 'NPM_TOKEN', 'NODE_AUTH_TOKEN']) {
		const value = process.env[name]
		if (value) output = output.replaceAll(value, '[redacted]')
	}
	return output
		.replace(/(https?:\/\/)[^\s/@]+@/g, '$1[redacted]@')
		.replace(/(Bearer |Basic )\S+/gi, '$1[redacted]')
}

/** The package manager's last lines usually name the package or registry behind a failure. */
export function installFailure(
	label,
	{ stdout, stderr, error, signal, status },
) {
	const exit = error?.message ?? signal ?? `exit ${status}`
	const details = [
		['stdout', stdout],
		['stderr', stderr],
	].map(([stream, output]) => {
		const tail = redactInstallOutput(output ?? '')
			.trimEnd()
			.split('\n')
			.slice(-25)
			.join('\n')
			.slice(-4000)
		return `${stream} (tail):\n${tail || '(empty)'}`
	})
	return `${label} (${redactInstallOutput(exit)})\n${details.join('\n')}`
}

/** Installs a fixture with the same isolated linker as downstream apps. */
export function consumerInstall(cwd, { args = [], stdio = 'pipe' } = {}) {
	const install = spawnSync(
		'bun',
		['install', '--linker', 'isolated', ...args],
		{
			cwd,
			encoding: 'utf8',
		},
	)
	if (install.status !== 0)
		throw new Error(
			installFailure(`${path.basename(cwd)}: bun install failed`, install),
		)
	if (stdio === 'inherit') {
		process.stdout.write(redactInstallOutput(install.stdout))
		process.stderr.write(redactInstallOutput(install.stderr))
	}
}

/**
 * A fixture's own executable (`node_modules/.bin/<name>`), run without a
 * package manager in between.
 */
export const consumerBin = (cwd, name) =>
	path.join(cwd, 'node_modules', '.bin', name)
