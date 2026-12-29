#!/usr/bin/env node
import { parse } from '@babel/parser'
// Moves StyleX recipes onto the foundation tokens.
//
//   bun scripts/codemod-tokens.mjs                 # dry run over the default set, prints a summary
//   bun scripts/codemod-tokens.mjs --write         # apply
//   bun scripts/codemod-tokens.mjs --report out.json [--write] [files…]
//
// Two passes, both AST-driven (@babel/parser) and idempotent:
//
// 1. Color roles. In every module that imports `colors` from tokens.stylex, the
//    beUI roles are rewritten: roles that kept their meaning stay on `colors`,
//    `popover` moves to `layer.popover`, and the roles without a foundation
//    equivalent move to their default reading (primary → the ink
//    `colors.foreground`, secondary → `layer.popover`; beUI accent by hand),
//    reported as `review` rows: decide each by use (a selection or brand
//    highlight, a hover tint, a focus ring) before committing. `ring` resolves
//    per use (ringRole) and `controlColors.success` becomes `colors.success`.
// 2. Literals inside `stylex.create(...)` of src/styles recipes: radii, font
//    families, font sizes, elevation shadows, transition durations, curated
//    control heights and dual-mode `light-dark()` colors become tokens.
//    Exact matches keep the default look; a nearest-token mapping changes it
//    and is reported with its delta; anything that would break a design (a
//    radius equal to half the box, sub-6px hairline radii, off-scale display
//    type) is left as a local constant and reported with the reason.
//
// The report is the per-component change list: every `nearest` row is a
// deliberate visual change, every `kept` row a local constant with its reason.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { parseArgs } from 'node:util'

const { values, positionals } = parseArgs({
	options: {
		write: { type: 'boolean', default: false },
		report: { type: 'string' },
		'roles-only': { type: 'boolean', default: false },
	},
	allowPositionals: true,
})

const root = process.cwd()
const tokensPath = join(root, 'src/styles/tokens.stylex.ts')

// Modules written against the foundation tokens already (Phase 0 ports and
// the token modules themselves): `colors.accent` there is FF's neutral accent.
const foundationModules = new Set(
	[
		'src/styles/tokens.stylex.ts',
		'src/styles/themes.stylex.ts',
		'src/styles/elevation.stylex.ts',
		'src/styles/brand-roles.stylex.ts',
		'src/styles/shapes.stylex.ts',
		'src/styles/sizes.stylex.ts',
		'src/styles/theme-names.ts',
		'src/styles/button.stylex.ts',
		'src/styles/button-vars.stylex.ts',
		'src/styles/switch.stylex.ts',
		'src/styles/dropdown.stylex.ts',
		'src/motion/fluid/springs.ts',
		'src/motion/fluid/switch.ts',
		'src/motion/fluid/menu.ts',
		'src/tokens.ts',
		'verification/fluid/fixture.stylex.ts',
	].map((file) => join(root, file)),
)

// beUI role → foundation expression.
const roleMap = {
	popover: ['layer', 'popover'],
	popoverForeground: ['colors', 'foreground'],
	primary: ['colors', 'foreground', 'review'],
	primaryForeground: ['colors', 'background', 'review'],
	secondary: ['layer', 'popover', 'review'],
	secondaryForeground: ['colors', 'foreground', 'review'],
	// No `accent`: `colors.accent` is FF's neutral accent now, so a beUI brand
	// accent (`brand.accent`) is mapped by hand when its recipe is ported.
	// Resolved per use: see ringRole().
	ring: null,
}

// Fixed control heights by recipe: base form controls take the density token.
const controlHeights = {
	'combobox.stylex.ts': ['trigger', 'input', 'multiTrigger'],
	// The trigger is a round swatch; its width moved to size.control by hand.
	'color-picker.stylex.ts': ['trigger', 'channelInput'],
	'react-editable.stylex.ts': ['input', 'preview'],
	'react-pagination.stylex.ts': ['button', 'ellipsis'],
	'toggle.stylex.ts': ['root'],
	'controls.stylex.ts': ['field'],
}

