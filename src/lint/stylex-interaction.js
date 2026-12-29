// Interaction rules for StyleX recipes, as an ESLint/Oxlint JS plugin with no
// imports so any consumer can load it (`jsPlugins: ['@celados/glaze/lint']`).
// The rules and why they hold are in the stylex-authoring skill, "Hover, press
// and focus": https://github.com/celados/agents/blob/main/skills/stylex-authoring/SKILL.md
//
// The hover gate must be a literal key (or a same-file `const` holding the
// literal): an imported `defineConsts` query compiles to a `var(--hash)`
// placeholder ranked +3000 instead of `@media`'s +200 and skips the
// last-media-wins rewrite, so it outranks consumer overrides and overlaps its
// siblings.

export const canHover = '@media (hover: hover) and (pointer: fine)'

const gateHint = `'${canHover}'`

/**
 * Top-level `const name = '...'` string literals of the file, plus the names it
 * imports under `imports` (an imported key cannot be resolved here).
 */
function fileStrings(program) {
	const strings = new Map()
	strings.imports = new Set()
	for (const statement of program.body) {
		if (statement.type === 'ImportDeclaration')
			for (const specifier of statement.specifiers)
				strings.imports.add(specifier.local.name)
		const declaration =
			statement.type === 'ExportNamedDeclaration'
				? statement.declaration
				: statement
		if (
			declaration?.type !== 'VariableDeclaration' ||
			declaration.kind !== 'const'
		)
			continue
		for (const declarator of declaration.declarations) {
			const text = stringOf(declarator.init, null)
			if (declarator.id.type === 'Identifier' && text != null)
				strings.set(declarator.id.name, text)
		}
	}
	return strings
}

function stringOf(node, strings) {
	if (!node) return null
	if (node.type === 'Literal' && typeof node.value === 'string')
		return node.value
	if (node.type === 'TemplateLiteral') {
		let text = node.quasis[0].value.cooked
		for (const [index, expression] of node.expressions.entries()) {
			const part = stringOf(expression, strings)
			if (part == null) return null
			text += part + node.quasis[index + 1].value.cooked
		}
		return text
	}
	if (node.type === 'Identifier' && strings)
		return strings.get(node.name) ?? null
	return null
}

/**
 * What a property key selects: `{ text }` for a string or resolvable key, `{
 * text, when: true }` for `stylex.when.*(pseudo, marker)` (text is the pseudo),
 * `{ imported: true }` for an imported constant (`media.mobile`, or a name
 * imported on its own), `{ unresolved: true }` for any other computed key.
 */
function keyOf(property, strings) {
	if (property.type !== 'Property') return {}
	const key = property.key
	if (!property.computed) {
		if (key.type === 'Identifier') return { text: key.name }
		return { text: stringOf(key, null) }
	}
	const text = stringOf(key, strings)
	if (text != null) return { text }
	// A template with a runtime part (`@media (width < ${query})`): its static
	// parts decide; it is a hover only if they spell one.
	if (key.type === 'TemplateLiteral')
		return { text: key.quasis.map((quasi) => quasi.value.cooked).join('…') }
	if (
		key.type === 'CallExpression' &&
		key.callee.type === 'MemberExpression' &&
		key.callee.object.type === 'MemberExpression' &&
		key.callee.object.property.name === 'when'
	)
		return { text: stringOf(key.arguments[0], strings), when: true }
	if (key.type === 'MemberExpression') return { imported: true }
	if (key.type === 'Identifier' && strings?.imports?.has(key.name))
		return { imported: true }
	return { unresolved: true }
}

const isGate = (info) => info.text === canHover
const isHover = (info) => info.text?.includes(':hover') ?? false
const isActive = (info) => info.text?.includes(':active') ?? false
const isMedia = (info) =>
	!info.when && (info.text?.startsWith('@media') ?? false)

function properties(object) {
	return object?.type === 'ObjectExpression'
		? object.properties.filter((property) => property.type === 'Property')
		: []
}

/** A condition map: the object holding `default` and condition keys. */
const isConditionMap = (object, strings) =>
	properties(object).some((entry) => keyOf(entry, strings).text === 'default')

function gateIn(object, strings) {
	return properties(object).find((property) => isGate(keyOf(property, strings)))
}

