import { checkerArgs, resolveTsrs } from '@celados/harness'
// scripts/generate-sdk-props-check.mjs on a fixture repo: the map/ files' schema,
// coverage of the module's real exports, `own` keys, generic instantiations
// and call-site inference, freshness, and which exports it covers. The generated gate is compiled with the repo's checker
// (tsrs, as `harness typecheck` runs it), so a passing case compiles and a breaking one
// fails with the message the gate promises.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import {
	cpSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { after, test } from 'node:test'

import {
	coveredExports,
	generate,
	outFile,
} from './generate-sdk-props-check.mjs'

const repo = path.resolve(import.meta.dirname, '..')
const tsrs = await resolveTsrs(repo)

const seam = `// The fixture seam: a UI SDK-shaped generic component (Select's shape, with
// defaults) and a plain one.
type PickValue<T, Multiple> = Multiple extends true ? T[] : T | null
export type PickProps<
	T = string,
	Multiple extends boolean | undefined = false,
> = {
	items?: readonly T[]
	multiple?: Multiple
	value?: PickValue<T, Multiple>
	onValueChange?: (
		value: PickValue<T, Multiple>,
		details: { reason: string },
	) => void
	disabled?: boolean
	children?: unknown
}
export function Pick<T = string, Multiple extends boolean | undefined = false>(
	props: PickProps<T, Multiple>,
): unknown {
	return props
}
export type ToggleProps = {
	pressed?: boolean
	onPressedChange?: (pressed: boolean) => void
	children?: unknown
}
export function Toggle(props: ToggleProps): unknown {
	return props
}
export function PickItem(props: { value: string }): unknown {
	return props
}
export type PickController<P = unknown> = {
	open(payload?: P): void
	getPayload(): P | undefined
}
export function createPickController<P = unknown>(): PickController<P> {
	let last: P | undefined
	return {
		open: (payload) => void (last = payload),
		getPayload: () => last,
	}
}
`

/** The styled generic Pick; `alias` and `fn` replace its type parameters. */
const pickWith = ({
	alias = `T = string, Multiple extends boolean | undefined = false`,
	fn = alias,
}) => `export type PickProps<${alias}> = Omit<SdkPickProps<T, Multiple>, keyof PickOwn | 'children'> &
	PickOwn
export function Pick<${fn}>(props: PickProps<T, Multiple>): unknown {
	return SdkPick(props)
}`

const styled = ({
	toggleOwn = '',
	pick,
	extraExports = '',
	controller = `export {
	createPickController,
	type PickController,
} from '../primitives/pick'`,
} = {}) => `
import {
	Pick as SdkPick,
	Toggle as SdkToggle,
	type PickProps as SdkPickProps,
	type ToggleProps as SdkToggleProps,
} from '../primitives/pick'

type ToggleOwn = { label?: string${toggleOwn} }
export type ToggleProps = Omit<SdkToggleProps, keyof ToggleOwn | 'children'> &
	ToggleOwn
export function Toggle(props: ToggleProps): unknown {
	return SdkToggle(props)
}

type PickOwn = { size?: 'sm' | 'md' }
${pick ?? pickWith({})}
export { PickItem } from '../primitives/pick'
${controller}
${extraExports}
`

const entry = (overrides = {}) => ({
	uiSdk: {
		entry: '@ui-sdk/solid/pick',
		docs: 'components/pick.md',
		seam: 'src/primitives/pick.ts',
	},
	controller: {
		factory: 'createPickController',
		type: 'PickController',
		instantiations: [['{ id: number }'], ['string']],
	},
	exports: {
		Toggle: {
			props: 'Toggle',
			propsType: 'ToggleProps',
			own: ['label'],
			withheld: { children: 'Glaze renders the content' },
		},
		Pick: {
			props: 'Pick',
			propsType: 'PickProps',
			own: ['size'],
			withheld: { children: 'Glaze renders the items' },
			generic: {
				// Every type argument given, as Select's entry does: the defaults
				// are checked by the bare alias and the call with no inference source.
				instantiations: [
					["'a' | 'b'", 'false'],
					['number', 'true'],
				],
				calls: [
					{
						name: 'the value infers the item type',
						props:
							"{ items: ['a', 'b'] as ('a' | 'b')[], onValueChange: (next) => exactly<'a' | 'b' | null>()(next) }",
					},
				],
			},
		},
	},
	parts: [],
	props: [],
	callbacks: [],
	attributes: [],
	hooks: [],
	...overrides,
})

