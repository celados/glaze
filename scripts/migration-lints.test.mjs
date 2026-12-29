// The UI SDK migration's source lints on fixture repos:
// scripts/lint-sdk-boundary.mjs (the seam) and
// scripts/lint-dom-contract.mjs (Zag vocabulary, attributes, slots and popup
// variables against the vocabulary of the components owning each file),
// scripts/lint-migration-registry.mjs (the rebuilt components' files), plus
// the shared parser
// (scripts/source-ast.mjs) and the contract generator's freshness.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import {
	cpSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { after, test } from 'node:test'

import { generate as generateContract } from './generate-dom-contract.mjs'
import { check as checkDom } from './lint-dom-contract.mjs'
import { check as checkRegistry } from './lint-migration-registry.mjs'
import { renderCard } from './migration-card.mjs'
import { collectExports, collectImports } from './source-ast.mjs'

const repo = path.resolve(import.meta.dirname, '..')
const roots = []
after(() => {
	for (const root of roots) rmSync(root, { recursive: true, force: true })
})

/** A fixture repo with `files` (path → content). */
function fixture(files = {}) {
	const root = mkdtempSync(path.join(tmpdir(), 'glaze-migration-lints-'))
	roots.push(root)
	write(root, files)
	return root
}
function write(root, files) {
	for (const [file, content] of Object.entries(files)) {
		mkdirSync(path.dirname(path.join(root, file)), { recursive: true })
		writeFileSync(path.join(root, file), content)
	}
}
const git = (root, ...args) =>
	execFileSync('git', args, {
		cwd: root,
		encoding: 'utf8',
		env: {
			...process.env,
			GIT_AUTHOR_NAME: 'fixture',
			GIT_AUTHOR_EMAIL: 'fixture@example.com',
			GIT_COMMITTER_NAME: 'fixture',
			GIT_COMMITTER_EMAIL: 'fixture@example.com',
		},
	})

// --- the parser -----------------------------------------------------------

test('collectImports sees every import form and no comment or string', () => {
	const found = collectImports(
		'a.tsx',
		`// import x from '@ui-sdk/comment'
/* require('@ui-sdk/block') */
import type { A } from 'type-only'
import { type B } from 'inline-type'
const a = require('required')
type T = import('import-type').Q
export * from '../headless'
export type { Q } from 'export-type'
import b = require('import-equals')
const c = await import('dynamic')
const s = "import('@ui-sdk/string')"
const d = import(computed)
`,
	).map(({ specifier, kind, typeOnly }) => `${kind}:${specifier}:${typeOnly}`)
	assert.deepEqual(found, [
		'import:type-only:true',
		'import:inline-type:true',
		'require:required:false',
		'type:import-type:true',
		'export:../headless:false',
		'export:export-type:true',
		'require:import-equals:false',
		'dynamic:dynamic:false',
	])
	assert.deepEqual(
		collectImports('a.d.ts', `declare const x: import('dts').X`).map(
			(i) => i.specifier,
		),
		['dts'],
	)
})

// --- a git fixture --------------------------------------------------------

/** A git fixture whose `base` branch has `files`, then checked out on `work`. */
function baseRepo(files) {
	const root = fixture(files)
	git(root, 'init', '-q', '-b', 'base')
	git(root, 'add', '-A')
	git(root, 'commit', '-q', '-m', 'base')
	git(root, 'switch', '-q', '-c', 'work')
	return root
}

// --- the DOM contract -----------------------------------------------------

