import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import path from 'node:path'

import { assertSingleInstall } from './assert-single-install.mjs'
import { assertStylexVars } from './assert-stylex-vars.mjs'
import {
	amendManifest,
	consumerBin,
	consumerInstall,
} from './consumer-install.mjs'
import { verifyStylexConsumer } from './verify-stylex-consumer.mjs'

const root = path.resolve(import.meta.dirname, '..')
const manifest = JSON.parse(
	readFileSync(path.join(root, 'package.json'), 'utf8'),
)
const cwd = mkdtempSync(path.join(tmpdir(), 'glaze-public-boundary-'))
const tarball = process.env.GLAZE_TARBALL ?? path.join(cwd, 'glaze.tgz')
const published = process.argv.includes('--published')
if (!published && !process.env.GLAZE_TARBALL)
	execFileSync('bun', ['pm', 'pack', '--filename', tarball, '--quiet'], {
		cwd: root,
		stdio: 'pipe',
	})

writeFileSync(
	path.join(cwd, 'package.json'),
	JSON.stringify({
		name: 'glaze-public-boundary',
		private: true,
		type: 'module',
		dependencies: {
			'@celados/glaze': published ? manifest.version : `file:${tarball}`,
			'@stylexjs/stylex': manifest.dependencies['@stylexjs/stylex'],
			'solid-js': manifest.devDependencies['solid-js'],
			'@solidjs/web': manifest.devDependencies['@solidjs/web'],
			'@ui-sdk/core': manifest.devDependencies['@ui-sdk/core'],
			'@ui-sdk/solid': manifest.devDependencies['@ui-sdk/solid'],
		},
		devDependencies: {
			'@stylexjs/unplugin': manifest.devDependencies['@stylexjs/unplugin'],
			'@solidjs/vite-plugin': manifest.devDependencies['@solidjs/vite-plugin'],
			'@playwright/test': manifest.devDependencies['@playwright/test'],
			'@types/node': manifest.devDependencies['@types/node'],
			tsrs: manifest.devDependencies.tsrs,
			'vite-plus': manifest.devDependencies['vite-plus'],
			vite: manifest.devDependencies.vite,
		},
	}),
)
amendManifest(cwd, {
	overrides: { '@solidjs/signals': manifest.devDependencies['solid-js'] },
})
writeFileSync(
	path.join(cwd, 'tsconfig.json'),
	JSON.stringify({
		compilerOptions: {
			target: 'ES2022',
			module: 'ESNext',
			moduleResolution: 'Bundler',
			jsx: 'preserve',
			jsxImportSource: '@solidjs/web',
			strict: true,
			noUnusedLocals: true,
			noUnusedParameters: true,
			noEmit: true,
			skipLibCheck: true,
		},
	}),
)
writeFileSync(
	path.join(cwd, 'index.html'),
	'<div id="root"></div><script type="module" src="/main.tsx"></script>',
)
writeFileSync(
	path.join(cwd, 'vite.config.ts'),
	`import { defineConfig } from 'vite-plus';
import solid from '@solidjs/vite-plugin';
import stylex from '@stylexjs/unplugin';
import { viteOptions } from '@celados/glaze/vite';
export default defineConfig({ plugins: [stylex.vite(viteOptions(import.meta.dirname)), solid()], resolve: { dedupe: ['solid-js','@solidjs/web'] } });`,
)
writeFileSync(
	path.join(cwd, 'main.tsx'),
	`import '@celados/glaze/reset.css';
import '@celados/glaze/reveal.css';
import * as stylex from '@stylexjs/stylex';
import { render } from '@solidjs/web';
import { button } from '@celados/glaze/stylex/button';
import { brand } from '@celados/glaze/tokens.stylex';
import { themes } from '@celados/glaze/tokens/themes.stylex';
const theme = stylex.createTheme(brand, { accent: '#123456', accentForeground: '#ffffff', controlOn: '#123456', controlOnHover: '#0b2540', focusRing: '#123456' });
render(() => <main {...stylex.attrs(...themes.dark, theme)}><button type="button" {...button()}>Public button</button></main>, document.getElementById('root')!);`,
)

consumerInstall(cwd, { stdio: 'inherit' })
const packageDir = path.join(cwd, 'node_modules/@celados/glaze')
const exported = JSON.parse(
	readFileSync(path.join(packageDir, 'package.json'), 'utf8'),
).exports
const packedManifest = JSON.parse(
	readFileSync(path.join(packageDir, 'package.json'), 'utf8'),
)
for (const name of ['pdfjs-dist', '@tanstack/charts']) {
	assert(
		!Object.hasOwn(packedManifest.dependencies, name),
		`${name} must not install for headless users`,
	)
	assert.equal(
		packedManifest.peerDependenciesMeta[name]?.optional,
		true,
		`${name} must be optional`,
	)
}
for (const section of ['dependencies', 'devDependencies', 'peerDependencies'])
	assert(
		!Object.hasOwn(packedManifest[section] ?? {}, '@base-ui/react'),
		`Base UI remains in ${section}`,
	)
