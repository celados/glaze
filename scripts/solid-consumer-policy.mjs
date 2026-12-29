import { amendManifest } from './consumer-install.mjs'

/** A dependency's overrides do not propagate to an independent consumer. */
export function writeSolidConsumerPolicy(consumer, manifest) {
	const overrides = {}
	for (const name of [
		'@solidjs/signals',
		'@solidjs/compiler',
		'@solidjs/babel-plugin',
	])
		overrides[name] = manifest.overrides[name]
	amendManifest(consumer, { overrides })
}
