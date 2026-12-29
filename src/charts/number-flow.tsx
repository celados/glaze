// A Solid binding of the `number-flow` web component, as `@number-flow/react` binds it (NumberFlow-client.mjs at 0.6.2): bklit's pie and ring centers and its gauge label animate their number with it.
// There is no `@number-flow/solid`; the element is the library's `NumberFlowLite` and the binding sets its `data` from the formatted parts, as the React wrapper does.
import { isServer } from '@solidjs/web'
import NumberFlowLite, {
	define,
	formatToData,
	renderInnerHTML,
} from 'number-flow/lite'
import { createEffect, createMemo } from 'solid-js'

class NumberFlowElement extends NumberFlowLite {}
define('number-flow-solid', NumberFlowElement)

declare module '@solidjs/web' {
	// eslint-disable-next-line @typescript-eslint/no-namespace -- Solid's JSX namespace is extended this way
	namespace JSX {
		interface IntrinsicElements {
			'number-flow-solid': JSX.HTMLAttributes<HTMLElement>
		}
	}
}

/** Number formatting options, a subset of `Intl.NumberFormat` options (`notation` excludes the scientific forms, which the roll-in cannot lay out). */
export type NumberFlowFormat = Omit<Intl.NumberFormatOptions, 'notation'> & {
	notation?: 'standard' | 'compact'
}

interface NumberFlowProps {
	readonly value: number
	readonly format?: NumberFlowFormat
	readonly prefix?: string
	readonly suffix?: string
	/** Hint the browser that the digits will transform (`data-will-change`). */
	readonly willChange?: boolean
	/** An isolated number animates on its own, not batched with other numbers' updates. */
	readonly isolate?: boolean
	/** Expose the fully formatted value as a single accessible number. */
	readonly accessible?: boolean
}

// Formatters are cached between uses (MDN: Intl.NumberFormat), keyed by their options.
const formatters = new Map<string, Intl.NumberFormat>()
const formatterOf = (
	format: NumberFlowFormat | undefined,
): Intl.NumberFormat => {
	const key = format ? JSON.stringify(format) : ''
	let formatter = formatters.get(key)
	if (formatter === undefined) {
		formatter = new Intl.NumberFormat(undefined, format)
		formatters.set(key, formatter)
	}
	return formatter
}

/** An animated number: digits roll to the new value when `value` changes. */
export function NumberFlow(props: NumberFlowProps) {
	let el: NumberFlowElement | undefined
	const data = createMemo(() =>
		formatToData(
			props.value,
			formatterOf(props.format),
			props.prefix,
			props.suffix,
		),
	)
	createEffect(data, (next) => {
		if (el) el.data = next
	})
	return (
		<number-flow-solid
			ref={(node: HTMLElement) => {
				el = node as NumberFlowElement
				el.batched = props.isolate !== true
			}}
			role={props.accessible ? 'img' : undefined}
			aria-label={props.accessible ? data().valueAsString : undefined}
			data-will-change={props.willChange ? '' : undefined}
			{...(isServer
				? {
						innerHTML: renderInnerHTML(data(), { elementSuffix: '-solid' }),
					}
				: {})}
		/>
	)
}
