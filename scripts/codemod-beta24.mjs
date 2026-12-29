// The codemod for apps already on the UI SDK line, from `1.0.0-beta.24` to the
// current release (docs/ui-sdk-migration/downstream-migration.md, section 7).
// `scripts/codemod-next.mjs` is the 0.33 → UI SDK codemod; its rules are wrong
// for beta.24 source (Menu `hint` is a hint again, for one), so this is its own
// pass with its own rules, written from the "Mechanical map" table:
//
// - `@celados/glaze/stylex/button`: `ButtonOptions` → `ButtonStyleOptions`;
//   `buttonIcon(…)` → `buttonStyle().icon(…)`; `buttonIconStyleList()` →
//   `buttonStyleList().icon`; `buttonStyleList(o, extra)` →
//   `[...buttonStyleList(o).root, ...extra]`; the `row` option dropped from
//   `button` / `buttonStyle` / `buttonStyleList`; a `buttonSpinner()` slot
//   removed, and the `<Show when={x}>` around it turned into the button's
//   `aria-busy`, which draws the spinner now (a Show swapping the slot for a
//   glyph becomes the glyph, always rendered).
// - `@celados/glaze/tokens.stylex`: `layer.indicatorShadow` →
//   `shadows.indicator`.
// - `@celados/glaze/tokens/themes.stylex`: `lightColors` / `darkColors` /
//   `systemColors` → `*Palette`; a bare `brandDefault` in an array spreads.
// - Reported: an icon-only `DialogClose` (DialogContent draws its own ✕),
//   a `Dialog` with `dismissible={false}` or a command `DialogContent` (both
//   want `closeButton={false}`), `CommandTabs` with children, `commandStyle().barEnd` / `.filtersInline`, a
//   `buttonSpinner` the rules cannot place, `brandDefault` outside an array,
//   a `createTheme(colors | brand, …)` (a page theme must write `palette` /
//   `brandPalette` under `pageRoles`; popups re-apply them), and `brandRoles`
//   / `signageRoles` in a bundle with no stock mode bundle or `pageRoles`.
//
//   node scripts/codemod-beta24.mjs [--write] <file or directory>...
//
// Without --write it prints what it would change and the notes; with it, it
// rewrites in place (then run the app's formatter and type checker). Source is
// read with oxc-parser and edited by position; formatting outside the edited
// spans is kept. Run it once: it assumes beta.24 source (a beta.28
// `buttonStyleList(o)` that is not followed by a part would be rewritten).
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseSync } from 'oxc-parser'

const doc = 'docs/ui-sdk-migration/downstream-migration.md'
const see = (anchor) => `(${doc}#${anchor})`
const sourcePattern = /\.(tsx?|mts|cts|m?jsx?|cjs)$/

const BUTTON = '@celados/glaze/stylex/button'
const TOKENS = '@celados/glaze/tokens.stylex'
const THEMES = '@celados/glaze/tokens/themes.stylex'
const DIALOG = '@celados/glaze/dialog'
const COMMAND = '@celados/glaze/command'
const COMMAND_STYLE = '@celados/glaze/stylex/command'

/** Imported names renamed outright: module → old → new. */
const renames = {
	[BUTTON]: { ButtonOptions: 'ButtonStyleOptions' },
	[THEMES]: {
		lightColors: 'lightPalette',
		darkColors: 'darkPalette',
		systemColors: 'systemPalette',
	},
}

// ---------------------------------------------------------------------------
// AST helpers.

function* children(node) {
	for (const [field, value] of Object.entries(node)) {
		if (field === 'parent') continue
		if (Array.isArray(value)) {
			for (const child of value)
				if (child && typeof child.type === 'string') yield [child, field]
		} else if (value && typeof value.type === 'string') yield [value, field]
	}
}

/** Walks with the ancestor chain (nearest last) and the field of each node. */
function walk(node, visit, ancestors = [], field = null) {
	if (!node || typeof node.type !== 'string') return
	visit(node, ancestors, field)
	ancestors.push(node)
	for (const [child, key] of children(node)) walk(child, visit, ancestors, key)
	ancestors.pop()
}

/** An identifier that names a binding (not a property key or member name). */
const isReference = (node, parent, field) => {
	if (!parent) return true
	switch (parent.type) {
		case 'ImportSpecifier':
		case 'ImportDefaultSpecifier':
		case 'ImportNamespaceSpecifier':
			return false
		case 'MemberExpression':
			return field !== 'property' || parent.computed
		case 'Property':
			return field === 'value' || parent.computed
		case 'TSPropertySignature':
		case 'MethodDefinition':
		case 'PropertyDefinition':
			return field !== 'key' || parent.computed
		case 'TSQualifiedName':
			return field === 'left'
		default:
			return true
	}
}