// Recipes whose high-chroma literals are status semantics (approved/rejected,
// added/removed, success/error, buy/sell), not art. Elsewhere such colors are
// brand art (metallic, lime CTA, gold trophy, strength meter) and stay.
const statusFiles = new Set([
	'tool-approval.stylex.ts',
	'agents.stylex.ts',
	'agent-activity.stylex.ts',
	'animated-badge.stylex.ts',
	'animated-toast-stack.stylex.ts',
])

const radiusProps = new Set([
	'borderRadius',
	'borderTopLeftRadius',
	'borderTopRightRadius',
	'borderBottomLeftRadius',
	'borderBottomRightRadius',
	'borderStartStartRadius',
	'borderStartEndRadius',
	'borderEndStartRadius',
	'borderEndEndRadius',
])
const colorProps = new Set([
	'color',
	'background-color',
	'border-color',
	'outline-color',
	'text-decoration-color',
	'fill',
	'stroke',
	'background',
])

function defaultFiles() {
	const glob = new Bun.Glob('{src,stories,verification}/**/*.{ts,tsx}')
	return [...glob.scanSync({ cwd: root })]
		.filter(
			(file) => !file.includes('/headless/') && !file.includes('/vendor/'),
		)
		.map((file) => join(root, file))
}

function parseFile(file, source) {
	const ast = parse(source, {
		sourceType: 'module',
		errorRecovery: true,
		plugins: file.endsWith('x') ? ['typescript', 'jsx'] : ['typescript'],
	})
	// Parent links for context lookups.
	const link = (node, parent) => {
		if (!node || typeof node.type !== 'string') return
		node.parent = parent
		for (const key of Object.keys(node)) {
			if (
				key === 'parent' ||
				key === 'loc' ||
				key === 'leadingComments' ||
				key === 'trailingComments' ||
				key === 'innerComments'
			)
				continue
			const value = node[key]
			if (Array.isArray(value)) value.forEach((child) => link(child, node))
			else if (value && typeof value.type === 'string') link(value, node)
		}
	}
	link(ast.program, null)
	return ast.program
}

function children(node) {
	const out = []
	for (const key of Object.keys(node)) {
		if (key === 'parent' || key === 'loc' || key.endsWith('Comments')) continue
		const value = node[key]
		if (Array.isArray(value))
			out.push(
				...value.filter((child) => child && typeof child.type === 'string'),
			)
		else if (value && typeof value.type === 'string') out.push(value)
	}
	return out
}

const calleeText = (call) =>
	call.callee?.type === 'MemberExpression' &&
	call.callee.object.type === 'Identifier' &&
	call.callee.property.type === 'Identifier'
		? `${call.callee.object.name}.${call.callee.property.name}`
		: null