const contractSchema = readFileSync(
	path.join(repo, 'docs/ui-sdk-migration/dom-contract.schema.json'),
	'utf8',
)
const switchContract = {
	styled: 'src/components/switch.tsx',
	uiSdk: { page: 'switch', entry: '@ui-sdk/solid/switch' },
	parts: {
		Switch: { element: 'button' },
		SwitchThumb: { element: 'span' },
	},
	observed: [
		{ part: 'input', element: 'input', slot: 'switch-input', attributes: {} },
	],
	glaze: [],
}
const tabsContract = {
	styled: 'src/components/tabs.tsx',
	uiSdk: { page: 'tabs', entry: '@ui-sdk/solid/tabs' },
	parts: { TabsIndicator: { element: 'span' } },
	observed: [],
	glaze: [],
}
const popoverContract = {
	styled: 'src/components/popover.tsx',
	uiSdk: { page: 'popover', entry: '@ui-sdk/solid/popover' },
	parts: { PopoverContent: { element: 'div' } },
	observed: [],
	glaze: [],
}
const contractFiles = (components = { switch: switchContract }) => ({
	'docs/ui-sdk-migration/dom-contract.schema.json': contractSchema,
	'docs/ui-sdk-migration/dom-shared.json': JSON.stringify({
		markers: { 'data-testid': 'test ids' },
		harness: ['tests/conformance/contract.ts'],
	}),
	...Object.fromEntries(
		Object.entries(components).map(([name, entry]) => [
			`docs/ui-sdk-migration/dom-contract/${name}.json`,
			JSON.stringify({ $schema: '../dom-contract.schema.json', ...entry }),
		]),
	),
	'docs/ui-sdk-migration/ui-sdk-dom.json': JSON.stringify({
		version: '0',
		components: {
			switch: {
				docs: 'components/switch.md',
				parts: {
					Switch: {
						slot: 'switch',
						attributes: { 'data-checked': {}, 'data-disabled': {} },
						variables: {},
					},
					SwitchThumb: {
						slot: 'switch-thumb',
						attributes: { 'data-checked': {} },
						variables: {},
					},
				},
			},
			tabs: {
				docs: 'components/tabs.md',
				parts: {
					TabsIndicator: {
						slot: 'tabs-indicator',
						attributes: { 'data-activation-direction': {} },
						variables: { '--active-tab-width': 'width' },
					},
				},
			},
			popover: {
				docs: 'components/popover.md',
				parts: {
					PopoverContent: {
						slot: 'popover-content',
						attributes: { 'data-side': {} },
						variables: { '--anchor-width': 'width' },
					},
				},
			},
		},
	}),
})

test('DOM contract: listed attributes, slots and test ids pass; comments never count', () => {
	const root = fixture({
		...contractFiles(),
		'src/styles/switch.stylex.ts': `// [data-state="checked"] was Zag's; [data-invented] in a comment
export const s = {
	a: ':is([data-checked])',
	b: ':has(> [data-slot="switch"][data-disabled])',
	c: '[data-slot^="switch"]',
}`,
		'tests/storybook/switch.spec.ts': `
const t = page.locator('[data-testid="x"] [data-slot="switch-input"]')
await expect(t).toHaveAttribute('data-checked', '')
`,
	})
	assert.deepEqual(checkDom(root), [])
})

test('DOM contract: an unlisted attribute, slot or popup variable fails, by every form', () => {
	const root = fixture({
		...contractFiles(),
		'src/styles/a.stylex.ts': "export const a = ':is([data-invented])'",
		'src/motion/b.ts':
			"export const b = (el) => el.getAttribute('data-highlighted') ?? el.dataset.fluidThing",
		'src/components/c.tsx':
			"export const c = '[data-slot=\"switch-track\"]'\nexport const d = 'var(--anchor-width)'\nexport const e = 'var(--reference-width)'",
		'tests/d.spec.ts':
			"await expect(x).toHaveAttribute('data-placement', 'top')",
		'src/styles/own-var.stylex.ts': "export const f = 'var(--glaze-own)'",
	})
	const violations = checkDom(root).join('\n')
	assert.match(violations, /a\.stylex\.ts:1: selects on data-invented/)
	assert.match(violations, /b\.ts:1: selects on data-highlighted/)
	assert.match(violations, /b\.ts:1: selects on data-fluid-thing/)
	assert.match(violations, /c\.tsx:1: selects on data-slot = "switch-track"/)
	assert.match(violations, /c\.tsx:2: reads the popup variable --anchor-width/)
	assert.match(
		violations,
		/c\.tsx:3: reads the popup variable --reference-width/,
	)
	assert.match(violations, /d\.spec\.ts:1: selects on data-placement/)
	// A Glaze-own variable is not a popup variable.
	assert.doesNotMatch(violations, /own-var/)
})