const allowed = new Set([
	// UI SDK and Glaze's own primitives, the unstyled layer (docs/primitives.md).
	'./primitives/*',
	'./primitives/control-frame',
	// A .tsx primitive (the TanStack Charts Solid 2 host and declarative seam).
	'./primitives/chart',
	// A .tsx primitive (the words adapter), outside the `./primitives/*` .ts glob.
	'./primitives/markdown',
	// A .tsx primitive (the Lightbox parts, ported from ramka).
	'./primitives/lightbox',
	'./*',
	'./tokens',
	'./tokens.stylex',
	'./tokens/themes.stylex',
	'./tokens/elevation.stylex',
	'./tokens/brand-roles.stylex',
	'./tokens/gray-roles.stylex',
	'./tokens/page-roles.stylex',
	'./tokens/regions',
	'./tokens/status.stylex',
	'./tokens/status-scales.stylex',
	'./tokens/status-roles.stylex',
	'./tokens/status-scale-themes.stylex',
	'./tokens/status-themes.stylex',
	'./tokens/shapes.stylex',
	'./tokens/sizes.stylex',
	'./tokens/scaling.stylex',
	'./tokens/brands/*.stylex',
	'./tokens/grays/*.stylex',
	'./tokens/catalog',
	'./springs',
	// The motion an app needs to build the components itself, by name: the
	// controllers and helpers under src/motion/fluid stay internal.
	'./motion/aspect-ratio',
	'./motion/banner',
	'./motion/card-group',
	'./motion/chat-message',
	'./motion/dnd',
	'./motion/fluid-hover',
	'./motion/nav-menu',
	'./motion/group',
	'./motion/input-message',
	'./motion/slider',
	'./motion/switch',
	'./motion/table',
	'./motion/thinking-indicator',
	'./motion/thinking-steps',
	'./motion/toc',
	// Each component's style functions and the compose helpers.
	'./stylex/*',
	// Chart composition kit and per-family shells (custom overlays and new chart compositions).
	'./charts/kit',
	'./charts/number-flow',
	'./charts/cartesian',
	'./charts/bar',
	'./charts/composed',
	'./charts/scatter',
	'./charts/candlestick',
	'./charts/pie',
	'./charts/ring',
	'./charts/radar',
	'./charts/gauge',
	'./charts/funnel',
	'./charts/heatmap',
	'./charts/sankey',
	'./charts/sunburst',
	'./charts/choropleth',
	'./charts/live-line',
	'./charts/sparkline',
	'./charts/radial',
	'./vite',
	'./lint',
	'./touch',
	'./reset.css',
	'./reveal.css',
	// bklit's chart stylesheet over @tanstack/charts' SVG and the chart kit's `gc-` parts.
	'./chart.css',
	// Plain CSS over @pierre/words' `[data-markdown]` HTML (StyleX cannot
	// select descendants).
	'./markdown.css',
	'./package.json',
])
assert.deepEqual(
	new Set(Object.keys(exported)),
	allowed,
	'Public export map drifted',
)
for (const forbidden of [
	'./motion/button',
	'./utils/favicon',
	'./styles/button',
])
	assert(
		!Object.hasOwn(exported, forbidden),
		`${forbidden} must remain internal`,
	)
