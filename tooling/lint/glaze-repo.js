// Lint rules Glaze runs on its own source only (vite.config.ts), never
// published: `@celados/glaze/lint` is src/lint/stylex-interaction.js.

function properties(object) {
	return object?.type === 'ObjectExpression'
		? object.properties.filter((property) => property.type === 'Property')
		: []
}

// FF's type roles are a size and its line height together (type-scale.ts); a
// style that sets `fontSize` from the `size` roles and no `lineHeight` takes
// the root's preflight ratio instead (13px on a 1.5 line is 19.5px, FF's body
// is 13/20). The pair holds in the default state (a line height set only
// under `:hover` leaves the resting text on 1.5), and a line height from the
// `size` roles is the one declared for that size below. A line height that is
// not a `size` role (`1` for a keycap, a literal) is an explicit choice.

/** Each `size` font role and the `size` line roles it pairs with. */
const typePairs = {
	display: ['displayLine'],
	heading: ['headingLine'],
	title: ['titleLine'],
	// The command field: FF's subtitle size on a 24px line box.
	subtitle: ['subtitleLine', 'commandInputLeading'],
	body: ['bodyLine'],
	text: ['bodyLine'],
	caption: ['captionLine'],
	footnote: ['footnoteLine'],
	micro: ['microLine'],
	composerText: ['composerLeading'],
}

/** A property's key as written: `fontSize`, `'fontSize'` or `['fontSize']`. */
function keyName(property) {
	const key = property.key
	if (!property.computed && key.type === 'Identifier') return key.name
	if (key.type === 'Literal' && typeof key.value === 'string') return key.value
	return undefined
}
/** The `size` role a value reads (`size.text` → `text`), if it is one. */
function sizeRole(node) {
	return node?.type === 'MemberExpression' &&
		!node.computed &&
		node.object.type === 'Identifier' &&
		node.object.name === 'size' &&
		node.property.type === 'Identifier'
		? node.property.name
		: undefined
}
const isNull = (node) => node?.type === 'Literal' && node.value === null
/** The value in a condition map's `default` (the value itself when plain). */
function atDefault(value) {
	if (value?.type !== 'ObjectExpression') return value
	const entry = properties(value).find((p) => keyName(p) === 'default')
	return entry ? atDefault(entry.value) : undefined
}
/** The value under one condition key of a map, else its default. */
function atCondition(value, source, key) {
	if (value?.type !== 'ObjectExpression') return value
	const entry = properties(value).find((p) => conditionKey(p, source) === key)
	return entry ? atDefault(entry.value) : atDefault(value)
}
const conditionKey = (property, source) =>
	keyName(property) ?? source.getText(property.key)
function readsSizeRole(value) {
	if (sizeRole(value)) return true
	return properties(value).some((entry) => readsSizeRole(entry.value))
}
const typePair = {
	meta: {
		type: 'problem',
		docs: {
			description:
				'A `fontSize` from the `size` roles comes with its paired `lineHeight`, in the default state.',
		},
		messages: {
			missing:
				"`fontSize: size.<role>` with no `lineHeight` in the same style inherits the root's 1.5: add the paired `size.<role>Line` (`size.text` and `size.body` pair with `size.bodyLine`).",
			noDefault:
				"`lineHeight` has no default value: the resting text takes the root's 1.5. Set its `default` (the state conditions may change it).",
			mismatch:
				'`size.{{size}}` pairs with {{expected}}, not `size.{{line}}` (tooling/lint/glaze-repo.js `typePairs`).',
			unknown:
				'`size.{{size}}` has no declared line height: add it to `typePairs` in tooling/lint/glaze-repo.js.',
		},
	},
	create(context) {
		const source = context.sourceCode ?? context.getSourceCode()
		const check = (font, line, node) => {
			const size = sizeRole(font)
			if (!size) return
			const pairs = typePairs[size]
			if (!pairs) {
				context.report({ node, messageId: 'unknown', data: { size } })
				return
			}
			const lineRole = sizeRole(line)
			if (lineRole && !pairs.includes(lineRole))
				context.report({
					node,
					messageId: 'mismatch',
					data: {
						size,
						line: lineRole,
						expected: pairs.map((p) => `\`size.${p}\``).join(' or '),
					},
				})
		}
		return {
			Property(property) {
				if (keyName(property) !== 'fontSize') return
				if (!readsSizeRole(property.value)) return
				const object = property.parent
				if (object?.type !== 'ObjectExpression') return
				const line = properties(object).find(
					(entry) => keyName(entry) === 'lineHeight',
				)
				if (!line) {
					context.report({ node: property.key, messageId: 'missing' })
					return
				}
				const lineDefault = atDefault(line.value)
				if (lineDefault === undefined || isNull(lineDefault)) {
					context.report({ node: line.key, messageId: 'noDefault' })
					return
				}
				check(atDefault(property.value), lineDefault, property.key)
				for (const entry of properties(property.value)) {
					const key = conditionKey(entry, source)
					if (key === 'default') continue
					check(
						atDefault(entry.value),
						atCondition(line.value, source, key),
						entry.key,
					)
				}
			},
		}
	},
}

