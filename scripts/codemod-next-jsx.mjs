// The JSX half of the downstream codemod (scripts/codemod-next.mjs): the
// component props and parts that changed shape between Glaze 0.33 (Ark) and the
// UI SDK line, rows of docs/ui-sdk-migration/downstream-renames.md
// ("Component props and parts", "Ark namespace components"). The import table
// says which names move; this pass rewrites what an element of them looks like
// where the rewrite is mechanical, and reports the element (file:line, what to
// do, the doc) where it is not. It only touches elements whose name is bound
// to a `@celados/glaze/*` import, read before the import rewrite.

const doc = 'docs/ui-sdk-migration/downstream-migration.md'
const see = (anchor) => `(${doc}#${anchor})`

// ---------------------------------------------------------------------------
// Small AST helpers.

/** Every child node of an oxc ESTree node, with the field it sits in. */
function* children(node) {
	for (const [field, value] of Object.entries(node)) {
		if (field === 'parent') continue
		if (Array.isArray(value)) {
			for (const child of value)
				if (child && typeof child.type === 'string') yield [child, field]
		} else if (value && typeof value.type === 'string') yield [value, field]
	}
}

/** Walks with the ancestor chain (nearest last). */
export function walkWithAncestors(node, visit, ancestors = []) {
	if (!node || typeof node.type !== 'string') return
	if (visit(node, ancestors) === false) return
	ancestors.push(node)
	for (const [child] of children(node))
		walkWithAncestors(child, visit, ancestors)
	ancestors.pop()
}

const isTypeNode = (node) =>
	node.type.startsWith('TS') &&
	node.type !== 'TSAsExpression' &&
	node.type !== 'TSSatisfiesExpression' &&
	node.type !== 'TSNonNullExpression' &&
	node.type !== 'TSInstantiationExpression'

const attrName = (attribute) =>
	attribute.type === 'JSXAttribute'
		? attribute.name.type === 'JSXNamespacedName'
			? `${attribute.name.namespace.name}:${attribute.name.name.name}`
			: attribute.name.name
		: null

/** The JSX element's attributes by name (spreads are left out). */
const attributes = (element) => {
	const map = new Map()
	for (const attribute of element.openingElement.attributes)
		if (attribute.type === 'JSXAttribute')
			map.set(attrName(attribute), attribute)
	return map
}

const isLiteral = (value) =>
	value?.type === 'Literal' || value?.type === 'StringLiteral'

/**
 * An attribute value that is always a non-empty string: `"…"`, `{"…"}`, or a
 * template literal with text of its own. Testing it is always true.
 */
const alwaysText = (value) => {
	if (isLiteral(value)) return true
	let expression =
		value?.type === 'JSXExpressionContainer' ? value.expression : null
	while (expression?.type === 'ParenthesizedExpression')
		expression = expression.expression
	if (isLiteral(expression))
		return typeof expression.value === 'string' && expression.value !== ''
	if (expression?.type === 'TemplateLiteral')
		return expression.quasis.some(
			(quasi) => (quasi.value.cooked ?? quasi.value.raw) !== '',
		)
	return false
}

/** `undefined`, `null` or `false`: a fallback that adds nothing to a test. */
const nothing = (node) =>
	(node?.type === 'Identifier' && node.name === 'undefined') ||
	(isLiteralNode(node) && (node.value === null || node.value === false))
const isLiteralNode = (node) =>
	/^(Literal|NullLiteral|BooleanLiteral)$/.test(node?.type ?? '')

/**
 * The expression a truth test reads: `(x || undefined)` (or `?? undefined`,
 * `|| null`, `|| false`) tests as `x`.
 */
const tested = (node) => {
	while (node?.type === 'ParenthesizedExpression') node = node.expression
	if (
		node?.type === 'LogicalExpression' &&
		(node.operator === '||' || node.operator === '??') &&
		nothing(node.right)
	)
		return tested(node.left)
	return node
}

/** A child that is only whitespace text. */
const blank = (child) => child.type === 'JSXText' && child.value.trim() === ''

const meaningful = (element) => element.children.filter((c) => !blank(c))

// ---------------------------------------------------------------------------
// The pass.

/**
 * Runs the JSX rules over a parsed program.
 *
 * @param {object} ctx
 * @param {object} ctx.program the parsed program
 * @param {string} ctx.code the source
 * @param {Map<string, {module: string, imported: string}>} ctx.bindings
 *   local name -> its old Glaze import
 * @param {Map} ctx.namespaces old module -> namespace -> member -> rule
 * @param {(start: number, end: number, text: string, rank?: number) => void} ctx.edit
 * @param {(start: number, build: (slice: (node: any) => string) => string, end: number) => void} ctx.replace
 *   a replacement built from the edited text of its inner nodes
 * @param {(offset: number, message: string) => void} ctx.note
 * @param {(module: string, name: string) => void} ctx.addImport
 * @param {(local: string) => void} ctx.consumed one reference of an import
 *   was rewritten away
 */
