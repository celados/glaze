import { defineHarnessConfig } from '@celados/harness'

export default defineHarnessConfig({
	typecheck: {
		programs: [
			{ project: 'tsconfig.json', slow: true },
			// The published source, as strict as an app may be (noUncheckedIndexedAccess).
			{ project: 'tsconfig.library.json' },
			// The documentation site (docs/site.md): a Solid start-mode consumer.
			{ project: 'site/tsconfig.json' },
			// The site's gateway Worker (docs/site.md#edge-cache).
			{ project: 'site/gateway/tsconfig.json' },
		],
		exclude: {
			'verification/start/tsconfig.json':
				'The packed Solid start consumer: installed and type-checked with its own tsrs by scripts/verify-start-consumer.mjs.',
		},
	},
})
