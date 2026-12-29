/**
 * A mutable box the ported engine reads and writes outside reactivity (the
 * React original's `useRef`). Reactive state lives in signals; a `Ref` holds
 * what must be current synchronously inside gesture and transition callbacks.
 */
export interface Ref<T> {
	current: T
}

export function ref<T>(value: T): Ref<T> {
	return { current: value }
}