const roots = []
after(() => {
	for (const root of roots) rmSync(root, { recursive: true, force: true })
})

/** A fixture repo; `map` replaces the pick entry, `component` the styled module. */
function fixture({ map, component, seamExtra = '' } = {}) {
	const root = mkdtempSync(path.join(tmpdir(), 'glaze-sdk-props-'))
	roots.push(root)
	mkdirSync(path.join(root, 'docs/ui-sdk-migration/map'), { recursive: true })
	mkdirSync(path.join(root, 'src/primitives'), { recursive: true })
	mkdirSync(path.join(root, 'src/components'), { recursive: true })
	mkdirSync(path.join(root, 'tests/types'), { recursive: true })
	cpSync(
		path.join(repo, 'docs/ui-sdk-migration/map.schema.json'),
		path.join(root, 'docs/ui-sdk-migration/map.schema.json'),
	)
	writeFileSync(
		path.join(root, 'docs/ui-sdk-migration/map/pick.json'),
		JSON.stringify(
			{ $schema: '../map.schema.json', ...(map ?? entry()) },
			null,
			'\t',
		),
	)
	writeFileSync(path.join(root, 'src/primitives/pick.ts'), seam + seamExtra)
	writeFileSync(
		path.join(root, 'src/components/pick.tsx'),
		component ?? styled(),
	)
	writeFileSync(
		path.join(root, 'tsconfig.json'),
		JSON.stringify({
			compilerOptions: {
				strict: true,
				noEmit: true,
				noUnusedLocals: true,
				target: 'esnext',
				module: 'preserve',
				moduleResolution: 'bundler',
				jsx: 'preserve',
				lib: ['esnext'],
				types: [],
			},
			include: ['src', 'tests'],
		}),
	)
	return root
}

const typecheck = (root) => {
	const [executable, ...args] = checkerArgs(tsrs.executable, 'tsconfig.json')
	const result = spawnSync(executable, args, { cwd: root, encoding: 'utf8' })
	return { status: result.status, log: `${result.stdout}${result.stderr}` }
}

/** Generates the gate and type-checks the fixture. */
function gate(options) {
	const root = fixture(options)
	const problems = generate(root)
	return { root, problems, ...typecheck(root) }
}

test('a complete, correct entry generates a gate that compiles', () => {
	const { problems, status, log } = gate()
	assert.deepEqual(problems, [])
	assert.equal(status, 0, log)
})

test('schema: an empty exports map fails', () => {
	const { problems } = gate({ map: entry({ exports: {} }) })
	assert.match(
		problems.join('\n'),
		/exports: must NOT have fewer than 1 properties/,
	)
})

test('schema: a withheld key needs a non-empty reason', () => {
	const map = entry()
	map.exports.Toggle.withheld = { children: '' }
	const { problems } = gate({ map })
	assert.match(problems.join('\n'), /withheld\/children: must match pattern/)
})

test('schema: own keys and the props alias are required; unknown fields fail', () => {
	const map = entry()
	delete map.exports.Toggle.own
	delete map.exports.Toggle.propsType
	map.exports.Toggle.legacy = true
	const text = gate({ map }).problems.join('\n')
	assert.match(text, /must have required property 'own'/)
	assert.match(text, /must have required property 'propsType'/)
	assert.match(text, /must NOT have additional properties \(legacy\)/)
})

test('coverage: a styled export the entry does not list fails', () => {
	const map = entry()
	delete map.exports.Toggle
	const text = gate({ map }).problems.join('\n')
	assert.match(text, /exports Toggle, which has no entry in exports/)
	assert.match(text, /exports the type ToggleProps, which no entry names/)
})