export function jsxPass(ctx) {
	const { program, code, bindings, edit, replace, note, addImport } = ctx
	const indentAt = (offset) => {
		const line = code.lastIndexOf('\n', offset - 1) + 1
		return /^[ \t]*/.exec(code.slice(line))[0]
	}
	const text = (node) => code.slice(node.start, node.end)
	/** The value's source as an expression (a string literal stays quoted). */
	const valueText = (attribute) => {
		const value = attribute.value
		if (!value) return 'true'
		if (value.type === 'JSXExpressionContainer') return text(value.expression)
		return text(value)
	}
	/** `name={value}` from an attribute's value, re-keyed. */
	const attrAs = (attribute, name) =>
		attribute.value ? `${name}=${text(attribute.value)}` : name
	const remove = (attribute) => {
		// Take the whitespace before it so the tag keeps its shape.
		let start = attribute.start
		while (start > 0 && /[ \t\n\r]/.test(code[start - 1])) start--
		edit(start, attribute.end, '')
	}
	const renameAttr = (attribute, name) =>
		edit(attribute.name.start, attribute.name.end, name, 1)
	/** Adds attributes at the end of an opening tag. */
	const appendAttrs = (element, list) => {
		if (!list.length) return
		const opening = element.openingElement
		const at = opening.selfClosing
			? code.lastIndexOf('/', opening.end - 1)
			: opening.end - 1
		let start = at
		while (/[ \t\n\r]/.test(code[start - 1])) start--
		edit(start, start, ` ${list.join(' ')}`)
	}
	const parens = (source, node) =>
		/^(Identifier|MemberExpression|CallExpression|Literal|StringLiteral)$/.test(
			node?.type,
		)
			? source
			: `(${source})`

	// Elements by the old import they are bound to.
	const bound = (nameNode) => {
		if (nameNode.type === 'JSXIdentifier')
			return bindings.get(nameNode.name) ?? null
		if (
			nameNode.type === 'JSXMemberExpression' &&
			nameNode.object.type === 'JSXIdentifier'
		) {
			const ns = bindings.get(nameNode.object.name)
			if (!ns) return null
			return {
				module: ns.module,
				imported: `${ns.imported}.${nameNode.property.name}`,
				namespace: ns.imported,
				member: nameNode.property.name,
				local: nameNode.object.name,
			}
		}
		return null
	}
	const elements = []
	const parentsOf = new Map()
	walkWithAncestors(program, (node, ancestors) => {
		if (node.type !== 'JSXElement') return
		const binding = bound(node.openingElement.name)
		const jsxAncestors = ancestors.filter((a) => a.type === 'JSXElement')
		parentsOf.set(node, jsxAncestors.slice())
		if (binding) elements.push({ node, binding })
	})
	const is = (entry, module, imported) =>
		entry.binding.module === `@celados/glaze/${module}` &&
		entry.binding.imported === imported
	const find = (module, imported) =>
		elements.filter((e) => is(e, module, imported))
	const within = (outer, entries) =>
		entries.filter(
			(e) =>
				e.node.start >= outer.start &&
				e.node.end <= outer.end &&
				e.node !== outer,
		)
	const ancestorOf = (node, module, imported) =>
		[...(parentsOf.get(node) ?? [])]
			.reverse()
			.map((a) => elements.find((e) => e.node === a))
			.find((e) => e && is(e, module, imported))
	/** The source of a local bound to the new name, imported once. */
	const use = (module, name) => {
		addImport(`@celados/glaze/${module}`, name)
		return name
	}
	/** Renames an element's tag (open and close). */
	const retag = (element, name) => {
		const opening = element.openingElement.name
		edit(opening.start, opening.end, name, 1)
		const closing = element.closingElement?.name
		if (closing) edit(closing.start, closing.end, name, 1)
		ctx.consumed(element.openingElement.name)
		ctx.consumed(closing)
	}
	const line = (node) => node.start

	// --- Popup roots: placement, focus, presence, dismissal ----------------
	const popupRoots = [
		['dialog', 'Dialog', 'DialogContent'],
		['alert-dialog', 'AlertDialog', 'AlertDialogContent'],
		['drawer', 'Drawer', null],
		['popover', 'Popover', 'PopoverContent'],
		['menu', 'Menu', 'MenuContent'],
		['select', 'Select', 'SelectContent'],
		['tooltip', 'Tooltip', 'TooltipContent'],
		['hover-card', 'HoverCard', 'HoverCardContent'],
		['combobox', 'Combobox', 'ComboboxContent'],
		['date-picker', 'DatePicker', 'DatePickerContent'],
	]
	/** Attributes moved from a popup root to its content part. */
	const toContent = new Map() // content element -> [text]
	const moveToContent = (root, content, attribute, as) => {
		if (!content) {
			note(
				line(attribute),
				`\`${attrName(attribute)}\` moved from the root to its content part as \`${as.split('=')[0]}\`; no content part found in this element: move it by hand ${see('popups')}`,
			)
			return
		}
		remove(attribute)
		if (!toContent.has(content)) toContent.set(content, [])
		toContent.get(content).push(as)
	}
	const placements = (value) => {
		const [side, align] = value.split('-')
		const out = [`side="${side}"`]
		if (align) out.push(`align="${align}"`)
		return out
	}
	for (const [module, root, contentName] of popupRoots)
		for (const entry of find(module, root)) {
			const element = entry.node
			const attrs = attributes(element)
			const content =
				module === 'drawer'
					? null
					: (() => {
							const found = within(element, find(module, contentName))
							return found.length === 1 ? found[0].node : null
						})()
			const contentLabel = contentName ?? 'DrawerContent'
			// `positioning` → side/align/sideOffset/alignOffset/anchor on content.
			const positioning = attrs.get('positioning')
			if (positioning) {
				const object = positioning.value?.expression
				const out = []
				let unknown = object?.type !== 'ObjectExpression'
				for (const property of object?.properties ?? []) {
					const key = property.key?.name ?? property.key?.value
					const value = property.value
					if (property.type !== 'Property' || property.computed) unknown = true
					else if (key === 'placement' && isLiteral(value))
						out.push(...placements(value.value))
					else if (
						key === 'placement' &&
						value.type === 'ConditionalExpression' &&
						isLiteral(value.consequent) &&
						isLiteral(value.alternate)
					) {
						// `up ? 'top-end' : 'bottom-end'` → side={up ? 'top' : 'bottom'} align="end"
						const test = text(value.test)
						const [s1, a1] = value.consequent.value.split('-')
						const [s2, a2] = value.alternate.value.split('-')
						const pick = (x, y, name) =>
							x === y
								? x
									? [`${name}="${x}"`]
									: []
								: [
										`${name}={${test} ? ${x ? `'${x}'` : 'undefined'} : ${y ? `'${y}'` : 'undefined'}}`,
									]
						out.push(...pick(s1, s2, 'side'), ...pick(a1, a2, 'align'))
					} else if (key === 'gutter') out.push(`sideOffset={${text(value)}}`)
					else if (key === 'offset' && value.type === 'ObjectExpression')
						for (const inner of value.properties) {
							const k = inner.key?.name
							if (k === 'mainAxis')
								out.push(`sideOffset={${text(inner.value)}}`)
							else if (k === 'crossAxis')
								out.push(`alignOffset={${text(inner.value)}}`)
							else unknown = true
						}
					else if (key === 'overflowPadding')
						out.push(`collisionPadding={${text(value)}}`)
					else if (key === 'getAnchorElement') {
						const call = `${parens(text(value), value)}()`
						out.push(
							`anchor={{ getBoundingClientRect: () => ${call}?.getBoundingClientRect() ?? new DOMRect() }}`,
						)
						note(
							line(positioning),
							`\`getAnchorElement\` became a rectangle anchor read on every check; check it follows the element ${see('anchors-are-read-at-render')}`,
						)
					} else unknown = true
				}
				if (unknown || (!content && module !== 'drawer'))
					note(
						line(positioning),
						`\`positioning\` is gone: \`side\`, \`align\`, \`sideOffset\`, \`alignOffset\`, \`anchor\`, \`collisionPadding\` on \`${contentLabel}\`; rewrite it by hand ${see('popups')}`,
					)
				else {
					remove(positioning)
					if (!toContent.has(content)) toContent.set(content, [])
					toContent.get(content).push(...out)
				}
			}
			// Ark focus targets → content's `initialFocus` / `finalFocus`.
			for (const [old, now] of [
				['initialFocusEl', 'initialFocus'],
				['finalFocusEl', 'finalFocus'],
			]) {
				const attribute = attrs.get(old)
				if (!attribute || module === 'drawer') continue
				moveToContent(element, content, attribute, attrAs(attribute, now))
			}
			// Presence is UI SDK's.
			for (const name of ['lazyMount', 'unmountOnExit', 'present']) {
				const attribute = attrs.get(name)
				if (attribute) remove(attribute)
			}
			// `onExitComplete` → `onOpenChangeComplete(open)` on a close.
			const exit = attrs.get('onExitComplete')
			if (exit) {
				const value = exit.value?.expression
				let body
				if (
					value &&
					(value.type === 'ArrowFunctionExpression' ||
						value.type === 'FunctionExpression') &&
					value.params.length === 0
				)
					body =
						value.body.type === 'BlockStatement'
							? text(value.body)
							: text(value.body)
				else body = `${parens(valueText(exit), value)}()`
				edit(
					exit.start,
					exit.end,
					`onOpenChangeComplete={(open) => { if (!open) ${body} }}`,
				)
			}
			// Ark's dismissal props.
			const outside = attrs.get('closeOnInteractOutside')
			const escape = attrs.get('closeOnEscape')
			if (outside && escape && valueText(outside) === valueText(escape)) {
				renameAttr(outside, 'dismissible')
				remove(escape)
			} else {
				if (outside) renameAttr(outside, 'closeOnOutsidePress')
				if (escape)
					note(
						line(escape),
						`\`closeOnEscape\` is gone: \`dismissible={false}\` refuses Escape, an outside press and the back gesture together (\`onDismissAttempt\` reports it); \`closeOnOutsidePress\` is the outside press alone ${see('popups')}`,
					)
			}
			if (module === 'select' && attrs.get('onSelect'))
				note(
					line(attrs.get('onSelect')),
					`Select \`onSelect\` is gone (it fired on re-picking the shown value): read \`onOpenChange(false, { reason: 'item-press' })\` ${see('select-onselect')}`,
				)
		}
	for (const [content, list] of toContent) appendAttrs(content, list)

	// --- Dialog -------------------------------------------------------------
	const dialogParts = [
		'Dialog',
		'DialogTrigger',
		'DialogClose',
		'DialogBackdrop',
		'DialogContent',
		'DialogTitle',
		'DialogDescription',
	]
	for (const { node: root } of find('dialog', 'Dialog')) {
		const contents = within(root, find('dialog', 'DialogContent'))
		const attrs = attributes(root)
		const modal = attrs.get('modal')
		const nonModal =
			modal && /^\{?\s*false\s*\}?$/.test(text(modal.value ?? modal))
		const alert = contents.find((c) => {
			const role = attributes(c.node).get('role')
			return role && isLiteral(role.value) && role.value.value === 'alertdialog'
		})
		const prefix = alert ? 'AlertDialog' : 'Dialog'
		if (alert) {
			// The subtree's dialog parts become AlertDialog's.
			const parts = [root, ...within(root, elements).map((e) => e.node)]
			for (const part of parts) {
				const entry = elements.find((e) => e.node === part)
				if (
					entry.binding.module !== '@celados/glaze/dialog' ||
					!dialogParts.includes(entry.binding.imported)
				)
					continue
				retag(
					part,
					use(
						'alert-dialog',
						entry.binding.imported.replace(/^Dialog/, 'AlertDialog'),
					),
				)
			}
			remove(attributes(alert.node).get('role'))
		}
		const hasBackdrop =
			within(root, find('dialog', 'DialogBackdrop')).length > 0
		for (const { node: content } of contents) {
			const own = attributes(content)
			if (!hasBackdrop && !nonModal)
				edit(
					content.start,
					content.start,
					`<${use(alert ? 'alert-dialog' : 'dialog', `${prefix}Backdrop`)} />\n${indentAt(content.start)}`,
				)
			const size = own.get('size')
			if (size) renameAttr(size, 'width')
			const closeButton = own.get('showCloseButton')
			const label = own.get('closeLabel')
			const icon = own.get('closeIcon')
			const drawsClose =
				!alert &&
				!hasBackdrop &&
				!(closeButton && /false/.test(text(closeButton.value ?? closeButton)))
			if (drawsClose)
				note(
					content.start,
					`DialogContent no longer draws the ✕: add a \`DialogClose\`${label ? ` labelled ${valueText(label)}` : ''} ${see('dialogs')}`,
				)
			for (const attribute of [closeButton, label, icon])
				if (attribute) remove(attribute)
			const placement = own.get('placement')
			if (placement) {
				if (isLiteral(placement.value) && placement.value.value === 'center')
					remove(placement)
				else
					note(
						line(placement),
						`DialogContent \`placement\` is gone: a side sheet is a \`Drawer\` (\`side\`); \`presentation="sheet"\` on \`Dialog\` is the bottom sheet ${see('dialogs')}`,
					)
			}
		}
	}

	// --- Drawer: root + sheet → Drawer, DrawerBackdrop, DrawerContent --------
	for (const { node: root } of find('drawer', 'Drawer')) {
		// Already the UI SDK shape (a second run, or written by hand).
		if (within(root, find('drawer', 'DrawerContent')).length) continue
		const attrs = attributes(root)
		const moved = []
		for (const name of [
			'aria-label',
			'aria-labelledby',
			'aria-describedby',
			'class',
			'styles',
			'style',
			'id',
		])
			if (attrs.get(name)) {
				moved.push(text(attrs.get(name)))
				remove(attrs.get(name))
			}
		for (const [old, now] of [
			['initialFocusEl', 'initialFocus'],
			['finalFocusEl', 'finalFocus'],
		])
			if (attrs.get(old)) {
				moved.push(attrAs(attrs.get(old), now))
				remove(attrs.get(old))
			}
		const swipe = attrs.get('swipeDirection')
		const sides = {
			start: 'start',
			end: 'end',
			down: 'bottom',
			up: 'top',
			left: 'left',
			right: 'right',
		}
		if (swipe && isLiteral(swipe.value) && sides[swipe.value.value]) {
			edit(swipe.start, swipe.end, `side="${sides[swipe.value.value]}"`)
		} else if (swipe)
			note(
				line(swipe),
				`Drawer \`swipeDirection\` is \`side\` now (the edge it comes from: down → "bottom", up → "top", start, end)`,
			)
		else if (!attrs.get('side')) appendAttrs(root, ['side="start"'])
		if (root.closingElement) {
			const modal = attrs.get('modal')
			const nonModal = modal && /false/.test(text(modal.value ?? modal))
			const at = root.openingElement.end
			const indent = indentAt(root.start)
			const inner = `${indent}\t`
			const backdrop = nonModal
				? ''
				: `\n${inner}<${use('drawer', 'DrawerBackdrop')} />`
			const open = `${backdrop}\n${inner}<${use('drawer', 'DrawerContent')}${moved.length ? ` ${moved.join(' ')}` : ''}>`
			edit(at, at, open)
			edit(
				root.closingElement.start,
				root.closingElement.start,
				`</DrawerContent>\n${indent}`,
			)
		}
		if (!attrs.get('aria-label') && !attrs.get('aria-labelledby'))
			note(
				root.start,
				'DrawerContent needs an accessible name: `aria-label`, or a `DrawerTitle` inside it',
			)
	}
	for (const { node } of find('drawer', 'DrawerGrabber'))
		note(
			node.start,
			'DrawerHandle (was DrawerGrabber) needs an `aria-label` ("Resize"): it steps between the snap points',
		)

	// 0.33's Fluid `index` (a row's place for the hover surface) is gone.
	for (const [module, names] of [
		['radio-group', ['RadioItem']],
		['select', ['SelectItem']],
		['accordion', ['AccordionItem']],
		['combobox', ['ComboboxItem']],
		['checkbox', ['Checkbox']],
	])
		for (const name of names)
			for (const { node } of find(module, name)) {
				const index = attributes(node).get('index')
				if (index) remove(index)
			}

	// --- Menu ---------------------------------------------------------------
	const rows = [
		'MenuItem',
		'MenuSubTrigger',
		'MenuCheckboxItem',
		'MenuRadioItem',
	]
	for (const name of rows)
		for (const { node } of find('menu', name)) {
			const attrs = attributes(node)
			if (attrs.get('index')) remove(attrs.get('index'))
			const hint = attrs.get('hint')
			if (hint) {
				renameAttr(hint, 'description')
				note(
					line(hint),
					'`hint` → `description`: a second line under the label, not a right-aligned value; check the row',
				)
			}
			const tone = attrs.get('tone')
			if (tone) {
				if (isLiteral(tone.value))
					edit(
						tone.start,
						tone.end,
						tone.value.value === 'destructive' ? 'destructive' : '',
					)
				else
					edit(
						tone.start,
						tone.end,
						`destructive={${valueText(tone)} === 'destructive'}`,
					)
			}
			if (name === 'MenuItem' && attrs.get('checked'))
				note(
					line(attrs.get('checked')),
					'a MenuItem has no `checked`: a set of rows with one chosen is a `MenuRadioGroup` of `MenuRadioItem`s, an on/off row a `MenuCheckboxItem` ' +
						see('menus'),
				)
		}
	for (const name of ['MenuContent', 'MenuSubContent'])
		for (const { node } of find('menu', name)) {
			const attrs = attributes(node)
			for (const key of ['checkedIndex', 'checkedIndices'])
				if (attrs.get(key))
					note(
						line(attrs.get(key)),
						`\`${key}\` is gone: the chosen rows are a \`MenuRadioGroup\`'s \`value\` (or \`MenuCheckboxItem\` \`checked\`) ${see('menus')}`,
					)
		}
	for (const { node } of find('menu', 'MenuLabel')) {
		const group = use('menu', 'MenuGroup')
		const label = use('menu', 'MenuGroupLabel')
		retag(node, label)
		edit(node.start, node.start, `<${group}>`)
		edit(node.end, node.end, `</${group}>`)
		note(
			node.start,
			'MenuLabel → `MenuGroupLabel` in its own `MenuGroup`: move the rows it labels into that group',
		)
	}

	// --- Field: data props → FieldLabel, FieldControl, FieldDescription, FieldError
	const rootProps = new Set([
		'styles',
		'class',
		'invalid',
		'disabled',
		'reserveMessage',
		'success',
		'size',
		'orientation',
	])
	const dropped = new Set(['index'])
	for (const { node } of find('field', 'Field')) {
		const opening = node.openingElement
		if (!opening.selfClosing) continue // already the compound shape
		const report = []
		for (const attribute of opening.attributes) {
			if (attribute.type === 'JSXSpreadAttribute') report.push('a spread')
			else if (
				['labelAction', 'trailing', 'ids', 'target'].includes(
					attrName(attribute),
				)
			)
				report.push(`\`${attrName(attribute)}\``)
		}
		if (report.length) {
			note(
				node.start,
				`Field is compound now (\`FieldLabel\`, \`FieldControl\`, \`FieldDescription\`, \`FieldError\`); ${report.join(', ')} has no mechanical place: rewrite it by hand ${see('field')}`,
			)
			continue
		}
		const attrs = attributes(node)
		const Label = use('field', 'FieldLabel')
		const Control = use('field', 'FieldControl')
		const Description = attrs.get('description')
			? use('field', 'FieldDescription')
			: null
		const ErrorPart = attrs.get('error') ? use('field', 'FieldError') : null
		const indent = indentAt(node.start)
		replace(node.start, node.end, (slice) => {
			const root = []
			const control = []
			let label = ''
			let hidden = ''
			let description = ''
			let error = ''
			const valueOf = (attribute) =>
				attribute.value
					? attribute.value.type === 'JSXExpressionContainer'
						? slice(attribute.value.expression)
						: slice(attribute.value)
					: 'true'
			const child = (attribute) => {
				const value = attribute.value
				if (isLiteral(value) && !/[{}<>]/.test(value.value)) return value.value
				return `{${valueOf(attribute)}}`
			}
			for (const attribute of opening.attributes) {
				const name = attrName(attribute)
				const source = slice(attribute)
				if (dropped.has(name)) continue
				if (name === 'label') label = child(attribute)
				else if (name === 'labelHidden')
					hidden = attribute.value
						? ` visuallyHidden={${valueOf(attribute)}}`
						: ' visuallyHidden'
				else if (name === 'description') {
					const value = attribute.value
					const test = tested(value?.expression)
					description = alwaysText(value)
						? `<${Description}>${child(attribute)}</${Description}>`
						: `{${test ? parens(slice(test), test) : valueOf(attribute)} && <${Description}>{${valueOf(attribute)}}</${Description}>}`
				} else if (name === 'error') {
					const value = attribute.value
					const test = tested(value?.expression)
					const shown = alwaysText(value)
						? 'true'
						: `!!${test ? parens(slice(test), test) : valueOf(attribute)}`
					if (!attrs.get('invalid')) root.push(`invalid={${shown}}`)
					error = `<${ErrorPart} match={${shown}}>${child(attribute)}</${ErrorPart}>`
				} else if (rootProps.has(name)) root.push(source)
				else if (name === 'onChange') {
					const value = attribute.value?.expression
					const param = value?.params?.[0]
					if (
						(value?.type === 'ArrowFunctionExpression' ||
							value?.type === 'FunctionExpression') &&
						value.params.length === 1 &&
						param.type === 'Identifier' &&
						!param.typeAnnotation
					) {
						// `(v) => …` reads the input's value under the same name.
						const binding =
							param.name === 'value' ? 'value' : `value: ${param.name}`
						const head = `({ currentTarget: { ${binding} } })`
						control.push(
							`onInput={${value.async ? 'async ' : ''}${head} => ${slice(value.body)}}`,
						)
					} else
						control.push(
							`onInput={(event) => ${parens(valueOf(attribute), value)}(event.currentTarget.value)}`,
						)
				} else if (name === 'readOnly')
					control.push(
						attribute.value ? `readonly=${slice(attribute.value)}` : 'readonly',
					)
				else control.push(source)
			}
			const inner = `${indent}\t`
			const parts = [
				label ? `<${Label}${hidden}>${label}</${Label}>` : '',
				`<${Control}${control.length ? ` ${control.join(' ')}` : ''} />`,
				description,
				error,
			].filter(Boolean)
			return `<Field${root.length ? ` ${root.join(' ')}` : ''}>\n${parts.map((p) => inner + p).join('\n')}\n${indent}</Field>`
		})
	}
	for (const { node } of find('number-input', 'NumberInput'))
		if (node.openingElement.selfClosing)
			note(
				node.start,
				'NumberInput is compound now: `Field` + `FieldLabel` and `NumberInput` > `NumberInputGroup` > `NumberInputDecrement` / `NumberInputControl` / `NumberInputIncrement`; `suffix` is `format={{ style: "unit", unit }}`; `label`, `stepper`, `scrub`, `translations` are gone ' +
					see('number-input'),
			)

	// --- Select ---------------------------------------------------------------
	for (const { node } of find('select', 'SelectTrigger')) {
		const placeholder = attributes(node).get('placeholder')
		if (!placeholder) continue
		const root = ancestorOf(node, 'select', 'Select')
		if (!root) {
			note(
				line(placeholder),
				'`placeholder` moved from SelectTrigger to the `Select` root',
			)
			continue
		}
		remove(placeholder)
		appendAttrs(root.node, [text(placeholder)])
	}
	for (const { node } of find('select', 'Select')) {
		const attrs = attributes(node)
		if (attrs.get('multiple')) continue
		for (const key of ['value', 'defaultValue']) {
			const attribute = attrs.get(key)
			const array = attribute?.value?.expression
			if (array?.type === 'ArrayExpression' && array.elements.length === 1)
				edit(array.start, array.end, text(array.elements[0]))
			else if (array?.type === 'ArrayExpression' && array.elements.length === 0)
				edit(array.start, array.end, 'null')
		}
	}
	labelFromChildren(find('select', 'SelectItem'), 'SelectItem')
	labelFromChildren(find('accordion', 'AccordionTrigger'), 'AccordionTrigger')

	// --- Toast ----------------------------------------------------------------
	const regions = find('toast', 'Toaster')
	for (const { node } of regions) {
		retag(node, use('toast', 'ToastRegion'))
		const close = attributes(node).get('closeButton')
		if (close) {
			remove(close)
			note(
				node.start,
				"ToastRegion: `closeButton` → `closeLabel` (the ✕'s name, in the page's language)",
			)
		}
	}
	walkWithAncestors(program, (node) => {
		if (node.type !== 'CallExpression') return
		const callee = node.callee
		const binding =
			callee.type === 'Identifier' ? bindings.get(callee.name) : null
		if (
			binding?.module === '@celados/glaze/toast' &&
			binding.imported === 'createToaster'
		) {
			const options = node.arguments[0]
			const position = options?.properties?.find(
				(p) =>
					p.type === 'Property' && (p.key.name ?? p.key.value) === 'position',
			)
			if (!position) return
			const [side, align] = isLiteral(position.value)
				? position.value.value.split('-')
				: []
			const alignment = { left: 'start', right: 'end', center: 'center' }[align]
			if (!side || !alignment) {
				note(
					position.start,
					'`position` moved to `ToastRegion` as `side` and `align`',
				)
				return
			}
			let end = position.end
			const after = code.slice(end).match(/^\s*,\s*/)
			if (after) end += after[0].length
			edit(position.start, end, '')
			const attrs = [`side="${side}"`, `align="${alignment}"`]
			if (regions.length === 1) appendAttrs(regions[0].node, attrs)
			else
				note(
					position.start,
					`\`position\` moved to \`ToastRegion\`: ${attrs.join(' ')}`,
				)
		}
		// toast.success(title, { action: { label, onClick } }) → onAction / onCancel.
		const method =
			callee.type === 'MemberExpression' ? callee.property.name : null
		if (
			!/^(success|error|info|warning|loading|create|update|promise|show|message|custom|toast)$/.test(
				method ?? '',
			)
		)
			return
		for (const argument of node.arguments) {
			if (argument.type !== 'ObjectExpression') continue
			for (const property of argument.properties) {
				const key = property.key?.name
				if (key !== 'action' && key !== 'cancel') continue
				if (property.value.type !== 'ObjectExpression') continue
				const click = property.value.properties.find(
					(p) =>
						p.type === 'Property' && (p.key.name ?? p.key.value) === 'onClick',
				)
				if (!click) continue
				const now = key === 'action' ? 'onAction' : 'onCancel'
				edit(
					click.key.start,
					click.key.end,
					click.shorthand ? `${now}: onClick` : now,
				)
			}
		}
	})

	// --- Ark namespace components → flat parts --------------------------------
	const namespaced = elements.filter(
		(e) =>
			e.binding.namespace &&
			ctx.namespaces.get(e.binding.module)?.has(e.binding.namespace),
	)
	for (const entry of namespaced) {
		const { module, namespace, member, local } = entry.binding
		const rule = ctx.namespaces.get(module)?.get(namespace)?.get(member)
		const node = entry.node
		if (!rule) {
			note(
				node.start,
				`${namespace}.${member} has no UI SDK part: see the component's page (\`node_modules/@ui-sdk/solid/docs/components/<name>.md\`) ${see('namespace-components')}`,
			)
			continue
		}
		if (rule.folded) continue // handled by its parent below
		if (!rule.to) {
			note(node.start, `${namespace}.${member}: ${rule.note}`)
			continue
		}
		retag(node, use(rule.to.replace('@celados/glaze/', ''), rule.name))
		void local
	}
	// Parts whose text became `label`.
	const ns = (module, namespace, member) =>
		namespaced.filter(
			(e) =>
				e.binding.module === `@celados/glaze/${module}` &&
				e.binding.namespace === namespace &&
				e.binding.member === member,
		)
	for (const { node } of ns('segment-group', 'SegmentGroup', 'Item'))
		labelFromChildren(
			[{ node }],
			'SegmentedControlItem',
			['ItemText'],
			['ItemHiddenInput', 'ItemControl'],
		)
	for (const { node } of ns('collapsible', 'Collapsible', 'Trigger'))
		labelFromChildren([{ node }], 'CollapsibleTrigger', [], ['Indicator'])
	for (const { node } of ns('toggle-group', 'ToggleGroup', 'Item'))
		labelFromChildren([{ node }], 'Toggle')
	for (const { node } of ns('avatar', 'Avatar', 'Root')) foldAvatar(node)

	// Ark details objects → UI SDK's (value, details).
	for (const { node, binding } of elements) {
		if (
			binding.namespace &&
			!ctx.namespaces.get(binding.module)?.get(binding.namespace)
		)
			continue
		const attrs = attributes(node)
		for (const [handler, field] of [
			['onOpenChange', 'open'],
			['onCheckedChange', 'checked'],
		]) {
			const attribute = attrs.get(handler)
			const fn = attribute?.value?.expression
			if (
				!fn ||
				(fn.type !== 'ArrowFunctionExpression' &&
					fn.type !== 'FunctionExpression')
			)
				continue
			if (fn.params.length !== 1) continue
			detailsToValue(fn, field)
		}
	}

	// -------------------------------------------------------------------------

	/**
	 * Moves an element's text into `label`: `<X>Text</X>` → `<X label="Text" />`;
	 * `wrappers` are child parts whose own text is the label, `drops` parts that
	 * are gone. Anything else stays and is reported.
	 */
	function labelFromChildren(entries, name, wrappers = [], drops = []) {
		for (const { node } of entries) {
			if (!node.closingElement) continue
			if (attributes(node).get('label')) continue
			const memberOf = (child) =>
				child.type === 'JSXElement' &&
				child.openingElement.name.type === 'JSXMemberExpression'
					? child.openingElement.name.property.name
					: null
			let rest = meaningful(node).filter((c) => !drops.includes(memberOf(c)))
			if (rest.length === 1 && wrappers.includes(memberOf(rest[0])))
				rest = meaningful(rest[0])
			// <span>{text}</span> with no attributes is the text.
			if (
				rest.length === 1 &&
				rest[0].type === 'JSXElement' &&
				rest[0].openingElement.name.type === 'JSXIdentifier' &&
				/^[a-z]/.test(rest[0].openingElement.name.name) &&
				rest[0].openingElement.attributes.length === 0
			)
				rest = meaningful(rest[0])
			let label
			if (rest.length === 1 && rest[0].type === 'JSXText')
				label = JSON.stringify(rest[0].value.trim().replace(/\s+/g, ' '))
			else if (
				rest.length === 1 &&
				rest[0].type === 'JSXExpressionContainer' &&
				rest[0].expression.type !== 'JSXEmptyExpression'
			)
				label = `{${text(rest[0].expression)}}`
			if (!label) {
				note(
					node.start,
					`${name} takes its text as \`label\` (a string) and no children: move the text there; other content needs the primitive ${see('namespace-components')}`,
				)
				continue
			}
			const opening = node.openingElement
			const close =
				code.slice(opening.end - 1, opening.end) === '>'
					? opening.end - 1
					: opening.end
			let start = close
			while (/[ \t\n\r]/.test(code[start - 1])) start--
			edit(start, node.end, ` label=${label} />`)
			ctx.consumedRange(opening.end, node.end)
		}
	}

	/** Avatar.Root > Avatar.Image + Avatar.Fallback → <Avatar src initials name />. */
	function foldAvatar(node) {
		const parts = meaningful(node)
		const member = (child) =>
			child.type === 'JSXElement' &&
			child.openingElement.name.type === 'JSXMemberExpression'
				? child.openingElement.name.property.name
				: null
		if (
			!node.closingElement ||
			parts.some((p) => !['Image', 'Fallback'].includes(member(p)))
		) {
			note(
				node.start,
				`Avatar is one element now: \`<Avatar name src initials />\` ${see('namespace-components')}`,
			)
			return
		}
		const add = []
		let named = false
		for (const part of parts) {
			const attrs = attributes(part)
			if (member(part) === 'Image') {
				if (attrs.get('src')) add.push(text(attrs.get('src')))
				const alt = attrs.get('alt')
				if (alt && !(isLiteral(alt.value) && alt.value.value === '')) {
					add.push(attrAs(alt, 'name'))
					named = true
				}
			} else {
				const inner = meaningful(part)
				if (inner.length === 1 && inner[0].type === 'JSXText')
					add.push(`initials=${JSON.stringify(inner[0].value.trim())}`)
				else if (
					inner.length === 1 &&
					inner[0].type === 'JSXExpressionContainer'
				)
					add.push(`initials={${text(inner[0].expression)}}`)
				else
					note(
						part.start,
						'Avatar `initials` is a string: move the fallback text there',
					)
			}
			ctx.consumed(part.openingElement.name)
			ctx.consumed(part.closingElement?.name)
		}
		ctx.consumed(node.closingElement.name)
		const opening = node.openingElement
		let start = opening.end - 1
		while (/[ \t\n\r]/.test(code[start - 1])) start--
		edit(start, node.end, `${add.length ? ` ${add.join(' ')}` : ''} />`)
		ctx.consumedRange(opening.end, node.end)
		if (!named)
			note(
				node.start,
				'Avatar needs `name` (the person, its accessible name and the initials\' source); a decorative one also takes `aria-hidden="true"`',
			)
	}

	/**
	 * `(details) => … details.open …` → `(open) => … open …`; any other use of
	 * the details object is reported.
	 */
	function detailsToValue(fn, field) {
		const param = fn.params[0]
		let name = field
		const uses = []
		let other = false
		let clash = false
		const body = fn.body
		if (param.type === 'Identifier') {
			walkWithAncestors(body, (node, ancestors) => {
				if (node.type !== 'Identifier') return
				const parent = ancestors.at(-1)
				if (
					parent?.type === 'MemberExpression' &&
					parent.property === node &&
					!parent.computed
				)
					return
				if (
					parent?.type === 'Property' &&
					parent.key === node &&
					!parent.shorthand
				)
					return
				if (node.name === field) clash = true
				if (node.name !== param.name) return
				if (
					parent?.type === 'MemberExpression' &&
					parent.object === node &&
					!parent.computed &&
					parent.property.name === field
				)
					uses.push(parent)
				else other = true
			})
			if (other) return // a details object read for more: the type checker reports it
			if (clash) name = `next${field[0].toUpperCase()}${field.slice(1)}`
			edit(param.start, param.end, name)
			for (const use of uses) edit(use.start, use.end, name)
		} else if (
			param.type === 'ObjectPattern' &&
			param.properties.length === 1 &&
			param.properties[0].type === 'Property' &&
			(param.properties[0].key.name ?? param.properties[0].key.value) ===
				field &&
			param.properties[0].value.type === 'Identifier'
		)
			edit(param.start, param.end, param.properties[0].value.name)
	}
}
