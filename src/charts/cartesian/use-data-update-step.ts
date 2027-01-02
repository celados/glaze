// Ported from bklit-tanstack-charts (MIT) migrated/charts/kit/cartesian/use-data-update-step.ts at 9bdabac.
import { createEffect, createSignal, onCleanup, untrack } from 'solid-js'

import type { Row } from './series'

import { sameRows } from '../rows'

type YDomains = Readonly<Record<string, readonly [number, number]>>
type UpdateStep = 'snap' | 'glide' | 'window' | undefined

interface Sequence {
	readonly data: readonly Row[]
	readonly deps: readonly unknown[]
	readonly step: UpdateStep
	readonly from: YDomains | undefined
	readonly xWindow: unknown
}

const sameDeps = (a: readonly unknown[], b: readonly unknown[]): boolean =>
	a.length === b.length && a.every((value, i) => Object.is(value, b[i]))

const sameDomains = (a: YDomains, b: YDomains): boolean =>
	Object.keys(a).every((id) => {
		const x = a[id]!
		const y = b[id] ?? x
		return x[0] === y[0] && x[1] === y[1]
	})

/** bklit data change: geometry snaps over the old y domain, then the y domain tweens 500ms ("snap" then "glide"; `settle` ends it). A `deps` change resets;
 * a brushed `xWindow` change alone is "window", kept until something else changes. */
interface DataUpdateStep {
	readonly sequence: () => Sequence
	readonly settle: (
		sequence: Sequence,
		built: {
			readonly domains: { readonly y: YDomains }
			readonly targetY: YDomains
		},
	) => void
}

/** The sequence is a writable memo: a data / deps / window change re-derives it from the previous one (React adjusted it during render), and `settle` (from the draw) writes it. */
export function createDataUpdateStep(
	input: () => {
		readonly data: readonly Row[]
		readonly deps: readonly unknown[]
		readonly xWindow?: unknown
	},
): DataUpdateStep {
	let applied: YDomains | undefined
	let pending: { sequence: Sequence; frame: number } | undefined
	const [seq, setSeq] = createSignal<Sequence>((prev) => {
		const { data, deps, xWindow } = input()
		if (prev === undefined || !sameDeps(prev.deps, deps)) {
			return { data, deps, step: undefined, from: undefined, xWindow }
		}
		if (prev.data !== data) {
			const changed = !sameRows(prev.data, data)
			return {
				data,
				deps,
				// solid-guard-ignore hidden-state: applied is an intentionally non-reactive last-drawn Y domain snapshot; seq only re-derives on data/deps/xWindow changes
				step: changed && applied ? 'snap' : undefined,
				from: changed ? applied : undefined,
				xWindow,
			}
		}
		if (!Object.is(prev.xWindow, xWindow)) {
			return { data, deps, step: 'window', from: undefined, xWindow }
		}
		return prev
	})
	const cancel = (): void => {
		if (!pending) return
		cancelAnimationFrame(pending.frame)
		pending = undefined
	}
	createEffect(seq, (sequence) => {
		if (pending?.sequence !== sequence) cancel()
	})
	onCleanup(cancel)
	const settle: DataUpdateStep['settle'] = (sequence, built) => {
		if (untrack(seq) !== sequence) return
		if (sequence.step !== 'snap') {
			applied = built.domains.y
			return
		}
		applied = built.targetY
		if (pending?.sequence === sequence) return
		cancel()
		const moved = !sameDomains(built.domains.y, built.targetY)
		// Commit the glide one frame after the snap, if this draw still owns the sequence.
		const frame = requestAnimationFrame(() => {
			pending = undefined
			setSeq((s) =>
				s === sequence
					? { ...s, step: moved ? 'glide' : undefined, from: undefined }
					: s,
			)
		})
		pending = { sequence, frame }
	}
	return { sequence: seq, settle }
}
