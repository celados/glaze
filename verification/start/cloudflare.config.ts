import { defineConfig } from 'cf/config'

// The Worker, without routes, bindings or an account: the check only builds and previews.
export default defineConfig({
	worker: {
		name: 'glaze-start-consumer',
		entrypoint: './src/worker.ts',
		compatibilityDate: '2026-09-15',
		compatibilityFlags: ['nodejs_compat'],
		workersDev: false,
		previewUrls: false,
	},
})
