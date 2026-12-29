import type { JSX } from '@solidjs/web'
import type { Accessor } from 'solid-js'

/** What a case's editor gets: its source factory and its mount counter. */
export type EditorProps<T> = { source: () => Accessor<T>; mount: () => void }

/**
 * One case of the pending-values probe
 * (stories/previews/pending-values-probe.tsx): a styled root whose controlled
 * input is a source that has not produced yet. `editor` puts the root directly
 * in its JSX, with the source's value as the input (see the probe for why the
 * shape matters).
 */
export type CaseProps<T> = {
	name: string
	resolved: T
	next?: T
	editor: (props: EditorProps<T>) => JSX.Element
}

export type PendingCase = CaseProps<unknown>

/** Types a case by its value, then erases it for the probe's list. */
export const pendingCase = <T>(props: CaseProps<T>) =>
	props as unknown as PendingCase