test('DOM contract: a data-slot selector must match a listed slot with every operator', () => {
	const files = (selector) => ({
		...contractFiles({ switch: switchContract, tabs: tabsContract }),
		'src/styles/switch.stylex.ts': `export const s = '${selector}'`,
	})
	for (const selector of [
		'[data-slot="switch"]',
		'[data-slot^="switch"]',
		'[data-slot$="-thumb"]',
		'[data-slot*="itch-in"]',
		'[data-slot~="switch"]',
		'[data-slot|="switch"]',
	])
		assert.deepEqual(checkDom(fixture(files(selector))), [], selector)
	for (const selector of [
		'[data-slot="tabs-indicator"]',
		'[data-slot^="tabs"]',
		'[data-slot$="tabs-indicator"]',
		'[data-slot*="indicator"]',
		'[data-slot~="tabs-indicator"]',
		'[data-slot|="tabs"]',
		'[data-slot^=""]',
	])
		assert.match(
			checkDom(fixture(files(selector))).join('\n'),
			/switch\.stylex\.ts:1: selects on data-slot/,
			selector,
		)
})

test('DOM contract: stylesheets are read too, comments blanked', () => {
	const root = fixture({
		...contractFiles(),
		'src/styles/rogue.css':
			'/* [data-state="open"] [data-invented] */\n.a[data-state="open"] { color: red }\n.b[data-slot="tabs-tab"] {}\n.c { width: var(--anchor-width) }\n',
	})
	const violations = checkDom(root)
	assert.match(violations.join('\n'), /rogue\.css:2: names data-state/)
	assert.match(violations.join('\n'), /rogue\.css:3: selects on data-slot/)
	assert.match(violations.join('\n'), /rogue\.css:4: reads the popup variable/)
	assert.equal(violations.length, 3, violations.join('\n'))
})

test('DOM contract: test markers only outside src/', () => {
	const marker = 'export const m = \'[data-testid="x"]\''
	const root = fixture({
		...contractFiles(),
		'src/styles/switch.stylex.ts': marker,
		'src/styles/unowned.stylex.ts': marker,
		'tests/storybook/switch.spec.ts': marker,
		'stories/fluid/switch.stories.tsx': marker,
		'tests/anything.spec.ts': marker,
	})
	const violations = checkDom(root).join('\n')
	assert.match(violations, /switch\.stylex\.ts:1: selects on data-testid/)
	assert.match(violations, /unowned\.stylex\.ts:1: selects on data-testid/)
	assert.equal(checkDom(root).length, 2, violations)
})

test("DOM contract: a component's server-render cases are its own", () => {
	const root = fixture({
		...contractFiles({ switch: switchContract, tabs: tabsContract }),
		'tests/ssr/components/switch.test.tsx':
			'export const s = \'[data-slot="switch"]\'\nexport const t = \'[data-slot="tabs-indicator"]\'',
	})
	assert.deepEqual(
		checkDom(root).map((v) => v.split(': ')[0]),
		['tests/ssr/components/switch.test.tsx:2'],
	)
})

