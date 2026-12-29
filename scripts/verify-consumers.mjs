import { chromium, expect } from '@playwright/test'
import assert from 'node:assert/strict'
import { execFileSync, spawn, spawnSync } from 'node:child_process'
import {
	cpSync,
	mkdtempSync,
	mkdirSync,
	readFileSync,
	readdirSync,
	rmSync,
	writeFileSync,
} from 'node:fs'
import { createRequire } from 'node:module'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { assertSingleInstall } from './assert-single-install.mjs'
import { assertStylexVars } from './assert-stylex-vars.mjs'
import {
	consumerBin,
	consumerInstall,
	installFailure,
} from './consumer-install.mjs'
import { writeSolidConsumerPolicy } from './solid-consumer-policy.mjs'
import { verifyLayoutConsumer } from './verify-layout-consumer.mjs'
import { verifyStylexConsumer } from './verify-stylex-consumer.mjs'

// Keeps the behavioral Solid consumer (interactions, theme, layout) and then
// runs verify-package-boundary; do not reduce it to a stub.
const root = fileURLToPath(new URL('../', import.meta.url))
const temporary = mkdtempSync(path.join(tmpdir(), 'glaze-consumer-'))
// Each run's install is ~800 MB: remove it however the run ends, unless
// `--keep` asks to look inside it.
if (!process.argv.includes('--keep'))
	process.once('exit', () =>
		rmSync(temporary, { recursive: true, force: true }),
	)
const manifest = JSON.parse(
	readFileSync(path.join(root, 'package.json'), 'utf8'),
)
const tarball = process.env.GLAZE_TARBALL
	? path.resolve(process.env.GLAZE_TARBALL)
	: path.join(temporary, 'glaze.tgz')
const published = process.argv.includes('--published')
if (!published && !process.env.GLAZE_TARBALL)
	// Pack with this repo's package manager, as the consumers below install with.
	execFileSync('bun', ['pm', 'pack', '--filename', tarball, '--quiet'], {
		cwd: root,
		stdio: 'pipe',
	})
const reports = [verifyReadmeConsumer()]

function verifyReadmeConsumer() {
	const uiSdkPackages = ['@ui-sdk/core', '@ui-sdk/solid']
	const incompatibleVersion = '0.1.0-beta.24'
	const uiSdkVersions = {}
	for (const incompatible of [false, true]) {
		const fixture = incompatible
			? 'readme-peer-conflict'
			: 'readme-fresh-install'
		const cwd = path.join(temporary, fixture)
		mkdirSync(cwd)
		// The README's pnpm setup, with the packed artifact in place of the registry release.
		const dependencies = {
			'@celados/glaze': published ? manifest.version : `file:${tarball}`,
			'solid-js': manifest.devDependencies['solid-js'],
			'@solidjs/web': manifest.devDependencies['@solidjs/web'],
			'@stylexjs/stylex': manifest.dependencies['@stylexjs/stylex'],
		}
		for (const name of uiSdkPackages)
			dependencies[name] = incompatible
				? incompatibleVersion
				: manifest.peerDependencies[name]
		writeFileSync(
			path.join(cwd, 'package.json'),
			JSON.stringify({
				name: `glaze-${fixture}`,
				private: true,
				dependencies,
				devDependencies: {
					'@solidjs/vite-plugin':
						manifest.devDependencies['@solidjs/vite-plugin'],
					'@stylexjs/unplugin': manifest.devDependencies['@stylexjs/unplugin'],
				},
			}),
		)
		writeFileSync(
			path.join(cwd, 'pnpm-workspace.yaml'),
			`overrides:\n${Object.entries({
				'@solidjs/signals': manifest.overrides['@solidjs/signals'],
				'@solidjs/compiler': manifest.overrides['@solidjs/compiler'],
				'@solidjs/babel-plugin': manifest.overrides['@solidjs/babel-plugin'],
				'@stylexjs/stylex': dependencies['@stylexjs/stylex'],
			})
				.map(([name, version]) => `  '${name}': '${version}'`)
				.join('\n')}\n`,
		)
		const install = spawnSync(
			// Use the lockfile's @pnpm/exe. Cold Bunx installs of pnpm can exit before the CLI starts.
			consumerBin(root, 'pnpm'),
			[
				'install',
				'--ignore-scripts',
				'--reporter=append-only',
				...(incompatible ? ['--strict-peer-dependencies'] : []),
			],
			{ cwd, encoding: 'utf8' },
		)
		const failure = (message) =>
			new Error(installFailure(`${fixture}: ${message}`, install))
		if (install.error || install.signal) throw failure('could not run pnpm')
		const output = `${install.stdout}\n${install.stderr}`
		if (incompatible) {
			if (install.status === 0)
				throw failure(`pnpm accepted UI SDK ${incompatibleVersion}`)
			if (!output.includes('ERR_PNPM_PEER_DEP_ISSUES'))
				throw failure('expected a pnpm peer dependency conflict')
			for (const name of uiSdkPackages)
				if (!output.includes(`unmet peer ${name}`))
					throw failure(`expected a peer conflict for ${name}`)
			console.log(
				`${fixture}: pnpm rejected ${incompatibleVersion} for both UI SDK peers`,
			)
			continue
		}

		if (install.status !== 0) throw failure('pnpm install failed')
		for (const name of uiSdkPackages) {
			const pkg = JSON.parse(
				readFileSync(
					path.join(cwd, 'node_modules', name, 'package.json'),
					'utf8',
				),
			)
			assert.equal(
				pkg.version,
				manifest.devDependencies[name],
				installFailure(
					`${fixture}: ${name} must resolve to the verified version`,
					install,
				),
			)
			uiSdkVersions[name] = pkg.version
		}
		console.log(
			`${fixture}: ${Object.entries(uiSdkVersions)
				.map(([name, version]) => `${name}@${version}`)
				.join(', ')}`,
		)
	}
	return {
		fixture: 'readme-fresh-install',
		glazeVersion: manifest.version,
		glazeSource: published ? 'registry' : 'tarball',
		uiSdkVersions,
		rejectedUiSdkVersion: incompatibleVersion,
		peerConflict: 'ERR_PNPM_PEER_DEP_ISSUES',
	}
}