// The lint plugin loads in plain Node from the installed package, with no imports.
const lintPlugin = await import(
	createRequire(path.join(cwd, 'package.json')).resolve('@celados/glaze/lint')
)
assert.deepEqual(
	Object.keys(lintPlugin.default.rules).sort(),
	[
		'focus-outline',
		'gated-hover',
		'gated-press',
		'media-siblings',
		'no-conflicting-attrs',
		'no-module-var-read',
		'no-raw-props-spread',
	],
	'@celados/glaze/lint exposes the glaze-stylex rules',
)
// The shareable config enables every rule, so a rule added later is on after an upgrade.
assert.deepEqual(
	Object.keys(lintPlugin.recommendedRules).sort(),
	Object.keys(lintPlugin.default.rules)
		.map((name) => `glaze-stylex/${name}`)
		.sort(),
	'@celados/glaze/lint recommendedRules covers every rule',
)
// The harness 0.2 preset: the installed plugin and every rule, for `files`.
assert.deepEqual(
	lintPlugin.glaze({ files: ['src/**'] }),
	{
		name: 'glaze',
		jsPlugins: ['@celados/glaze/lint'],
		overrides: [{ files: ['src/**'], rules: lintPlugin.recommendedRules }],
	},
	'glaze() is the harness preset',
)
assert.equal(
	lintPlugin.default.configs.recommended.rules,
	lintPlugin.recommendedRules,
	'configs.recommended carries recommendedRules',
)
assert.equal(
	lintPlugin.default.configs.recommended.plugins['glaze-stylex'],
	lintPlugin.default,
	'configs.recommended carries the plugin',
)
// `*` matches slashes, so keys alone prove nothing: resolve the specifiers a pattern could leak.
const resolveFromConsumer = createRequire(path.join(cwd, 'package.json'))
for (const leaked of [
	'internal/icon',
	// Motion internals: only the listed `motion/*` modules are public.
	'motion/fluid-hover-controller',
	'motion/springs',
	// Chart kit and chart motion internals: `charts/kit`, `charts/number-flow` and `charts/<family>` are public.
	'charts/cartesian/definition',
	'motion/chart/springs',
	// The pre-0.31 paths: no alias.
	'solid/button',
	// Patterns are copy-in source, never package exports.
	'agents/message',
	'expressive/text-motion',
	// The React module is retired.
	'react/button',
])
	assert.throws(
		() => resolveFromConsumer.resolve(`@celados/glaze/${leaked}`),
		/ERR_PACKAGE_PATH_NOT_EXPORTED|not exported|Cannot find module/,
		`${leaked} must not resolve`,
	)
resolveFromConsumer.resolve('@celados/glaze/stylex/button')

// A TypeScript lint config imports the plugin: its declarations ship with it.
writeFileSync(
	path.join(cwd, 'lint.config.ts'),
	`import glaze, { canHover, glaze as preset, recommendedRules } from '@celados/glaze/lint';
const rules: Record<string, 'error'> = { ...recommendedRules };
const gate: '@media (hover: hover) and (pointer: fine)' = canHover;
const contribution: { jsPlugins: string[]; overrides: { files: string[]; rules: Record<string, 'error'> }[] } = preset({ files: ['src/**'] });
export default { rules, gate, contribution, eslint: [glaze.configs.recommended], name: glaze.meta.name };`,
)
writeFileSync(
	path.join(cwd, 'tsconfig.lint.json'),
	JSON.stringify({ extends: './tsconfig.json', files: ['lint.config.ts'] }),
)
execFileSync(consumerBin(cwd, 'tsrs'), ['-p', 'tsconfig.lint.json'], {
	cwd,
	stdio: 'inherit',
})

execFileSync(consumerBin(cwd, 'vp'), ['build'], { cwd, stdio: 'inherit' })
const variables = assertStylexVars(path.join(cwd, 'dist'))
// This consumer imports reset.css and reveal.css: no font may reach its build
// (an extension's content script inlines whatever the reset pulls in).
const built = readdirSync(path.join(cwd, 'dist'), { recursive: true })
assert.deepEqual(
	built.filter((file) => /\.(woff2?|ttf|otf)$/.test(file)),
	[],
	'reset.css and reveal.css must not emit a font asset',
)
for (const file of built.filter((file) => file.endsWith('.css')))
	assert.doesNotMatch(
		readFileSync(path.join(cwd, 'dist', file), 'utf8'),
		/@font-face|data:font|\.(woff2?|ttf)\b/,
		`reset.css and reveal.css must not bring a font into ${file}`,
	)

// reveal.css is plain CSS: it reaches the build whole, with its unlayered
// rules and the skeleton hook skeleton() emits.
const revealCss = built
	.filter((file) => file.endsWith('.css'))
	.map((file) => readFileSync(path.join(cwd, 'dist', file), 'utf8'))
	.join('\n')
assert.match(revealCss, /\.reveal-landing/, 'reveal.css must reach the build')
assert.match(
	revealCss,
	/data-slot=["']?skeleton["']?/,
	'reveal.css must target the skeleton data-slot',
)

assertSingleInstall(cwd)
const freePort = () =>
	new Promise((resolve, reject) => {
		const socket = createServer()
		socket.once('error', reject)
		socket.listen(0, '127.0.0.1', () => {
			const port = socket.address().port
			socket.close(() => resolve(port))
		})
	})
await verifyStylexConsumer(cwd, freePort)
console.log(
	`Public packed consumer passed: ${variables.references} StyleX variables defined, one Glaze installation`,
)
