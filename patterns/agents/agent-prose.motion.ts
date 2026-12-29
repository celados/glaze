export type ProseRecipe =
	| 'link'
	| 'code'
	| 'unordered'
	| 'ordered'
	| 'listRow'
	| 'paragraph'
	| 'pre'
	| 'preCode'
export type ProseClasses = Record<ProseRecipe, string>
/**
 * Apply static recipes to arbitrary Markdown output without rebuilding its
 * nodes.
 */
export function attachAgentProse(root: HTMLElement, classes: ProseClasses) {
	const owned = new Map<Element, Set<string>>()
	let pending = false,
		disposed = false
	const release = (element: Element, tokens: Set<string>) => {
		for (const token of tokens) element.classList.remove(token)
	}
	const sync = () => {
		const seen = new Set<Element>()
		for (const element of root.querySelectorAll(
			'a,code,ul,ol,p,pre,ul > *,ol > *',
		)) {
			// Nested responses own their typography; the surrounding bubble must not overwrite it.
			if (element.closest('[data-agent-prose]') !== root) continue
			seen.add(element)
			const recipes: string[] = []
			if (element.tagName === 'A') recipes.push(classes.link)
			if (element.tagName === 'CODE')
				recipes.push(
					element.closest('pre') && classes.preCode
						? classes.preCode
						: classes.code,
				)
			if (element.tagName === 'UL') recipes.push(classes.unordered)
			if (element.tagName === 'OL') recipes.push(classes.ordered)
			if (element.tagName === 'PRE') recipes.push(classes.pre)
			if (
				element.tagName === 'P' &&
				element.previousElementSibling?.tagName === 'P'
			)
				recipes.push(classes.paragraph)
			if (
				['UL', 'OL'].includes(element.parentElement?.tagName ?? '') &&
				element.nextElementSibling
			)
				recipes.push(classes.listRow)
			const desired = new Set(
					recipes.flatMap((recipe) => recipe.split(' ')).filter(Boolean),
				),
				previous = owned.get(element) ?? new Set<string>(),
				next = new Set<string>()
			for (const token of previous)
				if (!desired.has(token)) element.classList.remove(token)
			for (const token of desired) {
				if (!element.classList.contains(token)) {
					element.classList.add(token)
					next.add(token)
				} else if (previous.has(token)) next.add(token)
			}
			owned.set(element, next)
		}
		for (const [element, tokens] of owned)
			if (!seen.has(element)) {
				release(element, tokens)
				owned.delete(element)
			}
	}
	const schedule = () => {
		if (pending) return
		pending = true
		queueMicrotask(() => {
			pending = false
			if (!disposed) sync()
		})
	}
	sync()
	const observer = new MutationObserver(schedule)
	observer.observe(root, {
		childList: true,
		subtree: true,
		attributes: true,
		attributeFilter: ['class', 'data-agent-prose'],
	})
	return () => {
		disposed = true
		observer.disconnect()
		for (const [element, tokens] of owned) release(element, tokens)
		owned.clear()
	}
}