async function verifyThemeColors(page) {
	for (const mode of ['light', 'dark']) {
		await expect(page.locator(`#theme-${mode}`)).toHaveCSS('color-scheme', mode)
		const difference = await page
			.locator(`#theme-${mode} span`)
			.evaluate((element, mode) => {
				// Lightning CSS may rewrite OKLCH to Lab; compare rendered sRGB, not serialization.
				const context = document.createElement('canvas').getContext('2d')
				const pixel = (color) => {
					context.fillStyle = color
					context.fillRect(0, 0, 1, 1)
					return [...context.getImageData(0, 0, 1, 1).data]
				}
				const actual = pixel(getComputedStyle(element).color)
				const expected = pixel(
					mode === 'light'
						? 'oklch(0.666 0.179 58.318)'
						: 'oklch(0.828 0.189 84.429)',
				)
				return Math.max(
					...actual.map((value, index) => Math.abs(value - expected[index])),
				)
			}, mode)
		expect(
			difference,
			`${mode} badge matches its theme color`,
		).toBeLessThanOrEqual(1)
	}
}
// Chart component files whose import graph reaches the optional `@tanstack/charts`
// or `number-flow` peers. Included in the main consumer (which installs those
// optional peers) and excluded in the no-optional-peers consumer.
const isChartComponentFile = (file) =>
	/^(?:chart-.*|.*-chart(?:-loading)?|projection-path|profit-loss-line|stat-flow)\.tsx$/.test(
		file,
	)

// Every module reachable through the public export map, so a broken export
// fails the packed consumer instead of hiding behind the demos below.
const publicImports = ({ includeCharts = true } = {}) => {
	const components = path.join(root, 'src/components')
	const paths = readdirSync(components, { recursive: true })
		// internal modules are implementation detail.
		.filter(
			(file) =>
				file.endsWith('.tsx') &&
				!/^internal\//.test(file) &&
				(includeCharts || !isChartComponentFile(file)),
		)
		.map((file) => file.replace(/\.tsx$/, '').replace(/\/index$/, ''))
		.map((subpath) => `@celados/glaze/${subpath}`)
	// The general kit and legend are useful without either chart peer. Keep
	// their complete export graph live in the no-optional-peers build as well.
	paths.push('@celados/glaze/charts/kit', '@celados/glaze/chart-legend')
	if (includeCharts) {
		paths.push('@celados/glaze/primitives/chart')
		for (const key of Object.keys(manifest.exports))
			if (key.startsWith('./charts/'))
				paths.push(`@celados/glaze/${key.slice(2)}`)
	}
	paths.push(
		'@celados/glaze/tokens',
		'@celados/glaze/tokens.stylex',
		'@celados/glaze/tokens/themes.stylex',
		'@celados/glaze/tokens/elevation.stylex',
		'@celados/glaze/tokens/brand-roles.stylex',
		'@celados/glaze/tokens/gray-roles.stylex',
		'@celados/glaze/tokens/status.stylex',
		'@celados/glaze/tokens/status-scales.stylex',
		'@celados/glaze/tokens/status-roles.stylex',
		'@celados/glaze/tokens/status-scale-themes.stylex',
		'@celados/glaze/tokens/status-themes.stylex',
		'@celados/glaze/tokens/shapes.stylex',
		'@celados/glaze/tokens/sizes.stylex',
		'@celados/glaze/tokens/scaling.stylex',
		'@celados/glaze/tokens/catalog',
		'@celados/glaze/springs',
	)
	// Each component's style functions: exported style objects compile downstream.
	for (const file of readdirSync(path.join(root, 'src/stylex')))
		paths.push(`@celados/glaze/stylex/${file.replace(/\.ts$/, '')}`)
	for (const group of ['brands', 'grays'])
		for (const file of readdirSync(path.join(root, 'src/styles', group)))
			paths.push(`@celados/glaze/tokens/${group}/${file.replace(/\.ts$/, '')}`)
	const unique = [...new Set(paths)]
	return (
		unique
			.map(
				(specifier, index) =>
					`import * as export${index} from ${JSON.stringify(specifier)};`,
			)
			.join('\n') +
		`\nglobalThis.__glazeExports = {${unique.map((_, index) => `export${index}`).join(',')}};\n`
	)
}

/**
 * Apps pay only for the themes they import. StyleX emits
 * every createTheme of each module the graph reaches, used or not, so one stray
 * import of the stock catalogue (all brands and grays, ~90 KB) from a default
 * theme module or from the size/shape pins every component reads would put it
 * in every app's stylesheet. Two small apps are built from the packed package:
 * the default theme alone, and the default theme with a component recipe (the
 * path a component's pins take). Budgets sit ~10% above the current builds
 * (25.8 and 49.5 KB minified at 0.33.1; 30.4 and 60.0 KB unminified at 0.33.0,
 * before `@celados/stylex-unplugin` minified the StyleX CSS). The 0.13.0 builds
 * were 21.5 and 35.4 KB: since scaling, every space, type, radius and size
 * value is `calc(<n>*unit)` (~20 bytes longer than `<n>px`), the price of one
 * factor over all of them; the 90 KB catalogue it guards against would still
 * trip both. The status colors ride every mode bundle as roles only (ten values
 * per status and mode, 4.4 KB); their full Radix scales are opt-in modules
 * (`status-scales`, `status-scale-themes`), which when they rode the bundles
 * cost 13.5 and 18.1 KB. The palette groups (`palette`, `brandPalette`, the
 * `pageRoles` mapping in every bundle) and the ground pairs' defaults
 * (docs/color-regions.md), with the region-only roles' unset defaults, took
 * them from 26.6 / 55.0 to 28.8 / 57.3 KB; a region's grounds live in their
 * own entry (`tokens/regions`), never here, and the third budget measures an
 * app that uses one.
 */