test('coverage: a new component and its props alias in the module fail until listed', () => {
	const component = styled({
		extraExports: `export type PickGroupProps = { label: string }
export function PickGroup(props: PickGroupProps): unknown {
	return props
}`,
	})
	const text = gate({ component }).problems.join('\n')
	assert.match(text, /exports PickGroup, which has no entry/)
	assert.match(text, /exports the type PickGroupProps/)
})

test('coverage: re-exports from the seam are UI SDK parts, not styled exports', () => {
	// PickItem is re-exported from src/primitives/pick: no entry needed.
	assert.deepEqual(gate().problems, [])
})

test('coverage: `export *` hides the exports and fails', () => {
	const component = styled({
		extraExports: "export * from '../primitives/pick'",
	})
	assert.match(gate({ component }).problems.join('\n'), /`export \*` hides/)
})

test('glaze: a Glaze-only part is listed under glaze with its alias', () => {
	const component = styled({
		extraExports: `export type PickGroupProps = { label: string }
export function PickGroup(props: PickGroupProps): unknown {
	return props
}`,
	})
	const map = entry({
		glaze: {
			PickGroup: {
				propsType: 'PickGroupProps',
				reason: 'a fixture part UI SDK has no counterpart for',
			},
		},
	})
	assert.deepEqual(gate({ map, component }).problems, [])
})

test('glaze: an upstream part moved from exports to glaze fails (its props would go ungated)', () => {
	const map = entry()
	delete map.exports.Toggle
	map.glaze = {
		Toggle: { propsType: 'ToggleProps', reason: 'hiding it from the gate' },
	}
	assert.match(
		gate({ map }).problems.join('\n'),
		/glaze names Toggle, which src\/primitives\/pick\.ts exports as a UI SDK part \(Toggle\); gate it under exports/,
	)
})

test('an extra key that is not listed as own fails the type gate', () => {
	const { problems, status, log } = gate({
		component: styled({ toggleOwn: '; legacyPresent?: boolean' }),
	})
	assert.deepEqual(problems, [])
	assert.notEqual(status, 0)
	assert.match(log, /extra legacyPresent/)
})

test('an own key UI SDK also has fails (Glaze would retype it)', () => {
	const map = entry()
	map.exports.Toggle.own = ['label', 'pressed']
	const { status, log } = gate({ map })
	assert.notEqual(status, 0)
	assert.match(log, /own pressed/)
})

test('a withheld key the styled props still accept fails', () => {
	const map = entry()
	map.exports.Toggle.withheld = {
		children: 'Glaze renders the content',
		disabled: 'not a Toggle key',
	}
	const { status, log } = gate({ map })
	assert.notEqual(status, 0)
	assert.match(log, /withholds disabled/)
})

// The failure modes a per-component props test used to prove
// (docs/ui-sdk-migration/components/popover.md, "Props gate"), each through the
// generated gate: a dropped key, a narrowed key, a key made required, an own
// key on an export that takes none, and a listed own key the export lacks.
const toggleWith = (props) =>
	styled({
		extraExports: '',
	}).replace(
		`export type ToggleProps = Omit<SdkToggleProps, keyof ToggleOwn | 'children'> &
	ToggleOwn`,
		props,
	)

test('a dropped UI SDK key fails as `missing`', () => {
	const { status, log } = gate({
		component:
			toggleWith(`export type ToggleProps = Omit<SdkToggleProps, keyof ToggleOwn | 'children' | 'pressed'> &
	ToggleOwn`),
	})
	assert.notEqual(status, 0)
	assert.match(log, /missing pressed/)
})

test('a narrowed UI SDK key fails as `retyped`', () => {
	const { status, log } = gate({
		component:
			toggleWith(`export type ToggleProps = Omit<SdkToggleProps, keyof ToggleOwn | 'children' | 'pressed'> &
	ToggleOwn & { pressed?: true }`),
	})
	assert.notEqual(status, 0)
	assert.match(log, /retyped pressed/)
})

test('a UI SDK key made required fails as `retyped`', () => {
	const { status, log } = gate({
		component:
			toggleWith(`export type ToggleProps = Omit<SdkToggleProps, keyof ToggleOwn | 'children' | 'pressed'> &
	ToggleOwn & { pressed: boolean }`),
	})
	assert.notEqual(status, 0)
	assert.match(log, /retyped pressed/)
})

