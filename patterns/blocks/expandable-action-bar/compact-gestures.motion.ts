// Derived from beUI use-hover-gesture/use-tap-gesture/use-dismiss and lib/touch.
export function createHoverGesture() {
	const contact = new Set<number>()
	return {
		enter(event: { pointerId: number; pointerType: string; buttons: number }) {
			if (event.pointerType !== 'touch' && event.buttons === 0) {
				contact.delete(event.pointerId)
				return true
			}
			contact.add(event.pointerId)
			return false
		},
		leave(event: { pointerId: number; pointerType: string }) {
			return !contact.delete(event.pointerId) && event.pointerType !== 'touch'
		},
	}
}
export function createTapGesture<T>() {
	let record: { pointerType: string; state: T } | null = null
	return {
		start(event: { pointerType: string }, state: T) {
			record = { pointerType: event.pointerType, state }
		},
		take() {
			const previous = record
			record = null
			return previous
		},
		drop() {
			record = null
		},
	}
}
const scopes = new Set<(target: Element) => boolean>()
function consumeActivation(source: Event) {
	const release = () => {
		window.removeEventListener('click', swallow, true)
		window.removeEventListener('pointerdown', restart, true)
		window.removeEventListener('pointercancel', restart, true)
		window.removeEventListener('keydown', release, true)
	}
	const swallow = (event: MouseEvent) => {
		event.preventDefault()
		event.stopPropagation()
		release()
	}
	const restart = (event: Event) => {
		if (event !== source) release()
	}
	window.addEventListener('click', swallow, true)
	window.addEventListener('pointerdown', restart, true)
	window.addEventListener('pointercancel', restart, true)
	window.addEventListener('keydown', release, true)
	// The owed click may arrive after the dismissed owner has gone; next gesture releases it.
}
export function attachCompactDismiss(
	root: HTMLElement,
	onDismiss: () => void,
	consume = false,
	isInside?: (target: Element) => boolean,
) {
	const inside = isInside ?? ((target: Element) => root.contains(target))
	const key = (event: KeyboardEvent) => {
		if (event.key === 'Escape') onDismiss()
	}
	const pointer = (event: PointerEvent) => {
		const target = event.target
		if (!(target instanceof Element) || inside(target)) return
		if (
			consume &&
			![...scopes].some((scope) => scope !== inside && scope(target))
		)
			consumeActivation(event)
		onDismiss()
	}
	scopes.add(inside)
	window.addEventListener('keydown', key)
	window.addEventListener('pointerdown', pointer, true)
	return () => {
		scopes.delete(inside)
		window.removeEventListener('keydown', key)
		window.removeEventListener('pointerdown', pointer, true)
	}
}
