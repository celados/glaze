/* @license Effect UI sparkline width observer, MIT (Poggen/fluid-effect-ui at faa9e205). */
type WidthListener = (width: number) => void
type WidthScope = {
	observer: ResizeObserver
	subscriptions: Map<Element, WidthListener>
}

const scopes = new WeakMap<Window, WidthScope>()

export function observeSparklineWidth(
	node: HTMLElement,
	onWidth: WidthListener,
) {
	const view = node.ownerDocument.defaultView
	if (view === null || typeof ResizeObserver === 'undefined') return () => {}

	let scope = scopes.get(view)
	if (scope === undefined) {
		const subscriptions = new Map<Element, WidthListener>()
		const observer = new ResizeObserver((entries) => {
			for (const entry of entries)
				subscriptions.get(entry.target)?.(entry.contentRect.width)
		})
		scope = { observer, subscriptions }
		scopes.set(view, scope)
	}
	const { observer, subscriptions } = scope
	subscriptions.set(node, onWidth)
	observer.observe(node)
	return () => {
		observer.unobserve(node)
		subscriptions.delete(node)
		if (subscriptions.size === 0) {
			observer.disconnect()
			scopes.delete(view)
		}
	}
}