const jsxName = (element) => {
	const name = element.openingElement?.name
	return name?.type === 'JSXIdentifier' ? name.name : null
}

const attribute = (element, name) =>
	element.openingElement.attributes.find(
		(a) => a.type === 'JSXAttribute' && a.name.name === name,
	)

const blank = (child) => child.type === 'JSXText' && child.value.trim() === ''

const hasText = (node) => {
	let text = false
	walk(node, (child) => {
		if (child.type === 'JSXText' && child.value.trim()) text = true
	})
	return text
}

/** The negation of a condition, written plainly where that is easy. */
function negate(code, node) {
	const text = code.slice(node.start, node.end)
	if (node.type === 'UnaryExpression' && node.operator === '!')
		return code.slice(node.argument.start, node.argument.end)
	if (node.type === 'BinaryExpression') {
		const flip = { '!==': '===', '===': '!==', '!=': '==', '==': '!=' }
		if (flip[node.operator])
			return `${code.slice(node.left.start, node.left.end)} ${flip[node.operator]} ${code.slice(node.right.start, node.right.end)}`
	}
	if (['Identifier', 'MemberExpression', 'CallExpression'].includes(node.type))
		return `!${text}`
	return `!(${text})`
}

/** The start of the line `at` sits on when only whitespace precedes it there. */
const lineStart = (code, at) => {
	let i = at
	while (i > 0 && (code[i - 1] === '\t' || code[i - 1] === ' ')) i--
	return i > 0 && code[i - 1] === '\n' ? i - 1 : at
}

// ---------------------------------------------------------------------------
// The transform.

