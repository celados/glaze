import { createMemo, createSignal, For, Loading, Show } from 'solid-js'

import type { CaseProps, PendingCase } from './pending-case'

type Stats = { sources: number; mounts: number; closes: number }

/**
 * Every component's cases (pending-values/<module>.tsx, each exporting
 * `cases`), by file name: a component adds its file and edits nothing here.
 */
const componentCases = Object.entries(
	import.meta.glob<{ cases: PendingCase[] }>('./pending-values/*.tsx', {
		eager: true,
	}),
)
	.sort(([a], [b]) => a.localeCompare(b))
	.flatMap(([, module]) => module.cases)

/**
 * One styled root whose controlled input is a source that has not produced yet
 * (an async subscription that emits when the case's buttons are pressed). The
 * source is created by a memo in the editor component below a `Show` under a
 * `Loading`, and the root sits directly in that component's JSX. A root that
 * read its input in its own body suspended the editor's owner, which rebuilt
 * and subscribed again (vercel-labs/ui#523, fixed in the UI SDK repack Glaze
 * installs, `@celados/ui-sdk-solid`; a Glaze component that read the input in
 * its own body would do the same).
 *
 * The root must not be reached through an expression such as
 * `{props.children(value)}`: that wraps it in a memo of its own, which absorbs
 * the pending read, so the regression cannot happen and the case proves
 * nothing.
 *
 * The page records sources, mounts and closed iterators for each case
 * (`window.__pendingValues`).
 */
function Case<T>(props: CaseProps<T>) {
	const stats: Stats = { sources: 0, mounts: 0, closes: 0 }
	const registry = ((
		globalThis as unknown as { __pendingValues?: Record<string, Stats> }
	).__pendingValues ??= {})
	registry[props.name] = stats
	const [mounted, setMounted] = createSignal(true)
	let emit: ((value: T) => void) | undefined
	const Editor = props.editor

	// A subscription: pending until it emits, one iterator per source.
	const source = () =>
		createMemo(() => {
			stats.sources++
			// A regression must fail promptly instead of spinning the page.
			if (stats.sources > 20) throw new Error('Source repeatedly recreated')
			let waiting: ((result: IteratorResult<T>) => void) | undefined
			let closed = false
			emit = (value) => {
				waiting?.({ done: false, value })
				waiting = undefined
			}
			const stream: AsyncIterable<T> = {
				[Symbol.asyncIterator]() {
					return {
						next() {
							if (closed)
								return Promise.resolve({
									done: true,
									value: undefined,
								} as const)
							return new Promise<IteratorResult<T>>((resolve) => {
								waiting = resolve
							})
						},
						return() {
							if (!closed) stats.closes++
							closed = true
							waiting?.({ done: true, value: undefined })
							waiting = undefined
							return Promise.resolve({ done: true, value: undefined } as const)
						},
					}
				},
			}
			return stream as unknown as T
		})
	const mount = () => {
		stats.mounts++
	}

	return (
		<section data-case={props.name}>
			<button type="button" onClick={() => emit?.(props.resolved)}>
				{`Resolve ${props.name}`}
			</button>
			<button
				type="button"
				onClick={() => emit?.((props.next ?? props.resolved) as T)}
			>
				{`Next ${props.name}`}
			</button>
			<button type="button" onClick={() => setMounted(false)}>
				{`Remove ${props.name}`}
			</button>
			{/* The probe's own fallback, found by its test id: a control may render
			status nodes of its own (a live value, an output). */}
			<Loading
				fallback={
					<p role="status" data-testid="pending-fallback">
						{`Waiting ${props.name}`}
					</p>
				}
			>
				<Show when={mounted()}>
					<Editor source={source} mount={mount} />
				</Show>
			</Loading>
		</section>
	)
}

export function PendingValuesProbe() {
	return (
		<div>
			<For each={componentCases}>{(props) => <Case {...props} />}</For>
		</div>
	)
}
