// UI SDK's DOM, not Zag's (docs/ui-sdk-migration/plan.md §5.2, §5.4). A file:
//   - never names Zag's DOM vocabulary (`data-state`, `data-scope`,
//     `data-part`);
//   - under src/styles, src/motion, src/components and tests, selects on and
//     reads only what the DOM contract lists for the components owning the
//     file (scripts/dom-contract.mjs, `vocabularyOf`): every `data-*`
//     attribute in a selector, attribute read or `toHaveAttribute`, every
//     `data-slot` value, and every UI SDK or Zag popup variable it reads
//     (docs/ui-sdk-migration/dom-contract/<module>.json + ui-sdk-dom.json).
//     Ownership is per component: an attribute one component introduced is
//     not allowed in a file it does not own.
// The source is parsed (scripts/dom-contract.mjs), so comments never count.
import { readFileSync } from 'node:fs'
import path from 'node:path'

import {
	domUses,
	inDomRoots,
	loadContract,
	offContract,
} from './dom-contract.mjs'
import {
	isMain,
	sourcePattern,
	stylesheetPattern,
	walk,
} from './source-ast.mjs'

/** Where DOM coupling is looked for. */
const roots = [
	'src/components',
	'src/motion',
	'src/styles',
	'src/primitives',
	'patterns',
	'stories',
	'tests',
]

/**
 * Ark-era files still on Zag's DOM that kept components import, so they were
 * kept when the remains were deleted: the Fluid hover motion under Checkbox,
 * Card, Table, FluidHover, NavMenu and ThinkingSteps. Each leaves this list
 * when it is rebuilt.
 */
export const notRebuilt = new Set([
	'src/motion/fluid/card-group.ts',
	'src/motion/fluid/fluid-hover-controller.ts',
	'src/motion/fluid/group.ts',
	'src/motion/fluid/fluid-hover.ts',
	'src/motion/fluid/nav-menu.ts',
	'src/motion/fluid/ring.ts',
	'src/motion/fluid/selection.ts',
	'src/motion/fluid/thinking-steps.ts',
])

const scanned = new RegExp(
	`${sourcePattern.source}|${stylesheetPattern.source}`,
)

/** Every source file and stylesheet under the roots, sorted. */
const sourceFiles = (root) =>
	roots.flatMap((directory) => walk(root, directory, scanned)).sort()

/**
 * Why a file is off UI SDK's DOM: anywhere, naming Zag's vocabulary; under the
 * DOM roots (styles, motion, components, tests), also selecting on or reading
 * anything the vocabulary of the components owning the file does not list.
 */
function domCoupling(file, source, contract) {
	const uses = domUses(file, source)
	return offContract(
		inDomRoots(file) ? uses : uses.filter((use) => use.kind === 'zag'),
		contract.vocabularyOf(file),
	)
}

/** Every violation under `root`, as `file:line: message`. */
export function check(root = process.cwd()) {
	const contract = loadContract(root)
	const violations = [...contract.problems]
	for (const file of sourceFiles(root)) {
		if (notRebuilt.has(file)) continue
		const source = readFileSync(path.join(root, file), 'utf8')
		for (const problem of domCoupling(file, source, contract))
			violations.push(
				`${file}:${problem.line}: ${problem.reason}; select on what docs/ui-sdk-migration/dom-contract.md lists for the owning component, add the attribute to its dom-contract/<module>.json (a public API change), or claim the file in that component's \`files\``,
			)
	}
	return violations
}

if (isMain(import.meta.url)) {
	const violations = check()
	if (violations.length) {
		console.error(violations.join('\n'))
		process.exitCode = 1
	} else console.log('DOM contract: clean')
}