function gatedByAncestor(node, strings) {
	for (let current = node.parent; current; current = current.parent) {
		if (current.type === 'Property' && isGate(keyOf(current, strings)))
			return true
		if (current.type !== 'Property' && current.type !== 'ObjectExpression')
			return false
	}
	return false
}

function containsKey(object, test, strings) {
	return properties(object).some(
		(property) =>
			test(keyOf(property, strings)) ||
			containsKey(property.value, test, strings),
	)
}

const gatedHover = {
	meta: {
		type: 'problem',
		docs: { description: 'Hover styles apply only where a pointer can hover.' },
		messages: {
			ungated: `Gate this hover on ${gateHint}: \`{ default: null, [canHover]: value }\`, or move it into one gated branch. A tap leaves :hover matching on touch screens.`,
			touchDefault:
				'The default of a gated hover must be null: touch would otherwise keep this value while hovered.',
			unresolved:
				'This computed condition cannot be resolved, so it may be an ungated hover: write it as a literal, a same-file `const`, or `stylex.when.*()`.',
		},
	},
	create(context) {
		let strings = new Map()
		return {
			Program(program) {
				strings = fileStrings(program)
			},
			Property(property) {
				const info = keyOf(property, strings)
				if (info.unresolved && isConditionMap(property.parent, strings))
					return context.report({ node: property.key, messageId: 'unresolved' })
				if (!isHover(info) || gatedByAncestor(property, strings)) return
				const gate = gateIn(property.value, strings)
				if (!gate)
					return context.report({ node: property.key, messageId: 'ungated' })
				const fallback = properties(property.value).find(
					(entry) => keyOf(entry, strings).text === 'default',
				)
				if (!(
					fallback?.value.type === 'Literal' && fallback.value.value === null
				))
					context.report({ node: property.key, messageId: 'touchDefault' })
			},
		}
	},
}

const gatedPress = {
	meta: {
		type: 'problem',
		docs: { description: 'A press beside a gated hover is gated too.' },
		messages: {
			ungated: `Gate this press as well (\`{ default: value, [canHover]: value }\`): a gated :hover ranks above a bare :active, so the pressed state is lost under the cursor.`,
			touchPress:
				'This press exists only behind the hover gate, so touch gets no press feedback: add an ungated `:active` on the same property.',
		},
	},
	create(context) {
		let strings = new Map()
		return {
			Program(program) {
				strings = fileStrings(program)
			},
			Property(property) {
				const info = keyOf(property, strings)
				if (!isActive(info) || !gatedByAncestor(property, strings)) return
				// The property's condition map: the parent of the outermost gate or
				// hover key above this press.
				let map = null
				for (let current = property.parent; current; current = current.parent) {
					if (current.type === 'Property') {
						const above = keyOf(current, strings)
						if (isGate(above) || isHover(above)) map = current.parent
					} else if (current.type !== 'ObjectExpression') break
				}
				const touchPress = properties(map).some((entry) => {
					const outer = keyOf(entry, strings)
					return isActive(outer) && !isHover(outer)
				})
				if (!touchPress)
					context.report({ node: property.key, messageId: 'touchPress' })
			},
			ObjectExpression(object) {
				if (gatedByAncestor(object, strings)) return
				const entries = properties(object)
				const branches = entries.filter((entry) =>
					isGate(keyOf(entry, strings)),
				)
				const hasGatedHover =
					entries.some(
						(entry) =>
							isHover(keyOf(entry, strings)) && gateIn(entry.value, strings),
					) ||
					branches.some((branch) => containsKey(branch.value, isHover, strings))
				if (!hasGatedHover) return
				for (const entry of entries) {
					const info = keyOf(entry, strings)
					if (!isActive(info) || isHover(info) || gateIn(entry.value, strings))
						continue
					// The press is gated if a `[canHover]` branch, or the gated value of a
					// `:hover` key (where it compiles to `:active:hover`), repeats it.
					const gatedValues = [
						...branches.map((branch) => branch.value),
						...entries
							.filter((entry) => isHover(keyOf(entry, strings)))
							.map((entry) => gateIn(entry.value, strings)?.value),
					]
					const inBranch = gatedValues.some((value) =>
						properties(value).some(
							(inner) => keyOf(inner, strings).text === info.text,
						),
					)
					if (!inBranch)
						context.report({ node: entry.key, messageId: 'ungated' })
				}
			},
		}
	},
}

