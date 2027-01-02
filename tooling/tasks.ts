/**
 * Glaze's Vite Task graph (`vp run <task>`): each check is its own cached task
 * tracked by the files it reads (`auto: true`), running in parallel as
 * `dependsOn` allows.
 */
type Task = {
	command: string
	dependsOn?: string[]
	cache?:
		| false
		| { input?: (string | { auto: true })[]; untrackedEnv?: string[] }
}

const TOOL_CACHES = [
	'.fallow',
	'node_modules/.vite',
	'node_modules/.vite-temp',
	'node_modules/.cache',
	'storybook-static',
	'test-results',
	'playwright-report',
	'.wrangler',
].flatMap((dir) => [`!${dir}`, `!${dir}/**`])

const cached = (command: string, dependsOn: string[] = []): Task => ({
	command,
	dependsOn,
	cache: {
		input: [{ auto: true }, ...TOOL_CACHES],
	},
})

const lintScripts: Record<string, Task> = {
	'lint:sdk-props': cached('bun scripts/generate-sdk-props-check.mjs --check'),
	'lint:patterns-boundary': cached('bun scripts/lint-patterns-boundary.mjs'),
	'lint:patterns-stories': cached('bun scripts/lint-patterns-stories.mjs'),
	'lint:component-imports': cached('bun scripts/lint-component-imports.mjs'),
	'lint:migration-registry': cached('bun scripts/lint-migration-registry.mjs'),
	'lint:review-plan': cached('bun scripts/review-plan.mjs --check'),
	'lint:dom-contract-gen': cached(
		'bun scripts/generate-dom-contract.mjs --check',
	),
	'lint:dom-contract': cached('bun scripts/lint-dom-contract.mjs'),
	'lint:no-dynamic-component': cached(
		'bun scripts/lint-no-dynamic-component.mjs',
	),
	'lint:children-read-once': cached('bun scripts/lint-children-read-once.mjs'),
	'lint:story-plumbing': cached('bun scripts/lint-story-plumbing.mjs'),
	'lint:reset-font-free': cached('bun scripts/check-reset-font-free.mjs'),
	'lint:flutter-token-source': cached(
		'bun scripts/generate-flutter-token-source.mjs --check',
	),
	'lint:reveal': cached('bun scripts/generate-reveal.mjs --check'),
	'lint:motion-tokens': cached(
		'bun scripts/generate-motion-tokens.mjs --check',
	),
	'lint:motion-themes': cached('bun scripts/lint-motion-themes.mjs'),
	'lint:spring-source': cached('bun scripts/lint-spring-source.mjs'),
	'lint:flutter-tokens': cached('bun scripts/check-flutter-tokens.mjs'),
	'lint:hydration-coverage': cached('bun scripts/lint-hydration-coverage.mjs'),
}

const stylexVarTests = [
	'scripts/assert-stylex-vars.test.mjs',
	'scripts/assert-single-install.test.mjs',
	'scripts/foundation-tokens.test.mjs',
	'scripts/ground-pairs.test.mjs',
	'scripts/palette.test.mjs',
	'scripts/stylex-interaction-lint.test.mjs',
	'scripts/sdk-props-gate.test.mjs',
	'scripts/migration-lints.test.mjs',
	'scripts/lint-patterns-stories.test.mjs',
	'scripts/lint-hydration-coverage.test.mjs',
	'scripts/motion-themes.test.mjs',
	'scripts/spring-source.test.mjs',
	'scripts/transition-frames.test.mjs',
	'scripts/codemod-next.test.mjs',
	'scripts/codemod-beta24.test.mjs',
	'scripts/storybook-server.test.mjs',
	'scripts/changelog.test.mjs',
	'scripts/release.test.mjs',
]

export const tasks: Record<string, Task> = {
	...lintScripts,
	'lint:scripts': {
		command: 'echo lint:scripts passed',
		dependsOn: Object.keys(lintScripts),
		cache: false,
	},
	'lint:vp': cached('vp check'),
	deadcode: cached('fallow --only-analyses dead-code,architecture'),
	lint: {
		command: 'echo lint passed',
		dependsOn: ['lint:scripts', 'lint:vp', 'deadcode'],
		cache: false,
	},
	// The site's route types are generated (site/file-routes.d.ts, ignored):
	// write them first, or a fresh checkout fails on `virtual:file-routes`.
	typecheck: cached('bun tooling/site-routes.ts && harness typecheck'),
	'solid-guard': cached('harness solid-guard', ['typecheck']),
	'skill:check': cached('bun scripts/generate-discovery.mjs --check'),
	'test:stylex-vars': cached(`node --test ${stylexVarTests.join(' ')}`),
	'test:site-gateway': cached('bun test tests/site-edge-cache.test.ts'),
	check: {
		command: 'echo check passed',
		dependsOn: [
			'lint',
			'typecheck',
			'solid-guard',
			'skill:check',
			'test:stylex-vars',
			'test:site-gateway',
		],
		cache: false,
	},
	'test:ssr': cached('vitest run --config tooling/ssr/solid.config.ts'),
	verify: {
		command:
			'vp fmt && vp run check && bun run build && playwright test && vp run test:ssr && playwright test --config tooling/ssr/playwright.hydration.config.ts',
		cache: false,
	},
}
