// Ported from bklit-tanstack-charts (MIT) migrated/charts/kit/size/use-resize-box.ts at 9bdabac.
// The one ResizeObserver wrapper of the kit: `observeResize` for effects with their own timing, `createResizeBox` for a rounded content box signal.
import { createSignal, onSettled } from 'solid-js'

/** Observes `el`; `onEntry` gets the latest entry of each delivery. Returns the disconnect. */
export const observeResize = (
	el: Element,
	onEntry: (entry: ResizeObserverEntry | undefined) => void,
): (() => void) => {
	const observer = new ResizeObserver((entries) => {
		onEntry(entries.at(-1))
	})
	observer.observe(el)
	return (): void => {
		observer.disconnect()
	}
}

interface ResizeBox {
	readonly width: number
	readonly height: number
	/** False until a delivery changes the box: a first delivery of the size already rendered commits nothing. */
	readonly observed: boolean
}

/** Content box of `host`, rounded to whole pixels, `initial` until the first delivery. */
export const createResizeBox = (
	host: () => HTMLElement | undefined,
	initial?: { readonly width: number; readonly height: number },
	measureBeforePaint = false,
): (() => ResizeBox) => {
	const [box, setBox] = createSignal<ResizeBox>({
		width: initial?.width ?? 0,
		height: initial?.height ?? 0,
		observed: false,
	})
	const apply = (width: number, height: number): void => {
		setBox((prev) =>
			prev.width === width && prev.height === height
				? prev
				: { width, height, observed: true },
		)
	}
	onSettled(() => {
		const el = host()
		if (!el) {
			return undefined
		}
		if (measureBeforePaint) {
			const rect = el.getBoundingClientRect()
			apply(Math.round(rect.width), Math.round(rect.height))
		}
		return observeResize(el, (entry) => {
			apply(
				Math.round(entry?.contentRect.width ?? 0),
				Math.round(entry?.contentRect.height ?? 0),
			)
		})
	})
	return box
}