// The gate the pilots ran on checked every file against one global
// vocabulary, so a Tabs attribute let any file pass: `accordion.stylex.ts`
// below selecting on `data-activation-direction` was accepted. Ownership is
// per component now.
test("DOM contract: another component's attribute fails; only the owner's files may use it", () => {
	const selecting = "export const a = ':is([data-activation-direction])'"
	const root = fixture({
		...contractFiles({ switch: switchContract, tabs: tabsContract }),
		'src/styles/accordion.stylex.ts': selecting,
		'src/styles/switch.stylex.ts': selecting,
		'tests/storybook/switch.spec.ts':
			'page.locator(\'[data-slot="tabs-indicator"]\')',
		'src/styles/tabs.stylex.ts': `${selecting}\nexport const v = 'var(--active-tab-width)'`,
		'tests/conformance/tabs.contract.ts':
			'const indicator = \'[data-slot="tabs-indicator"]\'',
	})
	const violations = checkDom(root).join('\n')
	assert.match(
		violations,
		/accordion\.stylex\.ts:1: selects on data-activation-direction, which the test markers alone \(no rebuilt component owns this file/,
	)
	assert.match(
		violations,
		/switch\.stylex\.ts:1: selects on data-activation-direction, which the DOM contract of switch/,
	)
	assert.match(
		violations,
		/switch\.spec\.ts:1: selects on data-slot = "tabs-indicator"/,
	)
	assert.doesNotMatch(violations, /tabs\.(stylex|contract)/)
	assert.equal(checkDom(root).length, 3, violations)
})

test('DOM contract: `files` claims a file, `composes` lends a vocabulary, the harness gets all', () => {
	const select = {
		...popoverContract,
		styled: 'src/components/select.tsx',
		files: ['src/styles/popup.stylex.ts'],
		composes: ['popover'],
	}
	const popover = { ...popoverContract, files: ['src/styles/popup.stylex.ts'] }
	const root = fixture({
		...contractFiles({
			switch: switchContract,
			tabs: tabsContract,
			popover,
			select,
		}),
		// Shared by two owners: either's words.
		'src/styles/popup.stylex.ts': "export const p = ':is([data-side])'",
		// Select composes Popover.
		'src/styles/select.stylex.ts':
			'export const s = \'[data-slot="popover-content"]\'',
		// Switch composes nothing.
		'src/styles/switch.stylex.ts':
			'export const s = \'[data-slot="popover-content"]\'',
		// The harness serves every component.
		'tests/conformance/contract.ts':
			"export const h = '[data-activation-direction], [data-checked], [data-side]'",
	})
	const violations = checkDom(root)
	assert.equal(violations.length, 1, violations.join('\n'))
	assert.match(
		violations[0],
		/^src\/styles\/switch\.stylex\.ts:1: selects on data-slot = "popover-content"/,
	)
})

test('DOM contract: a component on a primitive of its own lists its rows, no UI SDK parts', () => {
	const own = {
		styled: 'src/components/rail.tsx',
		uiSdk: null,
		parts: {},
		observed: [],
		glaze: [
			{
				part: 'rail',
				element: 'nav',
				slot: 'rail',
				attributes: { 'data-open': 'open' },
			},
		],
	}
	const root = fixture({
		...contractFiles({ switch: switchContract, rail: own }),
		'src/styles/rail.stylex.ts': `export const s = { open: ':is([data-slot="rail"][data-open])' }`,
	})
	assert.deepEqual(checkDom(root), [])
	const broken = fixture({
		...contractFiles({
			tabs: tabsContract,
			rail: { ...own, parts: { Rail: { element: 'nav' } } },
			switch: { ...switchContract, parts: {} },
		}),
	})
	const violations = checkDom(broken).join('\n')
	assert.match(
		violations,
		/dom-contract\/rail\.json: lists UI SDK parts but builds on no UI SDK page/,
	)
	assert.match(
		violations,
		/dom-contract\/switch\.json: builds on UI SDK page switch but lists none of its parts/,
	)
})

test('DOM contract: a broken component file is reported, not skipped', () => {
	const root = fixture({
		...contractFiles({
			switch: {
				...switchContract,
				composes: ['dialog'],
				files: ['src/gone.ts'],
			},
			tabs: {
				...tabsContract,
				uiSdk: { page: 'nope', entry: '@ui-sdk/solid/tabs' },
			},
			popover: { ...popoverContract, legacy: true },
		}),
	})
	const violations = checkDom(root).join('\n')
	assert.match(
		violations,
		/dom-contract\/popover\.json: must NOT have additional properties \(legacy\)/,
	)
	assert.match(
		violations,
		/dom-contract\/tabs\.json: builds on UI SDK page nope/,
	)
	assert.match(
		violations,
		/dom-contract\/switch\.json: composes dialog, which has no file/,
	)
	assert.match(
		violations,
		/dom-contract\/switch\.json: files lists src\/gone\.ts, which does not exist/,
	)
})

test("DOM contract: Zag's vocabulary fails everywhere, as code only", () => {
	const root = fixture({
		...contractFiles(),
		'src/styles/a.stylex.ts': 'export const a = \'[data-state="open"]\'',
		'patterns/b.tsx': 'export const B = () => <div data-part="root" />',
		'stories/c.ts': 'export const c = (el) => el.dataset.scope',
		'patterns/d.tsx': '// data-state in a comment is fine\nexport const d = 1',
	})
	const violations = checkDom(root)
	assert.equal(violations.length, 3, violations.join('\n'))
	assert.match(violations.join('\n'), /names data-state/)
	assert.match(violations.join('\n'), /names data-part/)
	assert.match(violations.join('\n'), /names data-scope/)
})

test('DOM contract: chart hydration specs use chart vocabulary and reject Zag names', () => {
	const root = fixture({
		'tests/ssr/hydration/components/radial-chart.spec.ts':
			'page.locator("[data-radial-scrubber]"); page.locator("[data-state]")',
	})
	const issues = checkDom(root)
	assert.equal(issues.length, 1)
	assert.match(issues[0], /data-state/)
})

test('DOM contract: the generated files are fresh in the repo, stale after a change', () => {
	assert.deepEqual(
		generateContract(repo, { check: true, format: prettier }),
		[],
	)
	const root = fixture()
	for (const file of [
		'docs/ui-sdk-migration/dom-contract',
		'docs/ui-sdk-migration/dom-contract.schema.json',
		'docs/ui-sdk-migration/dom-shared.json',
		'docs/ui-sdk-migration/dom-contract.md',
		'docs/ui-sdk-migration/ui-sdk-dom.json',
		// Every file a component's contract claims, read from the contracts
		// themselves: a list written here goes stale with each rebuild.
		...new Set(
			readdirSync(path.join(repo, 'docs/ui-sdk-migration/dom-contract'))
				.filter((name) => name.endsWith('.json'))
				.flatMap(
					(name) =>
						JSON.parse(
							readFileSync(
								path.join(repo, 'docs/ui-sdk-migration/dom-contract', name),
								'utf8',
							),
						).files ?? [],
				),
		),
	])
		cpSync(path.join(repo, file), path.join(root, file), { recursive: true })
	mkdirSync(path.join(root, 'node_modules/@ui-sdk'), { recursive: true })
	cpSync(
		path.join(repo, 'node_modules/@ui-sdk/solid'),
		path.join(root, 'node_modules/@ui-sdk/solid'),
		{ recursive: true },
	)
	assert.deepEqual(
		generateContract(root, { check: true, format: prettier }),
		[],
	)
	// An upstream docs change shows up as a stale ui-sdk-dom.json.
	const docs = path.join(
		root,
		'node_modules/@ui-sdk/solid/docs/components/switch.md',
	)
	writeFileSync(
		docs,
		`## Data Attributes\n\n### Switch\n\`[data-slot="switch"]\`\n\n- \`data-new\`: Present always.\n`,
	)
	assert.match(
		generateContract(root, { check: true, format: prettier }).join('\n'),
		/ui-sdk-dom\.json is stale/,
	)
	// A component file's change shows up as a stale dom-contract.md.
	cpSync(
		path.join(repo, 'node_modules/@ui-sdk/solid/docs/components/switch.md'),
		docs,
	)
	assert.deepEqual(
		generateContract(root, { check: true, format: prettier }),
		[],
	)
	const tabs = path.join(root, 'docs/ui-sdk-migration/dom-contract/tabs.json')
	const entry = JSON.parse(readFileSync(tabs, 'utf8'))
	entry.selectors = 'changed'
	writeFileSync(tabs, JSON.stringify(entry))
	assert.match(
		generateContract(root, { check: true, format: prettier }).join('\n'),
		/dom-contract\.md is stale/,
	)
})

/** The project formatter, as the generator's CLI applies it. */
function prettier(file, content) {
	const localVp = path.join(repo, 'node_modules/.bin/vp')
	return execFileSync(localVp, ['fmt', `--stdin-filepath=${file}`], {
		cwd: repo,
		input: content,
		encoding: 'utf8',
	})
}

// --- the registry -----------------------------------------------------------

const runner = "import { runContract } from './contract'\n"
/** A complete rebuilt `chip` (exempt from nothing), and the shared files. */
const chipFiles = (map = {}) => ({
	'docs/ui-sdk-migration/map/chip.json': JSON.stringify({
		uiSdk: { entry: '@ui-sdk/solid/chip' },
		...map,
	}),
	'docs/ui-sdk-migration/dom-contract/chip.json': '{}',
	'docs/ui-sdk-migration/components/chip.md': '',
	'docs/ui-sdk-migration/components/_card.md': '',
	'tests/conformance/contract.ts': '',
	'tests/conformance/chip.contract.ts': `${runner}runContract({})\n`,
	'tests/ssr/hydration/components/chip.tsx': '',
	'tests/ssr/hydration/components/chip.spec.ts': '',
	'stories/previews/pending-values/chip.tsx': '',
	'tests/storybook/pending-values/chip.spec.ts': '',
	'tests/ssr/components/chip.test.tsx': '',
	// a legacy fixture pair (not rebuilt)
	'tests/ssr/hydration/components/accordion.tsx': '',
	'tests/ssr/hydration/components/accordion.spec.ts': '',
})
const registry = (root, ref = 'base') =>
	checkRegistry(root, ref, { hydration: ['accordion'] }).problems

test('registry: a complete rebuilt component passes', () => {
	assert.deepEqual(registry(baseRepo(chipFiles())), [])
})

test('registry: each missing requirement fails, unless waived with a reason', () => {
	for (const file of Object.keys(chipFiles()).filter(
		(f) => !/map\/|_card|conformance\/contract\.ts|accordion/.test(f),
	)) {
		const root = baseRepo(chipFiles())
		rmSync(path.join(root, file))
		assert.match(
			registry(root).join('\n'),
			new RegExp(`${file} is missing`),
			file,
		)
	}
	const root = baseRepo(chipFiles({ exempt: { ssr: 'no server case' } }))
	rmSync(path.join(root, 'tests/ssr/components/chip.test.tsx'))
	assert.deepEqual(registry(root), [])
	// A waiver needs a reason, names a requirement, and lapses when the file exists.
	assert.match(
		registry(baseRepo(chipFiles({ exempt: { ssr: ' ' } }))).join('\n'),
		/exempt\.ssr needs a reason/,
	)
	assert.match(
		registry(baseRepo(chipFiles({ exempt: { stories: 'x' } }))).join('\n'),
		/exempt\.stories is not a requirement/,
	)
	assert.match(
		registry(baseRepo(chipFiles({ exempt: { ssr: 'x' } }))).join('\n'),
		/exempt\.ssr waives .* exists/,
	)
})

test('registry: a conformance spec that never calls runContract fails; comments do not count', () => {
	for (const source of [
		`${runner}// runContract({})\n`,
		`${runner}const s = 'runContract({})'\n`,
		`${runner}if (false) runContract({})\n`,
		'const runContract = (c) => c\nrunContract({})\n',
	]) {
		const root = baseRepo(chipFiles())
		write(root, { 'tests/conformance/chip.contract.ts': source })
		assert.match(registry(root).join('\n'), /never calls runContract/, source)
	}
})

test('registry: unknown, misnamed or unpaired files fail; legacy names pass', () => {
	for (const [file, pattern] of [
		['tests/ssr/hydration/components/chip.tsx.bak', /not a registry file name/],
		['tests/conformance/chip.spec.ts', /not a registry file name/],
		['src/primitives/Badge.ts', /not a registry file name/],
		['tests/conformance/widget.contract.ts', /widget has no/],
		['docs/ui-sdk-migration/components/widget-frames.json', /widget has no/],
		['tests/ssr/components/widget.test.tsx', /widget has no/],
		['tests/ssr/hydration/components/widget.tsx', /widget has no/],
	]) {
		const root = baseRepo(chipFiles())
		write(root, { [file]: '' })
		assert.match(registry(root).join('\n'), pattern, file)
	}
	// Self-pruning: a legacy name whose component has a map file is ignored
	// (the rebuilt rules hold its files), never stale.
	assert.deepEqual(
		checkRegistry(baseRepo(chipFiles()), 'base', {
			hydration: ['accordion', 'chip'],
			pendingValues: ['chip'],
		}).problems,
		[],
	)
	// A legacy pair loses a half, then both.
	const root = baseRepo(chipFiles())
	rmSync(path.join(root, 'tests/ssr/hydration/components/accordion.spec.ts'))
	assert.match(
		registry(root).join('\n'),
		/accordion\.spec\.ts is missing: its pair/,
	)
	rmSync(path.join(root, 'tests/ssr/hydration/components/accordion.tsx'))
	assert.match(
		registry(root).join('\n'),
		/legacy\.hydration lists accordion, which has no files/,
	)
})

test('registry: a rebuilt component cannot leave the manifest', () => {
	const root = baseRepo(chipFiles())
	for (const file of Object.keys(chipFiles()).filter((f) => /chip/.test(f)))
		rmSync(path.join(root, file))
	assert.match(registry(root).join('\n'), /map\/chip\.json is gone since base/)
	assert.match(
		checkRegistry(root, 'origin/missing').notes.join('\n'),
		/vanish check skipped/,
	)
})

// --- the old Ark gates' rows -------------------------------------------------

test('collectExports reads every export form; `export *` marks the list a lower bound', () => {
	const { names, star } = collectExports(
		'a.tsx',
		`export function A() {}
export const B = 1, { c, d: [D] } = x
export type T = 1
export { e as E, f }
export * as ns from './ns'
// export function Comment() {}
export default 1`,
	)
	assert.deepEqual([...names].sort(), [
		'A',
		'B',
		'D',
		'E',
		'T',
		'c',
		'default',
		'f',
		'ns',
	])
	assert.equal(star, false)
	assert.equal(collectExports('b.ts', "export * from './x'").star, true)
})

// --- the component card -----------------------------------------------------

test('migration-card fills every placeholder from the repository', () => {
	// The plan's data (entry, twin, budget) holds whatever is rebuilt.
	const card = renderCard('dialog', repo)
	assert.doesNotMatch(card, /\{\{\w+\}\}/)
	assert.match(card, /\| UI SDK entry +\| `@ui-sdk\/solid\/dialog` +\|/)
	assert.match(card, /\| Twin +\| Popover/)
	assert.match(card, /\| Budget +\| M \(3 points/)
	assert.match(card, /## Gaps/)
	// Importers in src/ (through the headless component too), and the order
	// of work: what it composes and what composes it, with the rebuilt state.
	// The example is found in the repository as it stands, never named: each
	// rebuild removes the coupling a named example would rely on.
	const through = /from '\.\.\/headless\/components\/([a-z-]+)\//g
	const example = readdirSync(path.join(repo, 'src/components'))
		.filter((file) => file.endsWith('.tsx'))
		.flatMap((file) => {
			const source = readFileSync(
				path.join(repo, 'src/components', file),
				'utf8',
			)
			const self = file.replace(/\.tsx$/, '')
			return [...source.matchAll(through)]
				.map((match) => ({ importer: self, component: match[1] }))
				.filter(
					({ component }) =>
						component !== self &&
						existsSync(path.join(repo, 'src/components', `${component}.tsx`)),
				)
		})[0]
	if (example) {
		const composed = renderCard(example.component, repo)
		assert.ok(
			composed
				.split('**Call sites**')[1]
				.split('**Depends on')[0]
				.includes(`- \`src/components/${example.importer}.tsx\``),
			`${example.component}'s card lists ${example.importer}.tsx`,
		)
		assert.ok(
			composed.split('Composed by:')[1].includes(`- \`${example.importer}\`: `),
			`${example.component}'s card says ${example.importer} composes it`,
		)
	}
	// A renamed page and a gap component.
	assert.match(renderCard('tree-view', repo), /`@ui-sdk\/solid\/tree`/)
	assert.match(renderCard('toc', repo), /\| Twin +\| none: UI SDK has no page/)
})