const mediaSiblings = {
	meta: {
		type: 'problem',
		docs: {
			description:
				'Sibling media keys of one property do not cancel each other.',
		},
		messages: {
			sibling:
				'StyleX rewrites `{{ query }}` to exclude the hover gate written after it, so it stops applying on hover devices: repeat it inside the gated branch.',
			mixed:
				'An imported media constant compiles to a var(--hash) placeholder ranked +3000, not @media +200, and skips the last-media-wins rewrite: do not mix it with literal @media keys on one property.',
		},
	},
	create(context) {
		let strings = new Map()
		return {
			Program(program) {
				strings = fileStrings(program)
			},
			ObjectExpression(object) {
				const entries = properties(object).map((entry) => [
					entry,
					keyOf(entry, strings),
				])
				const literal = entries.filter(([, info]) => isMedia(info))
				const imported = entries.find(([, info]) => info.imported)
				if (imported && literal.length > 0)
					context.report({ node: imported[0].key, messageId: 'mixed' })
				const gateAt = literal.findIndex(([, info]) => isGate(info))
				if (gateAt < 0) return
				const inside = new Set(
					properties(literal[gateAt][0].value).map(
						(entry) => keyOf(entry, strings).text,
					),
				)
				// Only a query written before the gate is rewritten to exclude it; one
				// written after it is a deliberate override of the gate.
				for (const [entry, info] of literal.slice(0, gateAt))
					if (!inside.has(info.text))
						context.report({
							node: entry.key,
							messageId: 'sibling',
							data: { query: info.text },
						})
			},
		}
	},
}

const outlineKeys = new Set(['outline', 'outlineStyle', 'outlineWidth'])
const isFocus = (info) => /focus|data-focus/.test(info.text ?? '')
const isRemoval = (value) =>
	value.type === 'Literal' &&
	(value.value === 'none' || value.value === 0 || value.value === null)

/** A focus condition whose value draws something (not `none`, `0` or `null`). */
function hasFocusStyle(object, strings) {
	return properties(object).some((property) => {
		if (isFocus(keyOf(property, strings)) && !isRemoval(property.value))
			return true
		return hasFocusStyle(property.value, strings)
	})
}

function removesOutline(value) {
	if (value.type === 'Literal')
		return value.value === 'none' || value.value === 0
	if (value.type === 'ObjectExpression')
		return value.properties.some(
			(entry) =>
				entry.type === 'Property' &&
				!entry.computed &&
				(entry.key.name ?? entry.key.value) === 'default' &&
				removesOutline(entry.value),
		)
	return false
}

const passThrough = new Set([
	'ObjectExpression',
	'ArrowFunctionExpression',
	'ParenthesizedExpression',
])

/**
 * The style object a property belongs to: the value of the outermost object
 * literal entry, or the object a dynamic namespace (`(x) => ({ ... })`)
 * returns.
 */
function namespaceOf(node) {
	let namespace = null
	for (let current = node.parent; current; current = current.parent) {
		if (
			current.type === 'Property' &&
			current.parent?.type === 'ObjectExpression'
		)
			namespace = current
		else if (!passThrough.has(current.type)) break
	}
	if (!namespace) return null
	let value = namespace.value
	while (value?.type === 'ArrowFunctionExpression') value = value.body
	while (value?.type === 'ParenthesizedExpression') value = value.expression
	return value
}

const focusOutline = {
	meta: {
		type: 'problem',
		docs: {
			description: 'A removed focus outline is replaced on focus-visible.',
		},
		messages: {
			missing:
				'This style removes the outline with no focus style in the same namespace: add a `:focus-visible` replacement, or disable with the reason naming where the ring is drawn.',
		},
	},
	create(context) {
		let strings = new Map()
		return {
			Program(program) {
				strings = fileStrings(program)
			},
			Property(property) {
				const info = keyOf(property, strings)
				if (!outlineKeys.has(info.text) || !removesOutline(property.value))
					return
				const namespace = namespaceOf(property)
				if (!namespace || hasFocusStyle(namespace, strings)) return
				context.report({ node: property.key, messageId: 'missing' })
			},
		}
	},
}

