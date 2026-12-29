import type { StorybookConfig } from 'storybook-solidjs-vite'

import { fileURLToPath } from 'node:url'

// Glaze's component browser: `stories/**/*.stories.tsx`. Conventions and
// publishing: docs/storybook.md. `stories/oracle/` is the chart oracle's Glaze side, a porting
// tool (docs/charts/solid-translation.md): the dev server serves it for `chart:oracle`, the
// static build (ui.celados.com, `bun run build`) leaves it out.
const building = process.argv.includes('build')
const config: StorybookConfig = {
	stories: building
		? ['../stories/!(oracle)/**/*.stories.tsx']
		: ['../stories/**/*.stories.tsx'],
	// public/ holds the Glaze favicon (Storybook's own is replaced, and the
	// preview links it so no request 404s in e2e error checks).
	staticDirs: ['../public'],
	addons: [],
	framework: {
		name: 'storybook-solidjs-vite',
		options: {
			// Component docgen spins up a TypeScript 6 program per file; the
			// stories render fixtures, not prop tables.
			docgen: false,
			builder: {
				viteConfigPath: fileURLToPath(
					new URL('./vite.config.ts', import.meta.url),
				),
			},
		},
	},
	core: { disableTelemetry: true, disableWhatsNewNotifications: true },
}

export default config