function transform(file, source) {
	const program = parseFile(file, source)
	const rel = relative(root, file)
	const base = rel.split('/').pop()
	const edits = []
	const rows = []
	const need = new Set()
	const lineOf = (node) => node.loc.start.line

	const imports = { colors: null, controlColors: null }
	for (const statement of program.body) {
		if (statement.type !== 'ImportDeclaration') continue
		const from = statement.source.value
		for (const specifier of statement.specifiers) {
			if (specifier.type !== 'ImportSpecifier') continue
			const imported = specifier.imported.name ?? specifier.imported.value
			if (/(^|\/)tokens\.stylex$/.test(from) && imported === 'colors')
				imports.colors = specifier.local.name
			if (/controls-tokens\.stylex$/.test(from) && imported === 'controlColors')
				imports.controlColors = { local: specifier.local.name }
		}
	}
	const declared = collectDeclaredNames(program)
	const alias = (name) => (declared.has(name) ? `${name}Tokens` : name)
	const token = (group, key) => {
		need.add(group)
		return `${alias(group)}.${key}`
	}
	const row = (node, data) =>
		rows.push({ file: rel, line: lineOf(node), ...data })
	const literalsEnabled = rel.startsWith('src/styles/') && !values['roles-only']

	const visit = (node) => {
		if (
			node.type === 'MemberExpression' &&
			!node.computed &&
			node.object.type === 'Identifier' &&
			node.property.type === 'Identifier'
		) {
			const isRing =
				node.property.name === 'ring' && node.object.name === imports.colors
			if (isRing) {
				const [group, key] = ringRole(node)
				edits.push([node.start, node.end, token(group, key)])
				row(node, {
					rule: 'role',
					kind: 'renamed',
					from: `${node.object.name}.ring`,
					to: `${group}.${key}`,
				})
				return
			}
			if (node.object.name === imports.colors && roleMap[node.property.name]) {
				const [group, key, review] = roleMap[node.property.name]
				edits.push([node.start, node.end, token(group, key)])
				row(node, {
					rule: 'role',
					kind: review ?? 'renamed',
					from: `colors.${node.property.name}`,
					to: `${group}.${key}`,
				})
				return
			}
			if (
				imports.controlColors &&
				node.object.name === imports.controlColors.local
			) {
				edits.push([node.start, node.end, token('colors', node.property.name)])
				row(node, {
					rule: 'role',
					kind: 'renamed',
					from: `controlColors.${node.property.name}`,
					to: `colors.${node.property.name}`,
				})
				return
			}
		}
		const isKey =
			node.parent?.type === 'ObjectProperty' && node.parent.key === node
		if (literalsEnabled && !isKey && isLiteral(node) && insideCreate(node)) {
			const replacement = literal(node)
			if (replacement) {
				edits.push([node.start, node.end, replacement])
				return
			}
		}
		for (const child of children(node)) visit(child)
	}
	visit(program)

	// beUI's `ring` doubled as the focus ring and as a strong (12%) border. In
	// a focus or highlight context it is the brand focus ring; anywhere else it
	// is FF's border, which is the same 12% foreground mix.
	function ringRole(node) {
		let cssProperty = null
		for (let current = node; current.parent; current = current.parent) {
			const parent = current.parent
			if (parent.type === 'ObjectProperty' && parent.value === current) {
				const name = propertyName(parent) ?? ''
				if (/focus|highlight/i.test(name)) return ['brand', 'focusRing']
				if (cssProperty === null && !/^(default|:|@)/.test(name))
					cssProperty = name
			}
		}
		if (/^outline/.test(cssProperty ?? '')) return ['brand', 'focusRing']
		if (cssProperty === 'boxShadow') {
			const template =
				node.parent?.type === 'TemplateLiteral' ? node.parent : null
			const text = template
				? template.quasis.map((q) => q.value.cooked).join('${}')
				: ''
			if (/inset 0 0 0 1px \$\{\}/.test(text)) return ['colors', 'border']
			return ['brand', 'focusRing']
		}
		return ['colors', 'border']
	}

	function literal(node) {
		const context = styleContext(node)
		if (!context) return null
		const { property, namespace, styleObject } = context
		const text = literalText(node)
		const record = (rule, kind, to, extra = {}) =>
			row(node, {
				rule,
				kind,
				key: namespace,
				property,
				from: text,
				to,
				...extra,
			})
		if (radiusProps.has(property)) {
			const px = pxValue(text)
			if (px === null) return null
			if (px === 0) return null
			if (px >= 999)
				return (
					record('radius', 'kept', null, { reason: 'full: already a capsule' }),
					null
				)
			const box = siblingBox(styleObject)
			if (box !== null && px * 2 >= box - 0.5)
				return (
					record('radius', 'kept', null, {
						reason: `full: radius is half the ${box}px box`,
					}),
					null
				)
			if (px < 6)
				return (
					record('radius', 'kept', null, {
						reason: 'hairline detail below the shape ladder',
					}),
					null
				)
			if (px > 28)
				return (
					record('radius', 'kept', null, {
						reason: 'art-directed radius above the shape ladder',
					}),
					null
				)
			const role8 = /button|btn|trigger|action|close|toggle/i.test(namespace)
				? 'button'
				: /input|field|textarea|search/i.test(namespace)
					? 'input'
					: 'item'
			const ladder = [
				[6, 'small'],
				[8, role8],
				[12, 'container'],
				[16, 'panel'],
				[24, 'sheet'],
			]
			const [value, role] = nearest(ladder, px, 'lower')
			record(
				'radius',
				value === px ? 'exact' : 'nearest',
				`shape.${role}`,
				value === px ? {} : { delta: value - px },
			)
			return token('shape', role)
		}
		if (property === 'fontFamily') {
			if (/Geist Mono/.test(text))
				return (record('font', 'exact', 'font.mono'), token('font', 'mono'))
			if (/^\s*Geist\b/.test(text))
				return (
					record('font', 'nearest', 'font.sans', {
						note: 'Geist → Google Sans Flex',
					}),
					token('font', 'sans')
				)
			return null
		}
		if (property === 'fontSize') {
			const px = pxValue(text)
			if (px === null) return null
			const scale = {
				28: 'display',
				20: 'heading',
				16: 'title',
				14: 'subtitle',
				13: 'body',
				12: 'caption',
				11: 'footnote',
				10: 'micro',
			}
			if (scale[px])
				return (
					record('fontSize', 'exact', `size.${scale[px]}`),
					token('size', scale[px])
				)
			return (
				record('fontSize', 'kept', null, {
					reason: 'off the type scale (display numerals, glyph-sized labels)',
				}),
				null
			)
		}
		if (property === 'boxShadow') {
			const level = elevation(text)
			if (level === null) return null
			if (level.kept)
				return (record('shadow', 'kept', null, { reason: level.kept }), null)
			record('shadow', 'nearest', `shadows.shadow${level.level}`, {
				note: `drop reach ${level.reach}px`,
			})
			return token('shadows', `shadow${level.level}`)
		}
		if (property === 'transitionDuration') {
			const ms = msValue(text)
			if (ms === null)
				return (
					record('duration', 'kept', null, {
						reason: 'multiple or computed durations',
					}),
					null
				)
			// 0ms is an explicit "no transition" (reduced motion, instant swaps).
			if (ms === 0) return null
			const props = siblingString(styleObject, 'transitionProperty')
			const colorOnly =
				props !== null &&
				props
					.split(',')
					.map((p) => p.trim())
					.every((p) => colorProps.has(p))
			// Hover/press color fades take FF's 80ms tier; slower color fades are
			// deliberate (theme swaps) and keep a duration tier.
			if (colorOnly && ms <= 160) {
				record(
					'duration',
					ms === 80 ? 'exact' : 'nearest',
					'motion.colorFade',
					ms === 80 ? {} : { delta: 80 - ms },
				)
				return token('motion', 'colorFade')
			}
			const [value, tier] = nearest(
				[
					[80, 'fastDuration'],
					[160, 'moderateDuration'],
					[240, 'slowDuration'],
				],
				ms,
				'upper',
			)
			record(
				'duration',
				value === ms ? 'exact' : 'nearest',
				`motion.${tier}`,
				value === ms ? {} : { delta: value - ms },
			)
			return token('motion', tier)
		}
		if (
			(property === 'height' || property === 'minHeight') &&
			controlHeights[base]?.includes(namespace)
		) {
			const px = pxValue(text)
			if (px === null || px < 32 || px > 44) return null
			record(
				'controlHeight',
				px === 36 ? 'exact' : 'nearest',
				'size.control',
				px === 36 ? {} : { delta: 36 - px },
			)
			return token('size', 'control')
		}
		if (/^light-dark\(/.test(text.trim())) {
			const mapped = lightDark(text)
			if (!mapped)
				return (
					record('color', 'kept', null, {
						reason: 'dual-mode art color without a semantic role',
					}),
					null
				)
			record('color', 'nearest', mapped.label)
			const expression = token('colors', mapped.role)
			return mapped.alpha === null
				? expression
				: '`color-mix(in oklab, ${' +
						expression +
						'} ' +
						mapped.alpha +
						'%, transparent)`'
		}
		if (
			statusFiles.has(base) &&
			/color|fill|stroke|background/i.test(property) &&
			!/^light-dark\(/.test(text.trim())
		) {
			const replaced = statusColors(text, (role) => token('colors', role))
			if (replaced) {
				record('color', 'nearest', replaced.label)
				return replaced.expression
			}
		}
		const fixedColor = {
			'rgb(0 0 0 / .4)': 'scrim',
			'rgb(0 0 0 / 0.4)': 'scrim',
			'rgb(0 0 0 / .45)': 'mediaScrim',
			'rgb(0 0 0 / 0.45)': 'mediaScrim',
			white: 'white',
			'#fff': 'white',
			'#ffffff': 'white',
			black: 'black',
			'#000': 'black',
			'#000000': 'black',
		}[text.trim().toLowerCase()]
		if (fixedColor && /color|fill|stroke/i.test(property)) {
			record('color', 'fixed', `fixed.${fixedColor}`, {
				note: 'deliberately theme-independent',
			})
			return token('fixed', fixedColor)
		}
		if (
			/^oklch\(15% 0 0 \/ (0)?\.06\)$/.test(text.trim()) &&
			/color/i.test(property)
		) {
			record('color', 'nearest', 'colors.border', {
				note: 'beUI light border literal',
			})
			return token('colors', 'border')
		}
		return null
	}

	function insideCreate(node) {
		for (let current = node.parent; current; current = current.parent) {
			if (current.type === 'CallExpression') {
				const callee = calleeText(current)
				if (callee === 'stylex.create') return true
				if (
					/^stylex\.(keyframes|defineVars|createTheme|defineConsts|viewTransitionClass|positionTry)$/.test(
						callee ?? '',
					)
				)
					return false
			}
		}
		return false
	}

	function styleContext(node) {
		let property = null
		let namespace = null
		let styleObject = null
		let current = node
		while (current.parent) {
			const parent = current.parent
			if (parent.type === 'ObjectProperty' && parent.value === current) {
				const name = propertyName(parent)
				const objectLiteral = parent.parent
				const call = objectLiteral.parent
				if (
					call &&
					call.type === 'CallExpression' &&
					calleeText(call) === 'stylex.create'
				) {
					namespace = name
					break
				}
				if (
					name &&
					!parent.computed &&
					!/^(default|:|@|\[)/.test(name) &&
					property === null
				) {
					property = name
					styleObject = objectLiteral
				}
			}
			current = parent
		}
		if (!property || !namespace) return null
		return { property, namespace, styleObject }
	}

	function siblingBox(object) {
		const sizes = [
			'height',
			'width',
			'minHeight',
			'blockSize',
			'inlineSize',
			'size',
		]
			.map((name) => siblingNumber(object, name))
			.filter((value) => value !== null && value > 0)
		return sizes.length ? Math.min(...sizes) : null
	}
	function sibling(object, name) {
		for (const property of object.properties ?? [])
			if (
				property.type === 'ObjectProperty' &&
				!property.computed &&
				propertyName(property) === name
			)
				return property.value
		return null
	}
	function siblingNumber(object, name) {
		const value = sibling(object, name)
		if (!value) return null
		if (value.type === 'NumericLiteral') return value.value
		if (value.type === 'StringLiteral') return pxValue(value.value)
		return null
	}
	function siblingString(object, name) {
		const value = sibling(object, name)
		if (!value) return null
		if (value.type === 'StringLiteral') return value.value
		if (value.type === 'TemplateLiteral' && value.expressions.length === 0)
			return value.quasis[0].value.cooked
		return null
	}

	let text = source
	for (const [start, end, replacement] of edits.sort((a, b) => b[0] - a[0])) {
		text = text.slice(0, start) + replacement + text.slice(end)
	}
	if (edits.length) text = addImports(text, file, need, declared, imports)
	return { text, rows }
}

function addImports(text, file, need, declared, imports) {
	const program = parseFile(file, text)
	const importsOf = (prog) =>
		prog.body.filter((statement) => statement.type === 'ImportDeclaration')
	const tokenSpecifier = (() => {
		for (const statement of importsOf(program))
			if (/(^|\/)tokens\.stylex$/.test(statement.source.value))
				return statement.source.value
		const path = relative(dirname(file), tokensPath).replace(/\.ts$/, '')
		return path.startsWith('.') ? path : `./${path}`
	})()
	const usedLocal = (name, source) => new RegExp(`\\b${name}\\.`).test(source)
	let out = text
	if (imports.controlColors && !usedLocal(imports.controlColors.local, out)) {
		out = out.replace(
			/import \{ controlColors \} from '[^']*controls-tokens\.stylex'\n/,
			'',
		)
	}
	const wanted = [...need].map((name) =>
		declared.has(name) ? `${name} as ${name}Tokens` : name,
	)
	const current = parseFile(file, out)
	const tokenImport = importsOf(current).find(
		(statement) =>
			statement.source.value === tokenSpecifier &&
			statement.specifiers.every((s) => s.type === 'ImportSpecifier'),
	)
	if (tokenImport) {
		const names = new Set(
			tokenImport.specifiers.map((s) => out.slice(s.start, s.end)),
		)
		for (const name of wanted) names.add(name)
		const colorsLocal = imports.colors ?? 'colors'
		const withoutImport =
			out.slice(0, tokenImport.start) + out.slice(tokenImport.end)
		if (names.has(colorsLocal) && !usedLocal(colorsLocal, withoutImport))
			names.delete(colorsLocal)
		const replacement = names.size
			? `import { ${[...names].sort().join(', ')} } from '${tokenSpecifier}'`
			: ''
		out =
			out.slice(0, tokenImport.start) + replacement + out.slice(tokenImport.end)
	} else if (wanted.length) {
		out = insertImport(
			out,
			file,
			`import { ${wanted.sort().join(', ')} } from '${tokenSpecifier}'`,
		)
	}
	return out
}

function insertImport(text, file, line) {
	const program = parseFile(file, text)
	const last = program.body
		.filter((statement) => statement.type === 'ImportDeclaration')
		.at(-1)
	if (!last) return `${line}\n${text}`
	return text.slice(0, last.end) + `\n${line}` + text.slice(last.end)
}

function collectDeclaredNames(program) {
	const names = new Set()
	const tokenNames = new Set([
		'shape',
		'size',
		'font',
		'motion',
		'shadows',
		'layer',
		'brand',
		'fixed',
		'colors',
	])
	const visit = (node) => {
		if (node.type === 'Identifier' && tokenNames.has(node.name)) {
			const parent = node.parent
			const isParam =
				parent && Array.isArray(parent.params) && parent.params.includes(node)
			const isDeclarator =
				parent?.type === 'VariableDeclarator' && parent.id === node
			const isPattern =
				parent?.type === 'ObjectProperty' &&
				parent.value === node &&
				parent.parent?.type === 'ObjectPattern'
			const isOtherImport =
				parent?.type === 'ImportSpecifier' &&
				parent.local === node &&
				!/(^|\/)tokens\.stylex$/.test(parent.parent.source.value)
			if (isParam || isDeclarator || isPattern || isOtherImport)
				names.add(node.name)
		}
		for (const child of children(node)) visit(child)
	}
	visit(program)
	return names
}

function isLiteral(node) {
	return (
		node.type === 'NumericLiteral' ||
		node.type === 'StringLiteral' ||
		(node.type === 'TemplateLiteral' && node.expressions.length === 0)
	)
}
function literalText(node) {
	if (node.type === 'NumericLiteral') return String(node.value)
	if (node.type === 'StringLiteral') return node.value
	return node.quasis[0].value.cooked
}
function propertyName(property) {
	const key = property.key
	if (key.type === 'Identifier') return key.name
	if (key.type === 'StringLiteral') return key.value
	if (key.type === 'NumericLiteral') return String(key.value)
	return null
}
function pxValue(text) {
	const match = /^\s*(\d+(?:\.\d+)?)(px)?\s*$/.exec(String(text))
	return match ? Number(match[1]) : null
}
function msValue(text) {
	const match = /^\s*(\d*\.?\d+)(ms|s)\s*$/.exec(String(text))
	if (!match) return null
	return match[2] === 's'
		? Math.round(Number(match[1]) * 1000)
		: Number(match[1])
}
function nearest(ladder, value, tie) {
	let best = ladder[0]
	for (const step of ladder) {
		const d = Math.abs(step[0] - value)
		const bestD = Math.abs(best[0] - value)
		if (d < bestD || (d === bestD && tie === 'upper' && step[0] > best[0]))
			best = step
	}
	return best
}

function splitLayers(text) {
	const layers = []
	let depth = 0
	let current = ''
	for (const char of text) {
		if (char === '(') depth++
		if (char === ')') depth--
		if (char === ',' && depth === 0) {
			layers.push(current.trim())
			current = ''
		} else current += char
	}
	if (current.trim()) layers.push(current.trim())
	return layers
}

// FF shadow ladder: level → reach (largest drop offset + blur).
const ladderReach = [
	[2, 2],
	[3, 6],
	[4, 12],
	[5, 24],
	[6, 48],
	[7, 96],
	[8, 192],
]
function elevation(text) {
	if (text.trim() === 'none' || text.includes('var(')) return null
	let reach = 0
	for (const layer of splitLayers(text)) {
		if (/\binset\b/.test(layer)) return { kept: 'inset highlight or ring' }
		const color =
			/(rgba?\([^)]*\)|#[0-9a-f]+|oklch\([^)]*\)|white|black)/i.exec(layer)?.[0]
		if (!color) return null
		if (!/^rgba?\(\s*0[ ,]+0[ ,]+0\b/.test(color) && color !== 'black')
			return { kept: 'colored glow or highlight, not elevation' }
		const lengths = layer
			.replace(color, '')
			.trim()
			.split(/\s+/)
			.map((part) => pxValue(part.replace(/px$/, '')) ?? Number(part))
		const [, y = 0, blur = 0, spread = 0] = lengths
		if (y === 0 && blur === 0 && spread > 0)
			return { kept: 'ring drawn with a spread shadow' }
		reach = Math.max(reach, Math.abs(y) + blur)
	}
	if (reach === 0) return null
	let best = ladderReach[0]
	for (const step of ladderReach)
		if (
			Math.abs(Math.log2(step[1]) - Math.log2(reach)) <
			Math.abs(Math.log2(best[1]) - Math.log2(reach))
		)
			best = step
	return { level: best[0], reach }
}

// Dual-mode literal → status role by hue family.
function lightDark(text) {
	const inner = text.trim().slice('light-dark('.length, -1)
	const [light] = splitLayers(inner)
	if (/color-mix/.test(light)) return null
	let hue = null
	let chroma = null
	let alpha = null
	const oklch =
		/oklch\(\s*([\d.]+)%?\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+))?/.exec(
			light,
		)
	if (oklch) {
		chroma = Number(oklch[2])
		hue = Number(oklch[3])
		if (oklch[4]) alpha = Math.round(Number(oklch[4]) * 100)
	}
	const hex = /#([0-9a-f]{6})/i.exec(light)?.[1]
	if (hex) {
		const known = { '059669': 160, e11d48: 15, d97706: 70, '2563eb': 260 }
		hue = known[hex.toLowerCase()] ?? null
		chroma = hue === null ? null : 0.2
	}
	if (chroma === null) return null
	if (chroma < 0.02)
		return alpha === null
			? { role: 'border', alpha: null, label: 'colors.border' }
			: { role: 'border', alpha: null, label: 'colors.border' }
	const role =
		hue >= 140 && hue < 190
			? 'success'
			: hue >= 220 && hue < 280
				? 'info'
				: hue >= 35 && hue < 100
					? 'warning'
					: hue < 35 || hue >= 330
						? 'destructive'
						: null
	if (!role) return null
	return {
		role,
		alpha,
		label: alpha === null ? `colors.${role}` : `colors.${role} @ ${alpha}%`,
	}
}

// Run after every helper is initialized.
const files = (
	positionals.length ? positionals.map((f) => join(root, f)) : defaultFiles()
).filter((file) => existsSync(file) && !foundationModules.has(file))

const report = []
let edited = 0

for (const file of files) {
	const source = readFileSync(file, 'utf8')
	if (!/colors|controlColors|stylex\.create/.test(source)) continue
	const result = transform(file, source)
	if (result.text !== source) {
		edited++
		if (values.write) writeFileSync(file, result.text)
	}
	report.push(...result.rows)
}

const tally = {}
for (const row of report) {
	const key = `${row.rule}:${row.kind}`
	tally[key] = (tally[key] ?? 0) + 1
}
console.log({ files: files.length, edited, write: values.write, tally })
if (values.report)
	writeFileSync(values.report, JSON.stringify(report, null, '\t'))

// Replaces status-family color literals inside a value with the status tokens;
// a literal alpha becomes a color-mix over transparent.
function statusColors(text, tokenFor) {
	const known = {
		'245 158 11': 'warning',
		'59 130 246': 'info',
		'37 99 235': 'info',
		'16 185 129': 'success',
		'244 63 94': 'destructive',
		f43f5e: 'destructive',
		'2563eb': 'info',
		'059669': 'success',
	}
	const roles = []
	const pattern =
		/oklch\(\s*([\d.]+)%?\s+([\d.]+)\s+([\d.]+)\s*(?:\/\s*([\d.]+))?\s*\)|rgba?\(\s*(\d+)[ ,]+(\d+)[ ,]+(\d+)\s*(?:\/\s*([\d.]+))?\s*\)|#([0-9a-f]{6})\b/gi
	let changed = false
	const out = text.replace(pattern, (match, l, c, h, oa, r, g, b, ra, hex) => {
		let role = null
		let alpha = null
		if (h !== undefined) {
			if (Number(c) < 0.1) return match
			const hue = Number(h)
			role =
				hue >= 140 && hue < 190
					? 'success'
					: hue >= 220 && hue < 280
						? 'info'
						: hue >= 35 && hue < 100
							? 'warning'
							: hue < 35 || hue >= 330
								? 'destructive'
								: null
			alpha = oa
		} else if (r !== undefined) {
			role = known[`${r} ${g} ${b}`] ?? null
			alpha = ra
		} else if (hex) role = known[hex.toLowerCase()] ?? null
		if (!role) return match
		changed = true
		roles.push(role)
		const ref = '${' + tokenFor(role) + '}'
		return alpha === undefined || alpha === null
			? ref
			: `color-mix(in oklab, ${ref} ${Math.round(Number(alpha) * 100)}%, transparent)`
	})
	if (!changed) return null
	const label = [...new Set(roles)].map((role) => `colors.${role}`).join(', ')
	const bare = /^\$\{([^}]+)\}$/.exec(out.trim())
	return { expression: bare ? bare[1] : '`' + out + '`', label }
}