const compiled = /\bstylex\.(attrs|props)\(/
const hostKeys = new Set(['class', 'className', 'style'])
const squash = (text) => text.replace(/\s+/g, '')

// `@stylexjs/no-conflicting-props` only sees a direct `stylex.props()` spread
// and `className`; Solid spreads `stylex.attrs()` (often inside mergeProps)
// and takes `class`. Whichever comes last wins, so a class written before the
// last StyleX spread is silently dropped, and one after it must read back that
// spread's own compiled class (`[sx.class, extra]`).
const noConflictingAttrs = {
	meta: {
		type: 'problem',
		docs: {
			description:
				'No class or style beside a StyleX spread, except a class that merges the compiled one.',
		},
		messages: {
			dropped:
				'`{{ name }}` before the StyleX spread is overwritten by it: move it after the spread and merge the compiled class (`[sx.class, extra]`).',
			replaces:
				"`{{ name }}` after the StyleX spread does not read back that spread's compiled class, so it replaces it: merge it (`[sx.class, extra]`).",
			style:
				'A runtime value belongs in a dynamic style (`stylex.create({ x: (v) => ({ ... }) })`), not a `style` prop beside the StyleX spread.',
		},
	},
	create(context) {
		const source = context.sourceCode ?? context.getSourceCode()
		// Names bound to a compiled result: `const sx = stylex.attrs(...)` or an
		// accessor `const attrs = () => stylex.attrs(...)`.
		const bound = new Set()
		// Every `const name = init` of the file, so a class held in a variable
		// (`const className = [sx.className, extra].join(' ')`) is read through.
		const inits = new Map()
		const isCompiled = (node) => {
			if (compiled.test(source.getText(node))) return true
			if (node.type === 'Identifier') return bound.has(node.name)
			return (
				node.type === 'CallExpression' &&
				node.callee.type === 'Identifier' &&
				bound.has(node.callee.name)
			)
		}
		// What a class must contain to merge this spread's compiled result: the
		// spread itself, read back (`sx.class`) or passed on (`classes(sx, …)`).
		const readBack = (node) => {
			if (node.type === 'Identifier' || node.type === 'CallExpression')
				return [squash(source.getText(node))]
			// mergeProps(…, stylex.attrs(…)) and the like: any compiled read-back.
			return null
		}
		return {
			VariableDeclarator(declarator) {
				if (declarator.id.type === 'Identifier' && declarator.init)
					inits.set(declarator.id.name, squash(source.getText(declarator.init)))
				if (
					declarator.id.type === 'Identifier' &&
					declarator.init &&
					compiled.test(source.getText(declarator.init))
				)
					bound.add(declarator.id.name)
			},
			JSXOpeningElement(element) {
				let spread = -1
				element.attributes.forEach((attribute, index) => {
					if (
						attribute.type === 'JSXSpreadAttribute' &&
						isCompiled(attribute.argument)
					)
						spread = index
				})
				if (spread < 0) return
				const tokens = readBack(element.attributes[spread].argument)
				element.attributes.forEach((attribute, index) => {
					if (attribute.type !== 'JSXAttribute') return
					const name = attribute.name.name
					if (!hostKeys.has(name)) return
					if (name === 'style')
						return context.report({ node: attribute, messageId: 'style' })
					if (index < spread)
						return context.report({
							node: attribute,
							messageId: 'dropped',
							data: { name },
						})
					let value = squash(
						attribute.value ? source.getText(attribute.value) : '',
					)
					const held = /^\{([\w$]+)\}$/.exec(value)?.[1]
					if (held && inits.has(held)) value = inits.get(held)
					const merges = tokens
						? tokens.some((token) => value.includes(token))
						: /stylex\.(attrs|props)\(.*\)\.class/.test(value) ||
							[...bound].some(
								(name) =>
									value.includes(`${name}.class`) ||
									value.includes(`${name}().class`),
							)
					if (!merges)
						context.report({
							node: attribute,
							messageId: 'replaces',
							data: { name },
						})
				})
			},
		}
	},
}

// Calls the StyleX compiler evaluates away: their arguments may read imported
// vars, nothing else at module level may.
const stylexCompiled = new Set([
	'create',
	'defineVars',
	'defineConsts',
	'createTheme',
	'defineMarker',
	'keyframes',
	'viewTransitionClass',
	'positionTry',
])
const typeKeys = new Set([
	'typeAnnotation',
	'typeArguments',
	'typeParameters',
	'returnType',
])

/** A call `stylex.create(...)` / `create(...)` of the compiled StyleX API. */
function isCompiledCall(node, stylexNames) {
	if (node.type !== 'CallExpression') return false
	const callee = node.callee
	if (callee.type === 'MemberExpression')
		return (
			callee.object.type === 'Identifier' &&
			stylexNames.namespaces.has(callee.object.name) &&
			!callee.computed &&
			stylexCompiled.has(callee.property.name)
		)
	return (
		callee.type === 'Identifier' &&
		stylexCompiled.has(stylexNames.named.get(callee.name))
	)
}

/** Names a binding pattern declares (`a`, `{ a, b: [c] }`, `...rest`). */
function boundNames(pattern, names = []) {
	if (!pattern) return names
	if (pattern.type === 'Identifier') names.push(pattern.name)
	else if (pattern.type === 'ObjectPattern')
		for (const property of pattern.properties)
			boundNames(
				property.type === 'RestElement' ? property.argument : property.value,
				names,
			)
	else if (pattern.type === 'ArrayPattern')
		for (const element of pattern.elements) boundNames(element, names)
	else if (pattern.type === 'RestElement') boundNames(pattern.argument, names)
	else if (pattern.type === 'AssignmentPattern') boundNames(pattern.left, names)
	return names
}

/**
 * The top-level declarators whose value exists only for the StyleX compiler:
 * not exported, and every reference to them sits in a compiled call or in
 * another such declarator's value. The compiler inlines those values into the
 * create call and leaves the declarations behind; anything else (a theme bundle
 * spread into `stylex.props`, a value a component reads) is runtime data.
 */
function compilerOnlyDeclarators(program, stylexNames) {
	const declarators = []
	const exported = new Set()
	for (const statement of program.body) {
		if (statement.type === 'ExportNamedDeclaration') {
			for (const specifier of statement.specifiers ?? [])
				if (specifier.local?.type === 'Identifier')
					exported.add(specifier.local.name)
			if (statement.declaration?.type === 'VariableDeclaration')
				for (const d of statement.declaration.declarations) {
					for (const name of boundNames(d.id)) exported.add(name)
					declarators.push(d)
				}
		} else if (statement.type === 'ExportDefaultDeclaration') {
			if (statement.declaration.type === 'Identifier')
				exported.add(statement.declaration.name)
		} else if (statement.type === 'VariableDeclaration')
			declarators.push(...statement.declarations)
	}
	const top = new Set(declarators)
	const bound = new Set(declarators.flatMap((d) => boundNames(d.id)))
	// name -> [{ owner: declarator | null (runtime code), compiled }]
	const refs = new Map()
	const walk = (node, owner, compiled) => {
		if (!node || typeof node.type !== 'string') return
		switch (node.type) {
			case 'Identifier':
				if (bound.has(node.name)) {
					if (!refs.has(node.name)) refs.set(node.name, [])
					refs.get(node.name).push({ owner, compiled })
				}
				return
			case 'ImportDeclaration':
			case 'ExportSpecifier':
				return
			case 'VariableDeclarator':
				walk(node.init, top.has(node) ? node : owner, compiled)
				return
			case 'MemberExpression':
				walk(node.object, owner, compiled)
				if (node.computed) walk(node.property, owner, compiled)
				return
			case 'Property':
				if (node.computed) walk(node.key, owner, compiled)
				walk(node.value, owner, compiled)
				return
		}
		if (node.type.startsWith('TS') && !('expression' in node)) return
		const inner =
			compiled ||
			(node.type === 'CallExpression' && isCompiledCall(node, stylexNames))
		for (const key of Object.keys(node)) {
			if (key === 'parent' || typeKeys.has(key)) continue
			const child = node[key]
			if (Array.isArray(child)) for (const c of child) walk(c, owner, inner)
			else if (child && typeof child === 'object') walk(child, owner, inner)
		}
	}
	for (const statement of program.body) walk(statement, null, false)
	const only = new Set(
		declarators.filter(
			(d) => d.init && !boundNames(d.id).some((name) => exported.has(name)),
		),
	)
	for (let changed = true; changed;) {
		changed = false
		for (const d of only) {
			const escapes = boundNames(d.id).some((name) =>
				(refs.get(name) ?? []).some(
					(ref) =>
						!ref.compiled &&
						(ref.owner === null || ref.owner === d || !only.has(ref.owner)),
				),
			)
			if (escapes) {
				only.delete(d)
				changed = true
			}
		}
	}
	return only
}

const noModuleVarRead = {
	meta: {
		type: 'problem',
		docs: {
			description:
				'A module-level declaration that only feeds the StyleX compiler does not read an imported var.',
		},
		messages: {
			moduleRead:
				'`{{ name }}` is read in a module-level declaration that only feeds `stylex.create`/`defineVars`: the compiler inlines the value but leaves the declaration in the output, and bundlers keep it (a property read counts as a side effect), which pulls the whole vars module into the runtime JS. Inline it in the `stylex.create` call, or make the declaration a function (`const ring = () => ...`) called inside the create call.',
		},
	},
	create(context) {
		const stylexNames = { namespaces: new Set(), named: new Map() }
		// Local names bound by imports other than StyleX's own and type-only ones.
		const imported = new Set()
		const scan = (node) => {
			if (!node || typeof node.type !== 'string') return
			switch (node.type) {
				case 'ArrowFunctionExpression':
				case 'FunctionExpression':
				case 'FunctionDeclaration':
				case 'ClassDeclaration':
				case 'ClassExpression':
					return
				case 'CallExpression':
					if (isCompiledCall(node, stylexNames)) return
					break
				case 'Identifier':
					if (imported.has(node.name))
						context.report({
							node,
							messageId: 'moduleRead',
							data: { name: node.name },
						})
					return
				case 'MemberExpression':
					scan(node.object)
					if (node.computed) scan(node.property)
					return
				case 'Property':
					if (node.computed) scan(node.key)
					// A bare binding as a value is aggregation (`{ light: [theme] }`).
					if (node.value.type !== 'Identifier') scan(node.value)
					return
				case 'ArrayExpression':
					// Theme bundles (`[colors, ...status]`) collect bindings that must exist
					// at runtime; naming one reads nothing from it.
					for (const element of node.elements)
						if (
							element?.type !== 'Identifier' &&
							!(
								element?.type === 'SpreadElement' &&
								element.argument.type === 'Identifier'
							)
						)
							scan(element)
					return
				case 'TSAsExpression':
				case 'TSSatisfiesExpression':
				case 'TSNonNullExpression':
				case 'TSTypeAssertion':
					scan(node.expression)
					return
			}
			if (node.type.startsWith('TS')) return
			for (const key of Object.keys(node)) {
				if (key === 'parent' || typeKeys.has(key)) continue
				const child = node[key]
				if (Array.isArray(child)) child.forEach(scan)
				else if (child && typeof child === 'object') scan(child)
			}
		}
		return {
			Program(program) {
				for (const statement of program.body) {
					if (
						statement.type !== 'ImportDeclaration' ||
						statement.importKind === 'type'
					)
						continue
					const isStylex = statement.source.value === '@stylexjs/stylex'
					for (const specifier of statement.specifiers) {
						if (specifier.importKind === 'type') continue
						const local = specifier.local.name
						if (!isStylex) imported.add(local)
						else if (specifier.type === 'ImportSpecifier')
							stylexNames.named.set(local, specifier.imported.name)
						else stylexNames.namespaces.add(local)
					}
				}
				// A StyleX module: named `*.stylex.*`, or a script that declares
				// styles at top level (component files keep module state of their own).
				const declares = (statement) => {
					const node =
						statement.type === 'ExportNamedDeclaration'
							? statement.declaration
							: statement
					return (
						node?.type === 'VariableDeclaration' &&
						node.declarations.some(
							(d) =>
								d.init?.type === 'CallExpression' &&
								isCompiledCall(d.init, stylexNames),
						)
					)
				}
				const filename = context.filename ?? ''
				if (!(
					/\.stylex\.[cm]?[jt]s$/.test(filename) ||
					(/\.[cm]?[jt]s$/.test(filename) && program.body.some(declares))
				))
					return
				for (const declarator of compilerOnlyDeclarators(program, stylexNames))
					scan(declarator.init)
			},
		}
	},
}

// `stylex.props()` returns React's `{ className, style }`. Spread on a Solid
// element (or a Glaze part), `className` is written as a plain attribute, so
// the class never applies and the type checker accepts it. Solid takes
// `stylex.attrs()` or `toSolid(stylex.props())` (`@celados/glaze/stylex/compose`).
const noRawPropsSpread = {
	meta: {
		type: 'problem',
		docs: {
			description:
				'No JSX spread of a raw `stylex.props()`: Solid needs `class`, not `className`.',
		},
		messages: {
			raw: 'A raw `stylex.props()` spread writes `className` as a plain attribute in Solid and the class never applies: spread `toSolid(stylex.props(...))` (`@celados/glaze/stylex/compose`) or `stylex.attrs(...)`.',
		},
	},
	create(context) {
		// The local names of `@stylexjs/stylex` (a namespace) and of its `props`.
		const namespaces = new Set()
		const props = new Set()
		return {
			ImportDeclaration(node) {
				if (node.source.value !== '@stylexjs/stylex') return
				for (const specifier of node.specifiers) {
					if (specifier.type !== 'ImportSpecifier')
						namespaces.add(specifier.local.name)
					else if (
						(specifier.imported.name ?? specifier.imported.value) === 'props'
					)
						props.add(specifier.local.name)
				}
			},
			JSXSpreadAttribute(node) {
				let call = node.argument
				while (
					call?.type === 'ParenthesizedExpression' ||
					call?.type === 'TSAsExpression' ||
					call?.type === 'TSNonNullExpression'
				)
					call = call.expression
				if (call?.type !== 'CallExpression') return
				const callee = call.callee
				const raw =
					(callee.type === 'MemberExpression' &&
						!callee.computed &&
						callee.object.type === 'Identifier' &&
						(namespaces.has(callee.object.name) ||
							(!namespaces.size && callee.object.name === 'stylex')) &&
						callee.property.name === 'props') ||
					(callee.type === 'Identifier' && props.has(callee.name))
				if (raw) context.report({ node, messageId: 'raw' })
			},
		}
	},
}

// A rule added here also joins `GlazeStylexRule` in stylex-interaction.d.ts.
const rules = {
	'gated-hover': gatedHover,
	'gated-press': gatedPress,
	'media-siblings': mediaSiblings,
	'focus-outline': focusOutline,
	'no-conflicting-attrs': noConflictingAttrs,
	'no-module-var-read': noModuleVarRead,
	'no-raw-props-spread': noRawPropsSpread,
}

/**
 * Every rule of the plugin at `error`, keyed `glaze-stylex/<rule>`: spread it
 * into the `rules` of an Oxlint config (Oxlint cannot extend a plugin's
 * config), or use `configs.recommended` in an ESLint flat config. A rule added
 * in a release is in here, so upgrading the package turns it on.
 */
export const recommendedRules = Object.fromEntries(
	Object.keys(rules).map((name) => [`glaze-stylex/${name}`, 'error']),
)

/**
 * Glaze's preset for `@celados/harness` 0.2: `harness(..., glaze({ files }))`
 * loads this plugin and turns `recommendedRules` on for `files` (minus
 * `exclude`). A plain harness `Contribution`, so this module stays free of
 * imports.
 */
export function glaze({ files, exclude } = {}) {
	if (!Array.isArray(files) || files.length === 0)
		throw new TypeError('glaze({ files }): files must name at least one glob')
	return {
		name: 'glaze',
		jsPlugins: ['@celados/glaze/lint'],
		overrides: [
			{
				files,
				...(exclude?.length ? { excludeFiles: exclude } : {}),
				rules: { ...recommendedRules },
			},
		],
	}
}

const plugin = {
	meta: { name: 'glaze-stylex' },
	rules,
	configs: {},
}

// ESLint flat config: `plugins` carries the plugin itself, so
// `import glaze from '@celados/glaze/lint'; export default [glaze.configs.recommended]`
// is the whole setup.
plugin.configs.recommended = {
	name: 'glaze-stylex/recommended',
	plugins: { 'glaze-stylex': plugin },
	rules: recommendedRules,
}

export default plugin