const themeBudgets = [
	{
		name: 'default theme',
		// 30 KB since shadows.indicator (62b30ead, +133 B across light/dark/system)
		// and FF ink accentForeground (#171717, a2000864, +10 B) moved it from
		// 28.92 KB (80 B under 29 KB) to 29.06 KB.
		bytes: 30 * 1024,
		source: `import * as stylex from '@stylexjs/stylex';
import {brandDefault, themes} from '@celados/glaze/tokens/themes.stylex';
document.body.className = stylex.props(...themes.light, ...brandDefault).className ?? '';`,
	},
	{
		name: 'default theme + button',
		// 58 KB since 1.0.0-beta.12: the FF spinner (two keyframes and their
		// reduced-motion pair) and the held busy and open-popup looks added
		// ~3.5 KB of real button CSS (51.5 → 55.0 KB). The cap guards theme
		// leakage (#149); the default theme alone is unchanged at 26.6 KB.
		// 60 KB since the button draws its own loading spinner in CSS alone (a
		// conic-masked ring, the registered arc and its keyframes, the forced
		// colors look and the faded content row), ~1.5 KB (57.5 → 59.0).
		// 62 KB since button slots (4f6b62f0), shadows.indicator (62b30ead),
		// size="large" (f938e120) and wrap/overflow (880fc3cc) added ~1.26 KB
		// of real CSS (58.98 → 60.24 KB).
		bytes: 62 * 1024,
		source: `import * as stylex from '@stylexjs/stylex';
import {button} from '@celados/glaze/stylex/button';
import {brandDefault, themes} from '@celados/glaze/tokens/themes.stylex';
document.body.className = stylex.props(...themes.light, ...brandDefault).className ?? '';
const action = document.createElement('button');
for (const [key, value] of Object.entries(button())) action.setAttribute(key, String(value));
document.body.append(action);`,
	},
	{
		name: 'default theme + button + a solid region',
		// docs/color-regions.md: 63.4 KB, of which the blue brand module is
		// 2.8 KB and the regions entry (both grounds' role themes, the Card
		// fill, the paint) 3.3 KB over the 57.3 KB above. A consumer without
		// regions never reaches that entry: the two budgets above hold it.
		bytes: 70 * 1024,
		source: `import * as stylex from '@stylexjs/stylex';
import {button} from '@celados/glaze/stylex/button';
import * as blue from '@celados/glaze/tokens/brands/blue.stylex';
import {region} from '@celados/glaze/tokens/regions';
import {brandDefault, themes} from '@celados/glaze/tokens/themes.stylex';
document.body.className = stylex.props(...themes.light, ...brandDefault).className ?? '';
const section = document.createElement('section');
section.className = stylex.props(...region({ground: 'solid', brand: blue, mode: 'light'})).className ?? '';
const action = document.createElement('button');
for (const [key, value] of Object.entries(button())) action.setAttribute(key, String(value));
section.append(action);
document.body.append(section);`,
	},
]
function verifyThemeBudget(cwd) {
	writeFileSync(path.join(cwd, 'budget.css'), '')
	for (const [index, budget] of themeBudgets.entries()) {
		const entry = `budget-${index}`
		writeFileSync(
			path.join(cwd, `${entry}.tsx`),
			`import './budget.css';\n${budget.source}\n`,
		)
		writeFileSync(
			path.join(cwd, `${entry}.html`),
			`<!doctype html><html><body><script type="module" src="/${entry}.tsx"></script></body></html>`,
		)
		const outDir = path.join(cwd, `dist-${entry}`)
		execFileSync(consumerBin(cwd, 'vp'), ['build', '--outDir', outDir], {
			cwd,
			stdio: 'pipe',
			env: { ...process.env, GLAZE_ENTRY: `${entry}.html` },
		})
		const bytes = readdirSync(outDir, { recursive: true })
			.filter((file) => file.endsWith('.css'))
			.reduce(
				(total, file) =>
					total + readFileSync(path.join(outDir, file)).byteLength,
				0,
			)
		const kb = (value) => `${(value / 1024).toFixed(1)} KB`
		console.log(
			`theme budget: ${budget.name} ${kb(bytes)} (cap ${kb(budget.bytes)})`,
		)
		if (bytes > budget.bytes)
			throw new Error(
				`${budget.name}: ${kb(bytes)} of CSS, over the ${kb(budget.bytes)} budget; a module the default theme or a component reaches imports themes it does not use`,
			)
	}
}

const listen = (port) =>
	new Promise((resolve, reject) => {
		const server = createServer()
		server.once('error', reject)
		server.listen(port, '127.0.0.1', () => server.close(resolve))
	})