export function transform(code, filename) {
	const { program } = parseSync(filename, code)
	const edits = []
	const notes = []
	const lineOf = (at) => code.slice(0, at).split('\n').length
	const note = (node, text) => notes.push(`${lineOf(node.start)}: ${text}`)
	const replace = (start, end, text) => edits.push({ start, end, text })
	/** Removes a node and the indentation and line break before it. */
	const remove = (node) => replace(lineStart(code, node.start), node.end, '')

	// Imports: local name → { module, imported, specifier, declaration }.
	const imports = new Map()
	for (const statement of program.body) {
		if (statement.type !== 'ImportDeclaration') continue
		const module = statement.source.value
		if (!module.startsWith('@celados/glaze/')) continue
		for (const specifier of statement.specifiers)
			if (specifier.type === 'ImportSpecifier')
				imports.set(specifier.local.name, {
					module,
					imported: specifier.imported.name ?? specifier.imported.value,
					specifier,
					declaration: statement,
				})
	}
	const localOf = (module, name) => {
		for (const [local, entry] of imports)
			if (entry.module === module && entry.imported === name) return local
		return null
	}
	const from = (name, module) => {
		const entry = imports.get(name)
		return entry?.module === module ? entry.imported : null
	}

	// Names this file needs that it does not import yet: module → names.
	const needed = new Map()
	const need = (module, name) => {
		const local = localOf(module, name)
		if (local) return local
		if (!needed.has(module)) needed.set(module, new Set())
		needed.get(module).add(name)
		return name
	}

	// Renamed imports: the specifier, and the references when not aliased.
	const renamedLocals = new Map()
	for (const [local, entry] of imports) {
		const to = renames[entry.module]?.[entry.imported]
		if (!to) continue
		const { specifier } = entry
		replace(specifier.imported.start, specifier.imported.end, to)
		if (specifier.local.start === specifier.imported.start)
			renamedLocals.set(local, to)
	}

	const button = localOf(BUTTON, 'button')
	const buttonStyleLocal = () => need(BUTTON, 'buttonStyle')
	const buttonStyleListLocal = () => need(BUTTON, 'buttonStyleList')
	const retired = new Set() // import specifiers to drop when unreferenced

	/** A spread of the Button look on an element: `{...button(…)}`, `{...buttonStyle(…).root(…)}`. */
	const isButtonSpread = (attr) => {
		if (attr.type !== 'JSXSpreadAttribute') return false
		const call = attr.argument
		if (call.type !== 'CallExpression') return false
		if (call.callee.type === 'Identifier')
			return from(call.callee.name, BUTTON) === 'button'
		const member = call.callee
		return (
			member.type === 'MemberExpression' &&
			member.object.type === 'CallExpression' &&
			member.object.callee.type === 'Identifier' &&
			from(member.object.callee.name, BUTTON) === 'buttonStyle'
		)
	}

	walk(program, (node, ancestors, field) => {
		const parent = ancestors.at(-1)

		// References of renamed imports.
		if (
			(node.type === 'Identifier' || node.type === 'JSXIdentifier') &&
			renamedLocals.has(node.name) &&
			parent?.type !== 'ImportSpecifier' &&
			isReference(node, parent, field)
		) {
			const to = renamedLocals.get(node.name)
			// `{ lightColors }` shorthand keeps its key.
			if (parent?.type === 'Property' && parent.shorthand)
				replace(node.start, node.end, `${node.name}: ${to}`)
			else replace(node.start, node.end, to)
		}

		if (node.type === 'CallExpression' && node.callee.type === 'Identifier') {
			const name = from(node.callee.name, BUTTON)
			// `buttonIcon(…)` → `buttonStyle().icon(…)`.
			if (name === 'buttonIcon') {
				replace(
					node.callee.start,
					node.callee.end,
					`${buttonStyleLocal()}().icon`,
				)
				retired.add(node.callee.name)
			}
			// `buttonIconStyleList()` → `buttonStyleList().icon`.
			if (name === 'buttonIconStyleList') {
				replace(node.start, node.end, `${buttonStyleListLocal()}().icon`)
				retired.add(node.callee.name)
			}
			// `row` is gone: the root is always a row.
			if (
				name === 'button' ||
				name === 'buttonStyle' ||
				name === 'buttonStyleList'
			) {
				const [options] = node.arguments
				if (options?.type === 'ObjectExpression') {
					const rows = options.properties.filter(
						(p) =>
							p.type === 'Property' &&
							!p.computed &&
							(p.key.name ?? p.key.value) === 'row',
					)
					if (rows.length && rows.length === options.properties.length)
						replace(
							options.start,
							options.end,
							node.arguments.length === 1 ? '' : '{}',
						)
					else
						for (const property of rows) {
							const index = options.properties.indexOf(property)
							const next = options.properties[index + 1]
							const previous = options.properties[index - 1]
							if (next) replace(property.start, next.start, '')
							else replace(previous.end, property.end, '')
						}
				}
			}
			// `buttonStyleList(o, extra)` returned one list; now the parts.
			if (
				name === 'buttonStyleList' &&
				!(parent?.type === 'MemberExpression' && field === 'object')
			) {
				const [options, extra, ...more] = node.arguments
				const text = (n) => applyWithin(code, edits, n.start, n.end)
				const call = `${node.callee.name}(${options ? text(options) : ''}).root`
				if (more.length) note(node, 'buttonStyleList takes one argument now')
				else if (!extra) replace(node.start, node.end, call)
				else {
					const rest =
						extra.type === 'ArrayExpression'
							? extra.elements.map(text)
							: [`...${text(extra)}`]
					replace(node.start, node.end, `[...${call}, ${rest.join(', ')}]`)
				}
			}
		}

		// `layer.indicatorShadow` → `shadows.indicator`.
		if (
			node.type === 'MemberExpression' &&
			!node.computed &&
			node.object.type === 'Identifier' &&
			from(node.object.name, TOKENS) === 'layer' &&
			node.property.name === 'indicatorShadow'
		) {
			replace(node.start, node.end, `${need(TOKENS, 'shadows')}.indicator`)
			retired.add(node.object.name)
		}

		// `commandStyle().barEnd` / `.filtersInline` are gone.
		if (
			node.type === 'MemberExpression' &&
			!node.computed &&
			['barEnd', 'filtersInline'].includes(node.property.name) &&
			node.object.type === 'CallExpression' &&
			node.object.callee.type === 'Identifier' &&
			['commandStyle', 'commandStyleList'].includes(
				from(node.object.callee.name, COMMAND_STYLE),
			)
		)
			note(
				node,
				`commandStyle().${node.property.name} is removed: CommandFilters is its own row under CommandTabs ${see('commandtabs-and-commandfilters')}`,
			)

		// A bare `brandDefault` is a tuple now.
		if (
			node.type === 'Identifier' &&
			from(node.name, THEMES) === 'brandDefault' &&
			parent?.type !== 'ImportSpecifier' &&
			isReference(node, parent, field) &&
			parent?.type !== 'SpreadElement'
		) {
			if (parent?.type === 'ArrayExpression')
				replace(node.start, node.start, '...')
			else
				note(
					node,
					`brandDefault is a [brandPaletteTheme, ...pageRoles] tuple: spread it where it is applied ${see('themes-and-color-regions')}`,
				)
		}

		// A theme on `colors` / `brand` is a page theme or a local recolor;
		// only the author knows which, and popups drop a page one.
		if (
			node.type === 'CallExpression' &&
			(node.callee.type === 'Identifier'
				? node.callee.name === 'createTheme'
				: node.callee.type === 'MemberExpression' &&
					!node.callee.computed &&
					node.callee.property.name === 'createTheme') &&
			node.arguments[0]?.type === 'Identifier' &&
			['colors', 'brand'].includes(from(node.arguments[0].name, TOKENS))
		) {
			const group = from(node.arguments[0].name, TOKENS)
			const values = group === 'colors' ? 'palette' : 'brandPalette'
			const roles = group === 'colors' ? 'pageColors' : 'pageBrand'
			note(
				node,
				`createTheme(${group}, …): if this themes the page, write \`${values}\` and apply \`${roles}\` (or \`...pageRoles\`) on the same element, or popups show Glaze's defaults; a local recolor with no popup inside can stay ${see('themes-and-color-regions')}`,
			)
		}

		// The stock brand roles theme `brandPalette` now: in a bundle with no
		// stock theme spread (which carries `pageRoles`), `brand` never sees them.
		if (
			node.type === 'Identifier' &&
			['brandRoles', 'signageRoles'].includes(
				from(node.name, '@celados/glaze/tokens/brand-roles.stylex'),
			) &&
			parent?.type === 'ArrayExpression' &&
			!parent.elements.some(
				(e) =>
					e?.type === 'SpreadElement' ||
					(e?.type === 'Identifier' &&
						['pageRoles', 'pageBrand'].includes(
							from(e.name, '@celados/glaze/tokens/page-roles.stylex'),
						)),
			)
		)
			note(
				node,
				`${node.name} themes brandPalette now: add \`...pageRoles\` (or \`pageBrand\`) to this bundle unless a stock theme bundle is applied on the same element ${see('themes-and-color-regions')}`,
			)

		if (node.type !== 'JSXElement') return
		const element = jsxName(node)

		// `<CommandTabs>` takes no children.
		if (
			element &&
			from(element, COMMAND) === 'CommandTabs' &&
			node.children.some((c) => !blank(c))
		)
			note(
				node,
				`CommandTabs takes no children: move them to a sibling <CommandFilters> after it ${see('commandtabs-and-commandfilters')}`,
			)

		// A dialog with its own way out does not want DialogContent's new ✕.
		if (
			element &&
			from(element, DIALOG) === 'Dialog' &&
			attribute(node, 'dismissible')?.value?.expression?.value === false
		)
			note(
				node,
				`a Dialog with dismissible={false}: DialogContent draws a close ✕ now; pass closeButton={false} on its DialogContent so the person still leaves only the way the dialog offers ${see('dialog-built-in-close-button')}`,
			)
		if (
			element &&
			from(element, DIALOG) === 'DialogContent' &&
			!attribute(node, 'closeButton')
		) {
			let command = false
			walk(node, (child) => {
				if (
					child.type === 'JSXElement' &&
					from(jsxName(child), COMMAND) === 'Command'
				)
					command = true
			})
			if (command)
				note(
					node,
					`a command dialog: DialogContent draws a close ✕ now, over the command input; pass closeButton={false} (Escape and choosing an item close it) ${see('dialog-built-in-close-button')}`,
				)
		}

		// An icon-only `DialogClose`: DialogContent draws FF's ✕ now.
		if (
			element &&
			from(element, DIALOG) === 'DialogClose' &&
			attribute(node, 'aria-label') &&
			!hasText(node)
		)
			note(
				node,
				`an icon-only DialogClose: DialogContent draws FF's close ✕ now (closeLabel names it); remove this one, or pass closeButton={false} on its DialogContent where the dialog owns its way out ${see('dialog-built-in-close-button')}`,
			)

		// The `buttonSpinner()` slot: aria-busy draws the spinner now.
		const spinner = node.openingElement.attributes.find(
			(a) =>
				a.type === 'JSXSpreadAttribute' &&
				a.argument.type === 'CallExpression' &&
				a.argument.callee.type === 'Identifier' &&
				from(a.argument.callee.name, BUTTON) === 'buttonSpinner',
		)
		if (!spinner) return
		retired.add(spinner.argument.callee.name)
		const chain = [...ancestors]
		while (chain.at(-1)?.type === 'JSXExpressionContainer') chain.pop()
		const holder = chain.at(-1)
		let target = node
		let busy = null
		let instead = null // what the target becomes, when not nothing
		if (
			holder?.type === 'JSXElement' &&
			jsxName(holder) === 'Show' &&
			holder.children.filter((c) => !blank(c)).length === 1 &&
			attribute(holder, 'when')?.value?.expression
		) {
			const when = attribute(holder, 'when').value.expression
			target = holder
			busy = code.slice(when.start, when.end)
			// `<Show when={x} fallback={glyph}>{spinner}</Show>`: the glyph stays,
			// always (aria-busy fades the button's children in place).
			const fallback = attribute(holder, 'fallback')?.value
			if (fallback) {
				const shown =
					fallback.type === 'JSXExpressionContainer' &&
					fallback.expression.type.startsWith('JSX')
						? fallback.expression
						: fallback
				// Built last, so the rewrites inside the fallback carry over.
				instead = () => applyWithin(code, edits, shown.start, shown.end)
				instead.keep = shown
			}
		} else if (
			holder?.type === 'JSXAttribute' &&
			holder.name.name === 'fallback' &&
			chain.at(-2)?.type === 'JSXOpeningElement'
		) {
			const show = chain.at(-3)
			const when =
				show && jsxName(show) === 'Show'
					? attribute(show, 'when')?.value?.expression
					: null
			if (when) {
				busy = negate(code, when)
				// `<Show when={x} fallback={spinner}>{glyph}</Show>`: the glyph
				// stays, always; the Show goes when it is a button's child.
				if (chain.at(-4)?.type === 'JSXElement' && show.closingElement) {
					target = show
					const keep = {
						start: show.openingElement.end,
						end: show.closingElement.start,
					}
					instead = () => applyWithin(code, edits, keep.start, keep.end)
					instead.keep = keep
				} else target = holder
			}
		}
		const host = chain
			.slice(0, target === node ? chain.length : chain.indexOf(holder))
			.findLast(
				(a) =>
					a.type === 'JSXElement' &&
					a.openingElement.attributes.some(isButtonSpread),
			)
		if (!host) {
			note(
				node,
				`buttonSpinner() is removed and this one is not inside a button(): use a <Spinner /> (@celados/glaze/spinner) ${see('button-component-and-stylexbutton')}`,
			)
			return
		}
		if (instead)
			edits.push({
				start: target.start,
				end: target.end,
				build: instead,
				keep: instead.keep,
			})
		else if (target === holder)
			replace(lineStart(code, holder.start), holder.end, '')
		else remove(target)
		if (attribute(host, 'aria-busy')) return
		if (busy)
			replace(
				host.openingElement.name.end,
				host.openingElement.name.end,
				` aria-busy={${busy} ? 'true' : undefined}`,
			)
		else
			note(
				host,
				`the buttonSpinner() slot is removed: set aria-busy="true" on this button while it is pending (it draws FF's spinner) ${see('button-component-and-stylexbutton')}`,
			)
	})

	// Imports: renamed retirees, new names, and names nothing uses any more.
	const removedRanges = edits.filter((e) => e.text === '' && e.end > e.start)
	const inRemoved = (node) =>
		removedRanges.some((e) => node.start >= e.start && node.end <= e.end) ||
		edits.some(
			(e) =>
				e.build &&
				node.start >= e.start &&
				node.end <= e.end &&
				!(node.start >= e.keep.start && node.end <= e.keep.end),
		)
	const stillUsed = (name, specifier) => {
		let used = false
		walk(program, (node, ancestors, field) => {
			if (
				(node.type === 'Identifier' || node.type === 'JSXIdentifier') &&
				node.name === name &&
				node !== specifier.local &&
				isReference(node, ancestors.at(-1), field) &&
				!inRemoved(node) &&
				!edits.some(
					(e) =>
						!e.build &&
						e.start <= node.start &&
						e.end >= node.end &&
						e.end > e.start &&
						!e.text.includes(name),
				)
			)
				used = true
		})
		return used
	}
	// `Show` and `Spinner` lose their use with the spinner slots they wrapped.
	for (const name of ['Show', 'Spinner'])
		if (removedRanges.length) retired.add(name)
	const dropped = new Set()
	for (const name of retired) {
		const specifier = [...program.body]
			.filter((s) => s.type === 'ImportDeclaration')
			.flatMap((s) => s.specifiers)
			.find((s) => s.type === 'ImportSpecifier' && s.local.name === name)
		if (!specifier || stillUsed(name, specifier)) continue
		dropped.add(specifier)
	}
	for (const statement of program.body) {
		if (statement.type !== 'ImportDeclaration') continue
		const module = statement.source.value
		const specifiers = statement.specifiers
		const gone = specifiers.filter((s) => dropped.has(s))
		const valueImport =
			statement.importKind !== 'type' &&
			specifiers.every((s) => s.type === 'ImportSpecifier')
		const added = valueImport ? [...(needed.get(module) ?? [])] : []
		if (added.length) needed.delete(module)
		if (!gone.length && !added.length) continue
		if (gone.length === specifiers.length && !added.length) {
			replace(statement.start, lineEndAfter(code, statement.end), '')
			continue
		}
		const named = [
			...specifiers
				.filter((s) => !dropped.has(s))
				.map((s) => applyWithin(code, edits, s.start, s.end)),
			...added,
		]
		// Replace the whole `{ … }` list.
		const open = code.lastIndexOf('{', specifiers[0].start)
		const close = code.indexOf('}', specifiers.at(-1).end)
		dropOverlapping(edits, open, close + 1)
		replace(open, close + 1, `{ ${named.join(', ')} }`)
	}
	for (const [module, names] of needed) {
		const anchor = program.body.findLast((s) => s.type === 'ImportDeclaration')
		const at = anchor ? lineEndAfter(code, anchor.end) : 0
		replace(at, at, `import { ${[...names].join(', ')} } from '${module}'\n`)
	}

	for (const edit of edits) if (edit.build) edit.text = edit.build()
	return { code: apply(code, edits), notes }
}