test('an own key on an export that lists none fails as `extra`', () => {
	const map = entry()
	map.exports.Toggle.own = []
	const { status, log } = gate({ map })
	assert.notEqual(status, 0)
	assert.match(log, /extra label/)
})

test('a listed own key the export lacks fails as `own`', () => {
	const map = entry()
	map.exports.Toggle.own = ['label', 'tone']
	const { status, log } = gate({ map })
	assert.notEqual(status, 0)
	assert.match(log, /own tone/)
})

test('controller: a seam controller the entry does not list fails', () => {
	const map = entry()
	delete map.controller
	assert.match(
		gate({ map }).problems.join('\n'),
		/exports createPickController, which the entry does not list as its controller/,
	)
})

const groupController = `export type PickGroupController = { reset(): void }
export function createPickGroupController(): PickGroupController {
	return { reset: () => {} }
}
`
const groupEntry = {
	factory: 'createPickGroupController',
	type: 'PickGroupController',
}

test('controller: a module with several controllers lists each; the gate checks each', () => {
	const both = (extra = '') =>
		styled({
			controller: `export {
	createPickController,
	createPickGroupController,
	type PickController,
	type PickGroupController,
} from '../primitives/pick'
${extra}`,
		})
	// Listed, both re-exported: compiles.
	const listed = entry({ controller: [entry().controller, groupEntry] })
	const ok = gate({
		map: listed,
		component: both(),
		seamExtra: groupController,
	})
	assert.deepEqual(ok.problems, [])
	assert.equal(ok.status, 0, ok.log)
	// One left out of the list: the seam's other factory is unlisted.
	assert.match(
		gate({ seamExtra: groupController, component: both() }).problems.join('\n'),
		/exports createPickGroupController, which the entry does not list as its controller/,
	)
	// The second one re-typed: the gate fails on that one.
	const retyped = gate({
		map: listed,
		seamExtra: groupController,
		component: styled({
			controller: `export { createPickController, type PickController } from '../primitives/pick'
export type PickGroupController = { reset(all: boolean): void }
export function createPickGroupController(): PickGroupController {
	return { reset: () => {} }
}`,
		}),
	})
	assert.deepEqual(retyped.problems, [])
	assert.notEqual(retyped.status, 0)
	assert.match(retyped.log, /pick#PickGroupController/)
	// A list of one is not a list: the schema asks for the object.
	assert.match(
		gate({ map: entry({ controller: [entry().controller] }) }).problems.join(
			'\n',
		),
		/controller/,
	)
})

test('controller: a styled module that does not re-export it fails', () => {
	const text = gate({ component: styled({ controller: '' }) }).problems.join(
		'\n',
	)
	assert.match(text, /does not re-export createPickController/)
	assert.match(text, /does not re-export the type PickController/)
})

test('controller: a re-typed factory or controller type fails at the instantiation', () => {
	const { problems, status, log } = gate({
		component: styled({
			controller: `import { createPickController as sdkCreate } from '../primitives/pick'
export type PickController<P = unknown> = { open(payload?: P): void }
export function createPickController<P = unknown>(): PickController<P> {
	return sdkCreate<P>()
}`,
		}),
	})
	assert.deepEqual(problems, [])
	assert.notEqual(status, 0)
	assert.match(log, /pick#createPickController/)
	assert.match(log, /pick#PickController<\{ id: number \}>/)
})

test('generics: replacing the generic relation with `unknown` fails', () => {
	// Non-generic: the instantiations and the call no longer compile.
	const flat = gate({
		component: styled({
			pick: `export type PickProps = Omit<SdkPickProps<unknown>, keyof PickOwn | 'children'> & PickOwn
export function Pick(props: PickProps): unknown {
	return SdkPick(props)
}`,
		}),
	})
	assert.notEqual(flat.status, 0)
	assert.match(flat.log, /sdk-props\.solid\.ts/)
	// Still generic, but the props lost T: the instantiation sees `value`
	// retyped and the call infers `unknown`.
	const lost = gate({
		component: styled({
			pick: `export type PickProps<_T = string, _Multiple extends boolean | undefined = false> = Omit<SdkPickProps<unknown>, keyof PickOwn | 'children'> & PickOwn
export function Pick<T = string, Multiple extends boolean | undefined = false>(props: PickProps<T, Multiple>): unknown {
	return SdkPick(props)
}`,
		}),
	})
	assert.notEqual(lost.status, 0)
	assert.match(lost.log, /retyped value/)
	assert.match(lost.log, /inferred another type/)
})

/** The generated gate keys (`pick#Pick<…>`) on the lines the checker reports. */
function failingGates(root, log) {
	const lines = readFileSync(path.join(root, outFile), 'utf8').split('\n')
	const at = [...log.matchAll(/sdk-props\.solid\.ts\((\d+),\d+\)/g)]
	return at.map(([, line]) =>
		lines[Number(line) - 1]
			.trim()
			.split(':')[0]
			.replace(/^["']|["']$/g, ''),
	)
}

// The defaults: neither an instantiation nor a call with an inference source
// sees them, so the bare alias is compared with upstream's props at upstream's
// defaults, and the export at its own defaults (a call with no `items`,
// `value` or `defaultValue`) with upstream's.
test('generics: a changed default type argument of the component fails', () => {
	const { problems, root, status, log } = gate({
		component: styled({
			pick: pickWith({
				fn: 'T = number, Multiple extends boolean | undefined = false',
			}),
		}),
	})
	assert.deepEqual(problems, [])
	assert.notEqual(status, 0)
	assert.match(log, /retyped value/)
	assert.deepEqual(failingGates(root, log), ['pick#Pick'])
})

test('generics: a changed default type argument of the props alias fails', () => {
	const { problems, root, status, log } = gate({
		component: styled({
			pick: pickWith({
				alias: 'T = string, Multiple extends boolean | undefined = true',
				fn: 'T = string, Multiple extends boolean | undefined = false',
			}),
		}),
	})
	assert.deepEqual(problems, [])
	assert.notEqual(status, 0)
	assert.match(log, /retyped value/)
	assert.deepEqual(failingGates(root, log), ['pick#PickProps'])
})

test('generics: a call whose expectation upstream does not meet fails on both sides', () => {
	const map = entry()
	map.exports.Pick.generic.calls[0].props =
		"{ items: ['a', 'b'] as ('a' | 'b')[], onValueChange: (next) => exactly<string>()(next) }"
	const { status, log } = gate({ map })
	assert.notEqual(status, 0)
	assert.equal(
		(log.match(/inferred another type/g) ?? []).length >= 2,
		true,
		log,
	)
})

test('freshness: --check fails when the generated file lags its map/ file', () => {
	const root = fixture()
	assert.deepEqual(generate(root), [])
	assert.deepEqual(generate(root, { check: true }), [])
	const file = path.join(root, 'docs/ui-sdk-migration/map/pick.json')
	const map = JSON.parse(readFileSync(file, 'utf8'))
	map.exports.Toggle.own.push('tone')
	writeFileSync(file, JSON.stringify(map))
	assert.match(
		generate(root, { check: true }).join('\n'),
		new RegExp(`${outFile} is stale`),
	)
})

test('the schema applies to each map/ file, named in the problem', () => {
	const text = gate({ map: entry({ exports: {} }) }).problems.join('\n')
	assert.match(text, /^docs\/ui-sdk-migration\/map\/pick\.json\/exports: /m)
})

test('a map/ file not named after a module fails', () => {
	const root = fixture()
	writeFileSync(
		path.join(root, 'docs/ui-sdk-migration/map/Pick Copy.json'),
		'{}',
	)
	assert.match(
		generate(root).join('\n'),
		/map\/Pick Copy\.json: the file is named after a module/,
	)
})

test('the gate covers an export only when listed here', () => {
	const map = entry()
	delete map.exports.Pick
	const root = fixture({ map })
	assert.deepEqual([...coveredExports(root)], ['pick#Toggle'])
})