const freePort = async () => {
	// Fixed ports collide with unrelated local services; ownership is proven by
	// the temporary consumer directory and module graph, not the port number.
	for (let port = 24000; port < 25000; port++) {
		try {
			await listen(port)
			return port
		} catch {
			continue
		}
	}
	throw new Error('No free local preview port')
}
const graphPlugin = `{name:'consumer-graph',generateBundle(){this.emitFile({type:'asset',fileName:'graph.json',source:JSON.stringify([...this.getModuleIds()])})}}`
for (const framework of ['solid']) {
	const cwd = path.join(temporary, framework)
	mkdirSync(cwd)
	const dev = {
		'vite-plus': manifest.devDependencies['vite-plus'],
		vite: manifest.devDependencies.vite,
		tsrs: manifest.devDependencies.tsrs,
		'@types/node': manifest.devDependencies['@types/node'],
		'@stylexjs/unplugin': manifest.devDependencies['@stylexjs/unplugin'],
		// The optional peer pdfjs-dist is deliberately absent: FileThumbnail must
		// type-check and build without it, and no consumer sets
		// allowImportingTsExtensions (shipped src must not need it).
	}
	if (framework === 'solid')
		Object.assign(dev, {
			'solid-js': manifest.devDependencies['solid-js'],
			'@solidjs/web': manifest.devDependencies['@solidjs/web'],
			'@solidjs/vite-plugin': manifest.devDependencies['@solidjs/vite-plugin'],
			'@ui-sdk/core': manifest.devDependencies['@ui-sdk/core'],
			'@ui-sdk/solid': manifest.devDependencies['@ui-sdk/solid'],
		})
	writeFileSync(
		path.join(cwd, 'package.json'),
		JSON.stringify({
			name: `glaze-${framework}-consumer`,
			private: true,
			type: 'module',
			dependencies: {
				'@celados/glaze': published ? manifest.version : `file:${tarball}`,
				'@stylexjs/stylex': manifest.dependencies['@stylexjs/stylex'],
				// Optional chart peers installed at the exact ranges declared in Glaze's
				// peerDependencies so chart components and kit entries are typechecked,
				// built and rendered in the packed consumer.
				'@tanstack/charts': manifest.peerDependencies['@tanstack/charts'],
				'number-flow': manifest.peerDependencies['number-flow'],
			},
			devDependencies: dev,
		}),
	)
	if (framework === 'solid') writeSolidConsumerPolicy(cwd, manifest)
	writeFileSync(
		path.join(cwd, 'vite.config.ts'),
		`import {defineConfig} from 'vite-plus'; import stylex from '@stylexjs/unplugin'; import {viteOptions} from '@celados/glaze/vite'; ${framework === 'solid' ? "import solid from '@solidjs/vite-plugin';" : ''} export default defineConfig({plugins:[stylex.vite(viteOptions(import.meta.dirname,{shadowRoot:true})),${framework === 'solid' ? 'solid(),' : ''}${graphPlugin}],resolve:{dedupe:['solid-js','@solidjs/web']},build:{rollupOptions:{input:process.env.GLAZE_ENTRY??'index.html'}}})`,
	)
	// Consume the public reset; checkout copies would hide a missing package
	// asset. Glaze ships no font: the build must emit none.
	writeFileSync(
		path.join(cwd, 'reset.css'),
		'@import "@celados/glaze/reset.css";\n@import "@celados/glaze/reveal.css";\n@import "@celados/glaze/chart.css";\n',
	)
	writeFileSync(
		path.join(cwd, 'index.html'),
		`<!doctype html><html><head><link rel="icon" href="data:,"/></head><body><main id="root"></main><script type="module" src="/main.${framework === 'solid' ? 'tsx' : 'ts'}"></script></body></html>`,
	)
	if (framework === 'solid') {
		cpSync(
			path.join(root, 'scripts/fixtures/packed-layout.tsx'),
			path.join(cwd, 'packed-layout.tsx'),
		)
		cpSync(
			path.join(root, 'scripts/fixtures/packed-select.tsx'),
			path.join(cwd, 'packed-select.tsx'),
		)
		writeFileSync(
			path.join(cwd, 'packed-charts.tsx'),
			`import { AreaChart } from '@celados/glaze/area-chart'
import { cartesianTable } from '@celados/glaze/charts/cartesian'
import { GaugeShell } from '@celados/glaze/charts/gauge'
import { buildProjectionPath } from '@celados/glaze/charts/kit'
import { GaugeChart } from '@celados/glaze/gauge-chart'
import { createSignal } from 'solid-js'

const AREA_ROWS = [
	{ date: new Date('2026-01-01T00:00:00Z'), revenue: 120 },
	{ date: new Date('2026-01-02T00:00:00Z'), revenue: 185 },
	{ date: new Date('2026-01-03T00:00:00Z'), revenue: 160 },
	{ date: new Date('2026-01-04T00:00:00Z'), revenue: 240 },
]
const PROJECTION = buildProjectionPath({
	sourceData: AREA_ROWS,
	seriesKey: 'revenue',
	mode: 'auto',
	horizonPoints: 2,
})
const KIT_SMOKE = {
	tableSize: cartesianTable({}, [['area', { dataKey: 'revenue' }]]).size,
	shell: GaugeShell,
	projectionCount: PROJECTION.length,
}

export function PackedCharts() {
	const [gaugeValue, setGaugeValue] = createSignal(64)
	return (
		<section
			data-testid="packed-charts"
			data-kit-table={KIT_SMOKE.tableSize}
			data-kit-projection={KIT_SMOKE.projectionCount}
			style={{ width: '480px' }}
		>
			<div data-testid="packed-area" style={{ width: '480px' }}>
				<AreaChart
					data={AREA_ROWS}
					aspectRatio="2/1"
					grid={{ horizontal: true }}
					xAxis
					yAxis
					tooltip
					areas={[
						{ dataKey: 'revenue', fill: 'var(--chart-line-primary)' },
					]}
				/>
			</div>
			<div data-testid="packed-gauge" style={{ width: '260px' }}>
				<GaugeChart
					value={gaugeValue()}
					centerValue={gaugeValue()}
					suffix="%"
					defaultLabel="Packed gauge"
					width={260}
					height={170}
				/>
			</div>
			<button type="button" onClick={() => setGaugeValue(88)}>
				Update packed gauge
			</button>
		</section>
	)
}
`,
		)
	}
	const common = `import * as stylex from '@stylexjs/stylex'; import './reset.css';
import {colors} from '@celados/glaze/tokens.stylex';
import {themes} from '@celados/glaze/tokens/themes.stylex';
const badgeStyles=stylex.create({root:{colorScheme:colors.scheme},badge:{color:'light-dark(oklch(66.6% 0.179 58.318), oklch(82.8% 0.189 84.429))'}});
for(const [mode,theme] of [['light',themes.light],['dark',themes.dark]]) {
 const card=document.createElement('div');card.id='theme-'+mode;
 for(const [key,value] of Object.entries(stylex.attrs(...theme,badgeStyles.root))) card.setAttribute(key,value);
 const badge=document.createElement('span');badge.textContent='Input required';
 for(const [key,value] of Object.entries(stylex.attrs(badgeStyles.badge))) badge.setAttribute(key,value);
 card.append(badge);document.body.append(card);
}`
	const solid = `${common}
import {PackedCharts} from './packed-charts';
import {PackedLayout} from './packed-layout';
import {mountPackedSelect} from './packed-select';
import {render} from '@solidjs/web';import {createSignal, Show} from 'solid-js';
import {Button} from '@celados/glaze/button';
import {IconSettings} from '@celados/glaze/icons';
import {Tabs,TabsList,TabsTab,TabsPanel} from '@celados/glaze/tabs';
import {button} from '@celados/glaze/stylex/button';
import {Slider} from '@celados/glaze/slider';
import {ScrollArea,ScrollAreaContent,ScrollAreaCorner,ScrollAreaScrollbar,ScrollAreaViewport} from '@celados/glaze/scroll-area';
import {Field, FieldControl, FieldDescription, FieldLabel} from '@celados/glaze/field';
import {Progress,ProgressCircle,ProgressIndicator,ProgressLabel,ProgressTrack} from '@celados/glaze/progress';
import {Pagination, PaginationItem, PaginationLink, PaginationList, PaginationNext, PaginationPrevious} from '@celados/glaze/pagination';
import {Switch,SwitchThumb} from '@ui-sdk/solid/switch';
import {switchStyle} from '@celados/glaze/stylex/switch';
import {createSwitchDrag} from '@celados/glaze/motion/switch';
function PackedSwitch(){const sw=switchStyle({color:'danger'});const drag=createSwitchDrag();return <label data-testid="packed-switch" {...sw.row()} {...drag}><Switch {...sw.track()}><SwitchThumb {...sw.thumb()}/></Switch><span {...sw.label()}>Packed switch</span></label>};
function PackedFoundations(){const [mounted,setMounted]=createSignal(true);const [disabled,setDisabled]=createSignal(false);const [progress,setProgress]=createSignal(25);const [page,setPage]=createSignal(1);return <><button onClick={()=>setMounted(!mounted())}>Toggle foundations</button><Show when={mounted()}><section data-testid="packed-foundations"><button onClick={()=>setDisabled(!disabled())}>Lock fields</button><fieldset disabled={disabled()}><legend>Packed settings</legend><Field><FieldLabel>Packed name</FieldLabel><FieldControl name="name" required ref={node=>{globalThis.__foundationInput=node;globalThis.__foundationRefCalls=(globalThis.__foundationRefCalls??0)+1}}/><FieldDescription>A portable field</FieldDescription></Field></fieldset><Progress value={progress()}><ProgressLabel>Packed progress</ProgressLabel><ProgressTrack><ProgressIndicator/></ProgressTrack><ProgressCircle/></Progress><button onClick={()=>setProgress(100)}>Complete packed progress</button><Pagination total={30} pageSize={10} page={page()} onPageChange={setPage}><PaginationList><PaginationItem><PaginationPrevious label="Previous"/></PaginationItem><PaginationItem><PaginationLink page={page()}/></PaginationItem><PaginationItem><PaginationNext label="Next"/></PaginationItem></PaginationList></Pagination></section></Show></>}

const scrollStyles=stylex.create({root:{width:220,height:160},large:{width:600,height:800},small:{width:100,height:80}});
function PackedScroll(){const [large,setLarge]=createSignal(true);return <><button onClick={()=>setLarge(!large())}>Resize scroll content</button><ScrollArea styles={scrollStyles.root} data-testid="packed-scroll"><ScrollAreaViewport role="region" aria-label="Packed scroll"><ScrollAreaContent><div {...stylex.attrs(large()?scrollStyles.large:scrollStyles.small)}>Packed scroll content</div></ScrollAreaContent></ScrollAreaViewport><ScrollAreaScrollbar/><ScrollAreaScrollbar orientation="horizontal"/><ScrollAreaCorner/></ScrollArea></>};
function App(){const [rangeValue,setRangeValue]=createSignal(0);return <><button type="button" data-testid="packed-button" {...button()}>Packed Button</button><Button data-testid="packed-button-component" variant="secondary" size="compact" leadingIcon={IconSettings} label="Packed Settings"/><Slider value={rangeValue()} onValueChange={setRangeValue} min={0} max={10} step={2} label="Packed Range"/><Tabs defaultValue="a"><TabsList aria-label="Packed tabs"><TabsTab value="a" label="One"/><TabsTab value="b" label="Two"/></TabsList><TabsPanel value="a">First</TabsPanel><TabsPanel value="b">Second</TabsPanel></Tabs><PackedScroll/><PackedFoundations/><PackedSwitch/><PackedCharts/></>};render(()=> <App/>,document.getElementById('root'));`
	writeFileSync(
		path.join(cwd, `main.${framework === 'solid' ? 'tsx' : 'ts'}`),
		publicImports() +
			solid +
			`
const layoutHost=document.createElement("div");document.body.append(layoutHost);render(()=> <PackedLayout/>,layoutHost);
const popupHost=document.createElement("div");document.body.append(popupHost);mountPackedSelect(popupHost);`,
	)
	console.log(
		`${framework}: installing ${published ? 'registry' : 'packed'} Glaze ${manifest.version}`,
	)
	consumerInstall(cwd)
	// UI SDK is a peer dependency (official upstream packages), one physical
	// copy of each so context never splits across Glaze and the consumer.
	if (framework === 'solid') {
		for (const name of ['@ui-sdk/core', '@ui-sdk/solid']) {
			assertSingleInstall(cwd, name)
		}
	}
	writeFileSync(
		path.join(cwd, 'types.ts'),
		publicImports().replace(
			/globalThis\.__glazeExports = /,
			'export const exports = ',
		) +
			`
import type { ChartTheme, ChartGradient } from '@tanstack/charts';
import type { bklitTheme, userGradients } from '@celados/glaze/charts/kit';
type Assert<T extends true> = T;
type SameShape<A, B> = [A] extends [B] ? [B] extends [A] ? true : false : false;
// Peer-free resource contracts stay assignable in both directions to the engine.
export type ThemeContract = Assert<SameShape<typeof bklitTheme, Partial<ChartTheme>>>;
export type GradientContract = Assert<SameShape<ReturnType<typeof userGradients>[number], ChartGradient>>;
`,
	)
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
				types: ['node'],
			},
			files: [
				'types.ts',
				...(framework === 'solid' ? ['packed-charts.tsx'] : []),
				'vite.config.ts',
			],
		}),
	)
	console.log(`${framework}: typecheck and production build`)
	execFileSync(consumerBin(cwd, 'tsrs'), ['--noEmit'], {
		cwd,
		stdio: 'inherit',
	})
	execFileSync(consumerBin(cwd, 'vp'), ['build'], { cwd, stdio: 'pipe' })
	for (const file of readdirSync(path.join(cwd, 'dist'), {
		recursive: true,
	}).filter((file) => file.endsWith('.css'))) {
		const css = readFileSync(path.join(cwd, 'dist', file), 'utf8')
		if (/--lightningcss-(light|dark)/.test(css))
			throw new Error(`${framework}: light-dark was lowered in ${file}`)
	}
	const fontAssets = readdirSync(path.join(cwd, 'dist'), {
		recursive: true,
	}).filter((file) => /\.(woff2?|ttf|otf)$/.test(file))
	if (fontAssets.length)
		throw new Error(
			`${framework}: Glaze ships no font, got ${JSON.stringify(fontAssets)}`,
		)
	if (framework === 'solid') verifyThemeBudget(cwd)
	const variables = assertStylexVars(path.join(cwd, 'dist'))
	const graph = JSON.parse(
		readFileSync(path.join(cwd, 'dist/graph.json'), 'utf8'),
	)
	const unexpected = graph.filter(
		(id) =>
			id.startsWith(root) || /\/node_modules\/(react|react-dom)\//.test(id),
	)
	if (unexpected.length)
		throw new Error(
			`Non-isolated ${framework} consumer: ${unexpected.join(', ')}`,
		)
	const runtimes = Object.fromEntries(
		['solid-js', '@solidjs/web', '@solidjs/signals'].map((name) => [
			name,
			[
				...new Set(
					graph
						.filter((id) => id.includes(`/node_modules/${name}/`))
						.map((id) => id.split(`/node_modules/${name}/`)[0]),
				),
			].length,
		]),
	)
	if (
		Object.values(runtimes).some(
			(count) => count !== (framework === 'solid' ? 1 : 0),
		)
	)
		throw new Error(`Wrong runtime counts: ${JSON.stringify(runtimes)}`)
	const port = await freePort()
	const server = spawn(
		consumerBin(cwd, 'vp'),
		['preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'],
		{ cwd, stdio: 'ignore', detached: true },
	)
	let browser
	try {
		// Navigating before the preview server answers is a distinct failure from a slow page.
		let serving = false
		for (let i = 0; i < 300 && !serving; i++) {
			try {
				serving = (await fetch(`http://127.0.0.1:${port}`)).ok
			} catch {}
			if (!serving) await new Promise((resolve) => setTimeout(resolve, 100))
		}
		if (!serving)
			throw new Error(`Preview server never answered on port ${port}`)
		browser = await chromium.launch({
			channel: 'chromium',
			// Slow-runner emulation: GLAZE_CHROME_ARGS='--use-angle=swiftshader --disable-gpu'
			// GLAZE_CPU_THROTTLE=4 (see tooling/ssr/playwright.hydration.config.ts).
			args: (process.env.GLAZE_CHROME_ARGS ?? '').split(' ').filter(Boolean),
		})
		// An extension content script mounts Glaze CSS only in its shadow root: token
		// defaults must reach the subtree without document-level CSS.
		const shadowPage = await browser.newPage()
		await shadowPage.goto(`http://127.0.0.1:${port}`, {
			waitUntil: 'domcontentloaded',
		})
		await shadowPage.getByTestId('packed-button').waitFor()
		const [inDocument, inShadow] = await shadowPage.evaluate(async () => {
			const measure = (element) => {
				const style = getComputedStyle(element)
				return [
					'height',
					'padding-left',
					'border-top-left-radius',
					'font-size',
					'color',
					'background-color',
				].map((name) => style.getPropertyValue(name))
			}
			const source = document.querySelector('[data-testid=packed-button]')
			const before = measure(source)
			const links = [...document.querySelectorAll('link[rel="stylesheet"]')]
			const css = await Promise.all(
				links.map((link) => fetch(link.href).then((r) => r.text())),
			)
			for (const link of links) link.remove()
			const host = document.createElement('div')
			document.body.append(host)
			const shadow = host.attachShadow({ mode: 'open' })
			const sheet = new CSSStyleSheet()
			sheet.replaceSync(css.join('\n'))
			shadow.adoptedStyleSheets = [sheet]
			const copy = source.cloneNode(true)
			shadow.append(copy)
			return [before, measure(copy)]
		})
		expect(inShadow, 'shadow-only Glaze CSS keeps token defaults').toEqual(
			inDocument,
		)
		await shadowPage.close()
		const page = await browser.newPage()
		if (Number(process.env.GLAZE_CPU_THROTTLE) > 1)
			await (
				await page.context().newCDPSession(page)
			).send('Emulation.setCPUThrottlingRate', {
				rate: Number(process.env.GLAZE_CPU_THROTTLE),
			})
		const errors = []
		page.on('pageerror', (error) => errors.push(error.message))
		// Readiness is an explicit hydrated element, not the load event.
		await page.goto(`http://127.0.0.1:${port}`, {
			waitUntil: 'domcontentloaded',
		})
		await page.getByTestId('packed-button').waitFor()
		await verifyThemeColors(page)
		// A shadow root cannot borrow fallback flags from document-level color-scheme rules.
		await page.evaluate(async () => {
			const host = document.createElement('div')
			document.body.append(host)
			const shadow = host.attachShadow({ mode: 'open' })
			const css = await Promise.all(
				[...document.querySelectorAll('link[rel="stylesheet"]')].map((link) =>
					fetch(link.href).then((response) => response.text()),
				),
			)
			const style = document.createElement('style')
			style.textContent = css.join('\n')
			shadow.append(
				style,
				document.querySelector('#theme-light'),
				document.querySelector('#theme-dark'),
			)
		})
		await verifyThemeColors(page)
		// The packed button() recipe resolves to Glaze's compiled CSS.
		const card = page.getByTestId('packed-button')
		const styles = await card.evaluate((el) => ({
			display: getComputedStyle(el).display,
			cursor: getComputedStyle(el).cursor,
			whiteSpace: getComputedStyle(el).whiteSpace,
			border: getComputedStyle(el).borderTopWidth,
		}))
		if (
			styles.display !== 'inline-flex' ||
			styles.cursor !== 'pointer' ||
			styles.whiteSpace !== 'nowrap' ||
			styles.border !== '0px'
		)
			throw new Error(`Packed StyleX CSS missing: ${JSON.stringify(styles)}`)
		const packedBtnComp = page.getByTestId('packed-button-component')
		const align = await packedBtnComp.evaluate((el) => {
			const svg = el.querySelector('svg').getBoundingClientRect()
			const label = el.querySelector('span').getBoundingClientRect()
			return {
				display: getComputedStyle(el).display,
				deltaY: Math.abs(
					svg.top + svg.height / 2 - (label.top + label.height / 2),
				),
				gapX: label.left - svg.right,
			}
		})
		if (align.display !== 'inline-flex' || align.deltaY > 1.5 || align.gapX < 3)
			throw new Error(
				`Packed <Button> alignment broken: ${JSON.stringify(align)}`,
			)
		const packedButton = page.getByRole('button', { name: 'Packed Button' })
		await packedButton.click()
		if (framework === 'solid') {
			// A switch composed from primitives/switch, stylex/switch and
			// motion/switch: the exported style objects compiled in the app.
			const packedSwitch = page.getByRole('switch', { name: 'Packed switch' })
			await expect(packedSwitch).toHaveCSS('cursor', 'pointer')
			await expect(packedSwitch).toHaveCSS('border-top-width', '0px')
			await expect(
				packedSwitch.locator('[data-slot="switch-thumb"]'),
			).toHaveCSS('position', 'absolute')
			await expect(page.getByTestId('packed-switch')).toHaveCSS(
				'display',
				'flex',
			)
			await page.getByText('Packed switch', { exact: true }).click()
			await expect(packedSwitch).toHaveAttribute('aria-checked', 'true')
			const foundations = page.getByTestId('packed-foundations')
			const name = foundations.getByRole('textbox', {
				name: 'Packed name',
				exact: true,
			})
			await expect(name).toHaveCSS('height', '36px') // size.control
			await expect(name).toHaveAccessibleDescription('A portable field')
			await foundations
				.locator('label')
				.filter({ hasText: 'Packed name' })
				.click()
			await expect(name).toBeFocused()
			await page.getByRole('button', { name: 'Lock fields' }).click()
			await expect(name).toBeDisabled()
			// The ring takes the control height (36px).
			await expect(
				foundations.locator('[data-slot="progress-track"]:has(svg)'),
			).toHaveCSS('width', '36px')
			await page
				.getByRole('button', { name: 'Complete packed progress' })
				.click()
			for (const bar of await foundations.getByRole('progressbar').all())
				await expect(bar).toHaveAttribute('aria-valuenow', '100')
			await foundations
				.getByRole('button', { name: 'Next', exact: true })
				.click()
			await expect(foundations.locator('[aria-current="page"]')).toHaveText('2')
			await page.getByRole('button', { name: 'Toggle foundations' }).click()
			await expect(foundations).toHaveCount(0)
			// Solid 2 refs are mount callbacks; removal is verified by DOM disconnection, not an invented null callback.
			await expect
				.poll(() =>
					page.evaluate(
						() => globalThis.__foundationInput?.isConnected === false,
					),
				)
				.toBe(true)
			await page.getByRole('button', { name: 'Toggle foundations' }).click()
			await expect(name).toBeDisabled()
			await expect
				.poll(() => page.evaluate(() => globalThis.__foundationRefCalls))
				.toBe(2)
			const area = page.getByTestId('packed-scroll')
			const viewport = area.getByRole('region', { name: 'Packed scroll' })
			await area.scrollIntoViewIfNeeded()
			await expect(area).toHaveCSS('height', '160px')
			const horizontal = area.locator(
				'[data-slot="scroll-area-thumb"][data-orientation=horizontal]',
			)
			await expect(horizontal).toHaveCSS('height', '4px')
			await expect
				.poll(() => horizontal.evaluate((e) => e.clientWidth))
				.toBeGreaterThan(20)
			// The scrollbars show while the pointer is over the area.
			const box = await area.boundingBox()
			await page.mouse.move(box.x + 20, box.y + 20)
			const bars = area.locator('[data-slot="scroll-area-scrollbar"]')
			await expect(bars.last()).toHaveAttribute('data-visible', '')
			const handle = await horizontal.boundingBox()
			await page.mouse.move(
				handle.x + handle.width / 2,
				handle.y + handle.height / 2,
			)
			await page.mouse.down()
			await page.mouse.move(handle.x + 150, handle.y + handle.height / 2, {
				steps: 8,
			})
			await page.mouse.up()
			await expect
				.poll(() => viewport.evaluate((e) => e.scrollLeft))
				.toBeGreaterThan(100)
			await expect(
				area.locator('[data-slot="scroll-area-corner"]'),
			).toBeVisible()
			await page.getByRole('button', { name: 'Resize scroll content' }).click()
			await expect(area).not.toHaveAttribute('data-overflow-x', '')
			await expect(area).not.toHaveAttribute('data-overflow-y', '')
			await expect(bars.first()).not.toHaveAttribute('data-visible', '')
			await expect(bars.last()).not.toHaveAttribute('data-visible', '')
			await expect(
				area.locator('[data-slot="scroll-area-corner"]'),
			).toBeHidden()
			await page.getByRole('button', { name: 'Resize scroll content' }).click()
			await expect(area).toHaveAttribute('data-overflow-x', '')
			const packedRange = page.getByRole('slider', { name: 'Packed Range' })
			await packedRange.focus()
			await page.keyboard.press('ArrowRight')
			await expect(packedRange).toHaveValue('2')
			await page.getByRole('tab', { name: 'Two', exact: true }).click()
			await page.waitForTimeout(100)
			if (
				(await page
					.getByRole('tab', { name: 'Two', exact: true })
					.getAttribute('aria-selected')) !== 'true'
			)
				throw new Error('Packed tabs selection failed')
			const charts = page.getByTestId('packed-charts')
			await charts.scrollIntoViewIfNeeded()
			await expect(charts).toHaveAttribute('data-kit-table', '1')
			await expect(charts).toHaveAttribute('data-kit-projection', '2')
			const areaSvg = page.locator('[data-testid="packed-area"] svg.ts-chart')
			await expect(areaSvg).toBeVisible()
			await expect
				.poll(() =>
					areaSvg.evaluate((el) => {
						const rect = el.getBoundingClientRect()
						return {
							width: rect.width,
							height: rect.height,
							paths: el.querySelectorAll('path').length,
						}
					}),
				)
				.toMatchObject({
					width: expect.any(Number),
					height: expect.any(Number),
					paths: expect.any(Number),
				})
			const areaMetrics = await areaSvg.evaluate((el) => {
				const rect = el.getBoundingClientRect()
				return {
					width: rect.width,
					height: rect.height,
					paths: el.querySelectorAll('path').length,
				}
			})
			expect(areaMetrics.width, 'AreaChart SVG width').toBeGreaterThan(100)
			expect(areaMetrics.height, 'AreaChart SVG height').toBeGreaterThan(50)
			expect(areaMetrics.paths, 'AreaChart SVG paths').toBeGreaterThan(0)
			const gaugeSvg = page.locator('[data-testid="packed-gauge"] svg.ts-chart')
			await expect(gaugeSvg).toBeVisible()
			await expect(gaugeSvg).toHaveAttribute('aria-label', 'Gauge: 64%')
			await expect
				.poll(() => gaugeSvg.locator('path').count())
				.toBeGreaterThan(0)
			const numberFlow = page.locator(
				'[data-testid="packed-gauge"] number-flow-solid',
			)
			await expect(numberFlow).toHaveCount(1)
			expect(
				await page.evaluate(() =>
					Boolean(customElements.get('number-flow-solid')),
				),
				'number-flow-solid custom element is registered',
			).toBe(true)
			await page.getByRole('button', { name: 'Update packed gauge' }).click()
			await expect(gaugeSvg).toHaveAttribute('aria-label', 'Gauge: 88%')
		}
		if (framework === 'solid') {
			await verifyLayoutConsumer(page)
			await page.getByRole('button', { name: 'Mount settings' }).click()
			const trigger = page.getByRole('combobox', { name: 'Packed language' })
			const popup = page.getByRole('listbox')
			await expect(trigger).toHaveAttribute('aria-expanded', 'true')
			await expect(popup).toHaveAttribute('popover', 'manual')
			await expect(popup).toHaveCSS('position', 'fixed')
			await expect
				.poll(() => popup.evaluate((el) => el.matches(':popover-open')))
				.toBe(true)

			await page.keyboard.press('Escape')
			await expect(trigger).toHaveAttribute('aria-expanded', 'false')

			await trigger.click()
			await popup.getByRole('option', { name: 'English', exact: true }).click()
			await expect(trigger).toHaveText('English')
			await expect(trigger).toHaveAttribute('aria-expanded', 'false')
			await expect(trigger).toBeFocused()
		}
		if (errors.length) throw new Error(errors.join('\n'))
		const stylexContract =
			framework === 'solid'
				? await verifyStylexConsumer(cwd, freePort)
				: undefined
		reports.push({
			stylexContract,
			framework,
			glazeVersion: manifest.version,
			glazeSource: published ? 'registry' : 'tarball',
			typecheck: 'passed',
			build: 'passed',
			browser: 'passed',
			fontAssets,
			styles,
			stylexVariables: variables,
			runtimes,
			reactModules: 0,
			workspaceSourceImports: 0,
		})
	} finally {
		await browser?.close()
		if (server.pid) {
			try {
				process.kill(-server.pid, 'SIGTERM')
			} catch (error) {
				// The server may exit before its group is killed; an absent group is
				// already clean, while any other cleanup failure must stay visible.
				// oxlint-disable-next-line no-unsafe-finally -- any cleanup failure other than an absent group must stay visible
				if (error.code !== 'ESRCH') throw error
			}
		}
	}
}