const lineEndAfter = (code, at) => {
	const end = code.indexOf('\n', at)
	return end === -1 ? code.length : end + 1
}

/** The text of [start, end) with the edits inside it applied. */
function applyWithin(code, edits, start, end) {
	const inner = edits
		.filter((e) => e.start >= start && e.end <= end && !e.build)
		.sort((a, b) => a.start - b.start || b.end - a.end)
	let out = ''
	let at = start
	for (const e of inner) {
		if (e.start < at) continue
		out += code.slice(at, e.start) + e.text
		at = e.end
	}
	return out + code.slice(at, end)
}

function dropOverlapping(edits, start, end) {
	for (let i = edits.length - 1; i >= 0; i--)
		if (edits[i].start >= start && edits[i].end <= end) edits.splice(i, 1)
}

/** Applies edits outermost first; an edit inside an accepted one is dropped. */
function apply(code, edits) {
	const list = edits
		.map((e, order) => ({ ...e, order }))
		.sort((a, b) => a.start - b.start || b.end - a.end || a.order - b.order)
	let output = ''
	let at = 0
	for (const e of list) {
		if (e.start < at) continue
		output += code.slice(at, e.start) + e.text
		at = e.end
	}
	return output + code.slice(at)
}

// ---------------------------------------------------------------------------
// The command.

