import type { JSX } from '@solidjs/web'

// Derived from beUI components/agents/agent-activity/types.ts; see docs/provenance.md.

export type AgentActivityStatus = 'working' | 'complete'
export type AgentStepStatus = 'pending' | 'active' | 'complete'

export type AgentActivityStep = {
	id: string
	type: 'step'
	label: JSX.Element
	status?: AgentStepStatus
	meta?: JSX.Element
}

export type AgentActivityText = {
	id: string
	type: 'text'
	content: JSX.Element
}

export type AgentSearchResult = {
	id: string
	title: JSX.Element
	domain?: JSX.Element
	url?: string
	icon?: JSX.Element
}

export type AgentActivitySearch = {
	id: string
	type: 'search'
	query: JSX.Element
	results?: AgentSearchResult[]
	moreCount?: number
}

export type AgentActivityTool = {
	id: string
	type: 'tool'
	action: 'read' | 'edit' | 'run' | (string & {})
	target: JSX.Element
	additions?: number
	deletions?: number
}

export type AgentTraceKind =
	| 'thinking'
	| 'message'
	| 'write'
	| 'run'
	| 'read'
	| (string & {})

export type AgentActivityTrace = {
	id: string
	type: 'trace'
	kind: AgentTraceKind
	label: JSX.Element
	detail?: JSX.Element
	icon?: JSX.Element
}

export type AgentActivityItem =
	| AgentActivityStep
	| AgentActivityText
	| AgentActivitySearch
	| AgentActivityTool
	| AgentActivityTrace

export type AgentActivityContentType = AgentActivityItem['type'] | 'mixed'

export type AgentActivityProps = {
	/** Chronological activity entries. Append or update items as events stream. */
	items: AgentActivityItem[]
	/** Expected activity kind before the first streamed item arrives. */
	contentType?: AgentActivityContentType
	/** Current run phase. Active runs always stay expanded. */
	status?: AgentActivityStatus
	/** Elapsed run time, in seconds. Used by the step-only summary. */
	duration?: number
	/** Controlled expanded state used after the run completes. */
	open?: boolean
	/** Initial expanded state used after the run completes. */
	defaultOpen?: boolean
	/** Called when the completed activity disclosure changes state. */
	onOpenChange?: (open: boolean) => void
	/** Collapse the disclosure when status changes from working to complete. */
	collapseOnComplete?: boolean
	/**
	 * Optional label shown while the run is active (rendered by
	 * ThinkingIndicator).
	 */
	activeLabel?: string
	/** Optional completed summary. Derived from the item types by default. */
	summary?: JSX.Element
	/** Optional renderer for the contents of the active status row. */
	renderWorkingStatus?: (context: {
		label: string
		duration: number
	}) => JSX.Element
	/** Optional renderer for the contents before the built-in disclosure chevron. */
	renderCompletedStatus?: (context: {
		summary: JSX.Element
		duration: number
	}) => JSX.Element
	/** Maximum visible activity height before the stream begins gliding. */
	maxHeight?: number
	class?: string
	contentClass?: string
}