// Nothing Glaze renders shows the platform's scrollbar: a region that can
// overflow scrolls in Glaze's ScrollArea (FF's overlay thumb; UI SDK hides the
// viewport's native bar). An `overflow` of `auto` or `scroll`, in a StyleX
// style or an inline style object, is flagged unless the same object hides the
// bar (`scrollbarWidth: 'none'`, FF's `scrollbar-hide`, for a strip scrolled by
// its own controls). A surface that must stay a native scroller (an editing
// surface, as in FF) says why in a disable comment. The rendered check is
// tests/native-scrollbars.ts.
const OVERFLOW_KEYS = new Set([
	'overflow',
	'overflowX',
	'overflowY',
	'overflowBlock',
	'overflowInline',
	'overflow-x',
	'overflow-y',
	'overflow-block',
	'overflow-inline',
])
/** Every string literal of a value, through condition maps. */
function strings(value) {
	if (value?.type === 'Literal' && typeof value.value === 'string')
		return [value.value]
	if (value?.type === 'TemplateLiteral')
		return value.quasis.map((quasi) => quasi.value.cooked ?? '')
	return properties(value).flatMap((entry) => strings(entry.value))
}
const hidesBar = (object) =>
	properties(object).some(
		(entry) =>
			['scrollbarWidth', 'scrollbar-width'].includes(keyName(entry)) &&
			strings(entry.value).every((value) => value === 'none'),
	)
const nativeScroll = {
	meta: {
		type: 'problem',
		docs: {
			description:
				'A scrolling region uses Glaze’s ScrollArea, not the native scrollbar.',
		},
		messages: {
			native:
				"`{{key}}: '{{value}}'` shows the platform's scrollbar: scroll in Glaze's ScrollArea (`@celados/glaze/scroll-area`, FF's overlay thumb), or hide the bar with `scrollbarWidth: 'none'` beside it when the region scrolls by its own controls (AGENTS.md, Standing rules).",
		},
	},
	create(context) {
		return {
			Property(property) {
				const key = keyName(property)
				if (!OVERFLOW_KEYS.has(key)) return
				const value = strings(property.value).find((text) =>
					/\b(auto|scroll)\b/.test(text),
				)
				if (!value) return
				if (hidesBar(property.parent)) return
				context.report({
					node: property,
					messageId: 'native',
					data: { key, value },
				})
			},
		}
	},
}

// Capturing a computed style or bounding box right after `expect.poll(...).not`
// reads whichever intermediate frame first differed from the resting value;
// once the CSS transition or spring finishes, any later comparison against that
// captured const fails. Wait for the element to settle (`settle(target)` from
// tests/storybook/story.ts) before reading the value into a variable.
const IGNORE_READERS = new Set([
	'expect',
	'Number',
	'Math',
	'Promise',
	'Object',
	'Array',
	'Boolean',
	'String',
	'Set',
	'Map',
	'parseFloat',
	'parseInt',
	'settle',
	'settleAll',
	'waitSettled',
])
const ACTION_METHODS = new Set([
	'click',
	'dblclick',
	'hover',
	'focus',
	'blur',
	'press',
	'fill',
	'type',
	'tap',
	'check',
	'uncheck',
	'selectOption',
	'dispatchEvent',
	'goto',
	'move',
	'down',
	'up',
])
const ACTION_CALLS = new Set(['open', 'openStory', 'switchStory'])

function walkAst(node, visit, skipFunctions = false) {
	if (!node || typeof node !== 'object') return
	if (
		skipFunctions &&
		(node.type === 'ArrowFunctionExpression' ||
			node.type === 'FunctionExpression' ||
			node.type === 'FunctionDeclaration')
	)
		return
	if (visit(node) === false) return
	for (const key of Object.keys(node)) {
		if (
			key === 'parent' ||
			key === 'start' ||
			key === 'end' ||
			key === 'loc' ||
			key === 'range'
		)
			continue
		const value = node[key]
		if (Array.isArray(value))
			value.forEach((item) => walkAst(item, visit, skipFunctions))
		else if (value && typeof value === 'object' && value.type)
			walkAst(value, visit, skipFunctions)
	}
}

const norm = (source, node) => source.getText(node).replace(/\s+/g, '')