function files(target) {
	if (statSync(target).isFile()) return [target]
	return readdirSync(target, { withFileTypes: true }).flatMap((entry) => {
		if (entry.name === 'node_modules' || entry.name.startsWith('.')) return []
		const file = path.join(target, entry.name)
		return entry.isDirectory()
			? files(file)
			: sourcePattern.test(entry.name)
				? [file]
				: []
	})
}

if (
	process.argv[1] &&
	path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
	const write = process.argv.includes('--write')
	const targets = process.argv.slice(2).filter((arg) => !arg.startsWith('--'))
	if (!targets.length) {
		console.error(
			'usage: node scripts/codemod-beta24.mjs [--write] <file or directory>...',
		)
		process.exit(2)
	}
	let changed = 0
	let noted = 0
	for (const file of targets.flatMap(files)) {
		const code = readFileSync(file, 'utf8')
		if (!code.includes('@celados/glaze/')) continue
		const result = transform(code, file)
		if (result.code !== code) {
			changed++
			if (write) writeFileSync(file, result.code)
			else console.log(`would rewrite ${file}`)
		}
		for (const line of result.notes) console.log(`${file}:${line}`)
		noted += result.notes.length
	}
	console.log(
		`${write ? 'Rewrote' : 'Would rewrite'} ${changed} files; ${noted} notes for a human. Then format, and run the app's type checker.`,
	)
}