// A consumer WITHOUT any optional peers (`@tanstack/charts`, `number-flow`,
// `pdfjs-dist`) must still typecheck and build every
// core public module, plus the general chart kit (including PlotOverlay) and
// ChartLegend, cleanly under strict isolated resolution.
{
	const cwd = path.join(temporary, 'solid-no-optional-peers')
	mkdirSync(cwd)
	writeFileSync(
		path.join(cwd, 'package.json'),
		JSON.stringify({
			name: 'glaze-solid-no-optional-peers',
			private: true,
			type: 'module',
			dependencies: {
				'@celados/glaze': published ? manifest.version : `file:${tarball}`,
				'@stylexjs/stylex': manifest.dependencies['@stylexjs/stylex'],
			},
			devDependencies: {
				'vite-plus': manifest.devDependencies['vite-plus'],
				vite: manifest.devDependencies.vite,
				tsrs: manifest.devDependencies.tsrs,
				'@types/node': manifest.devDependencies['@types/node'],
				'@stylexjs/unplugin': manifest.devDependencies['@stylexjs/unplugin'],
				'solid-js': manifest.devDependencies['solid-js'],
				'@solidjs/web': manifest.devDependencies['@solidjs/web'],
				'@solidjs/vite-plugin':
					manifest.devDependencies['@solidjs/vite-plugin'],
				// Required peers, unlike the chart ones this consumer leaves out.
				'@ui-sdk/core': manifest.devDependencies['@ui-sdk/core'],
				'@ui-sdk/solid': manifest.devDependencies['@ui-sdk/solid'],
			},
		}),
	)
	writeSolidConsumerPolicy(cwd, manifest)
	writeFileSync(
		path.join(cwd, 'vite.config.ts'),
		`import {defineConfig} from 'vite-plus'; import stylex from '@stylexjs/unplugin'; import {viteOptions} from '@celados/glaze/vite'; import solid from '@solidjs/vite-plugin'; export default defineConfig({plugins:[stylex.vite(viteOptions(import.meta.dirname)),solid()],resolve:{dedupe:['solid-js','@solidjs/web']}})`,
	)
	writeFileSync(
		path.join(cwd, 'index.html'),
		`<!doctype html><html><body><main id="root"></main><script type="module" src="/main.tsx"></script></body></html>`,
	)
	const nonChartImports = publicImports({ includeCharts: false })
	writeFileSync(
		path.join(cwd, 'types.ts'),
		nonChartImports.replace(
			/globalThis\.__glazeExports = /,
			'export const exports = ',
		) +
			`
import { bklitTheme, tableOf, userGradients } from '@celados/glaze/charts/kit';
// Preserve the kit's resource types while keeping engine peers optional.
export const partialTheme: typeof bklitTheme = { background: '#fff' };
export const customPalette: typeof bklitTheme = { palette: ['rebeccapurple'] };
export const focusRing: typeof bklitTheme.focusRing = { radius: 4 };
export const gradientX: number | undefined = userGradients(tableOf([]))[0]?.x1;
export const gradientRadius: number | undefined = userGradients(tableOf([]))[0]?.r;
`,
	)
	writeFileSync(
		path.join(cwd, 'main.tsx'),
		`${nonChartImports}
import '@celados/glaze/reset.css';
import { render } from '@solidjs/web';
import { button } from '@celados/glaze/stylex/button';
import { Switch } from '@celados/glaze/switch';
render(() => <><button type="button" {...button()}>Core</button><Switch label="Core switch" /></>, document.getElementById('root')!);
`,
	)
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
				types: ['node'],
			},
			files: ['types.ts', 'vite.config.ts'],
		}),
	)
	console.log(
		`solid-no-optional-peers: installing ${published ? 'registry' : 'packed'} Glaze ${manifest.version}`,
	)
	consumerInstall(cwd)
	const consumerRequire = createRequire(path.join(cwd, 'package.json'))
	const kitRequire = createRequire(
		consumerRequire.resolve('@celados/glaze/charts/kit'),
	)
	for (const peer of ['@tanstack/charts', 'number-flow']) {
		let installed = false
		try {
			kitRequire.resolve(peer)
			installed = true
		} catch (error) {
			if (error.code !== 'MODULE_NOT_FOUND') throw error
		}
		if (installed)
			throw new Error(`No-optional-peers fixture installed ${peer}`)
	}
	console.log('solid-no-optional-peers: typecheck and production build')
	execFileSync(consumerBin(cwd, 'tsrs'), ['--noEmit'], {
		cwd,
		stdio: 'inherit',
	})
	execFileSync(consumerBin(cwd, 'vp'), ['build'], { cwd, stdio: 'pipe' })
	const noPeerVars = assertStylexVars(path.join(cwd, 'dist'))
	reports.push({
		framework: 'solid-no-optional-peers',
		glazeVersion: manifest.version,
		glazeSource: published ? 'registry' : 'tarball',
		typecheck: 'passed',
		build: 'passed',
		stylexVariables: noPeerVars,
	})
}
// The committed report is the release gate's record: written in CI or with
// `--record`, so a local run leaves the checkout clean.
if (process.env.CI || process.argv.includes('--record')) {
	mkdirSync(path.join(root, 'verification/results'), { recursive: true })
	writeFileSync(
		path.join(
			root,
			'verification/results',
			published ? 'consumers-published.json' : 'consumers.json',
		),
		JSON.stringify(reports, null, 2) + '\n',
	)
}
console.log(JSON.stringify(reports, null, 2))
// The strict (isolated-linker) fixture asserts the export map, one physical Glaze install,
// and dangling StyleX variables on the same tarball.
process.env.GLAZE_TARBALL = tarball
await import('./verify-package-boundary.mjs')