function containsCall(node, name) {
	let found = false
	walkAst(node, (current) => {
		if (
			current.type === 'CallExpression' &&
			current.callee.type === 'Identifier' &&
			current.callee.name === name
		) {
			found = true
			return false
		}
	})
	return found
}

/** Reader keys (`call:fn:arg0`, `computedStyle:recv`, `geometry:recv`) read inside `node`. */
function readerKeys(node, source, skipFunctions) {
	const keys = new Set()
	walkAst(
		node,
		(current) => {
			if (current.type !== 'CallExpression') return
			const { callee } = current
			if (callee.type === 'MemberExpression' && !callee.computed) {
				const prop = callee.property.name
				const recv = norm(source, callee.object)
				if (prop === 'boundingBox') {
					keys.add(`geometry:${recv}`)
					return
				}
				if (prop === 'evaluate' && current.arguments[0]) {
					if (containsCall(current.arguments[0], 'getComputedStyle'))
						keys.add(`computedStyle:${recv}`)
					if (containsCall(current.arguments[0], 'getBoundingClientRect'))
						keys.add(`geometry:${recv}`)
					return false
				}
			}
			if (callee.type === 'Identifier' && !IGNORE_READERS.has(callee.name)) {
				const arg0 = current.arguments[0]
					? norm(source, current.arguments[0])
					: ''
				keys.add(`call:${callee.name}:${arg0}`)
			}
		},
		skipFunctions,
	)
	return keys
}

function unwrapPoll(statement) {
	if (statement.type !== 'ExpressionStatement') return undefined
	let expr = statement.expression
	if (expr.type === 'AwaitExpression') expr = expr.argument
	if (expr.type !== 'CallExpression') return undefined
	const callee = expr.callee
	if (callee.type !== 'MemberExpression') return undefined
	let target = callee.object
	let negated = false
	if (
		target.type === 'MemberExpression' &&
		!target.computed &&
		target.property.name === 'not'
	) {
		negated = true
		target = target.object
	}
	if (
		target.type === 'CallExpression' &&
		target.callee.type === 'MemberExpression' &&
		!target.callee.computed &&
		target.callee.object.type === 'Identifier' &&
		target.callee.object.name === 'expect' &&
		target.callee.property.name === 'poll'
	) {
		return { negated, callback: target.arguments[0] }
	}
	return undefined
}

function hasSettleOrAction(statement) {
	let clears = false
	walkAst(
		statement,
		(node) => {
			if (node.type !== 'CallExpression') return
			const { callee } = node
			if (callee.type === 'Identifier') {
				if (
					/^settle/i.test(callee.name) ||
					callee.name === 'waitSettled' ||
					ACTION_CALLS.has(callee.name)
				) {
					clears = true
					return false
				}
			}
			if (callee.type === 'MemberExpression' && !callee.computed) {
				if (
					callee.property.name === 'getAnimations' ||
					ACTION_METHODS.has(callee.property.name)
				) {
					clears = true
					return false
				}
			}
		},
		true,
	)
	return clears
}

function hasAwait(node) {
	let found = false
	walkAst(
		node,
		(current) => {
			if (current.type === 'AwaitExpression') {
				found = true
				return false
			}
		},
		true,
	)
	return found
}

const noUnsettledStyleCapture = {
	meta: {
		type: 'problem',
		docs: {
			description:
				'Settle transitions and springs before capturing a computed value after a negative `expect.poll`.',
		},
		messages: {
			unsettled:
				'Capturing a computed value right after `expect.poll(...).not` can read a mid-transition frame: call `await settle(target)` from `tests/storybook/story.ts` before capturing it.',
		},
	},
	create(context) {
		const source = context.sourceCode ?? context.getSourceCode()
		return {
			BlockStatement(block) {
				const pending = new Set()
				for (const statement of block.body) {
					const poll = unwrapPoll(statement)
					if (poll?.callback) {
						const keys = readerKeys(poll.callback, source, false)
						if (poll.negated) {
							for (const key of keys) pending.add(key)
						} else {
							for (const key of keys) pending.delete(key)
						}
						continue
					}
					if (pending.size === 0) continue
					if (hasSettleOrAction(statement)) {
						pending.clear()
						continue
					}
					if (statement.type === 'VariableDeclaration') {
						for (const declarator of statement.declarations) {
							if (!declarator.init || !hasAwait(declarator.init)) continue
							const keys = readerKeys(declarator.init, source, true)
							if ([...keys].some((key) => pending.has(key))) {
								context.report({ node: declarator, messageId: 'unsettled' })
							}
						}
					}
				}
			},
		}
	},
}

export default {
	meta: { name: 'glaze-repo' },
	rules: {
		'type-pair': typePair,
		'native-scroll': nativeScroll,
		'no-unsettled-style-capture': noUnsettledStyleCapture,
	},
}
