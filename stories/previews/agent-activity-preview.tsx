import * as stylex from '@stylexjs/stylex'
import {
	createEffect,
	createMemo,
	createSignal,
	For,
	onCleanup,
} from 'solid-js'

import {
	AgentActivity,
	type AgentActivityItem,
	type AgentSearchResult,
} from '../../patterns/agents/agent-activity'
import {
	IconGoogle,
	IconGithub,
	IconWikipedia,
	IconVercel,
} from '../../src/components/icons'
import { ReplayButton } from './replay-button'

// AgentActivity (patterns/agents), restored from 0b602f58^
// stories/previews/agents-activity-preview.tsx. Data and timings from six
// pinned beUI agent-activity/agent-trace previews.

const s = stylex.create({
	preview: { position: 'relative', height: 330, width: '100%', maxWidth: 512 },
	widePreview: { maxWidth: 576 },
	tracePreview: { height: 300 },
})
const REASONING = [
	'Reading the request and separating the content model from its presentation.',
	'The activity shell can stay consistent while each event supplies its own compact renderer.',
	'Text remains freeform so partial tokens can update without recreating the surrounding timeline.',
	'As each sentence wraps, the measured stream moves upward through a single transform instead of repeatedly jumping the native scroll position.',
	'Older context stays available above the fold while the newest tokens remain crisp at the bottom edge.',
	'Once the run finishes, the viewport switches from automatic following to ordinary user-controlled scrolling.',
	'Opening the completed disclosure returns to the beginning so the reasoning can be read in order.',
	'The capped viewport follows the latest sentence and preserves the full log after completion.',
].join('\n')

const CHARACTERS_PER_SECOND = 90
const STREAM_SECONDS = REASONING.length / CHARACTERS_PER_SECOND

const STEPS = [
	{ id: 'brief', label: 'Reading the product brief' },
	{ id: 'patterns', label: 'Mapping the interaction patterns' },
	{
		id: 'states',
		label: 'Connecting the loading and completion states',
		meta: '3 states',
	},
	{ id: 'verify', label: 'Verifying the final behavior' },
]

const TOOLS: AgentActivityItem[] = [
	{
		id: 'read',
		type: 'tool',
		action: 'read',
		target: 'campaign-notes.md',
	},
	{
		id: 'edit',
		type: 'tool',
		action: 'edit',
		target: 'launch-plan.ts',
		additions: 42,
		deletions: 8,
	},
	{
		id: 'run',
		type: 'tool',
		action: 'run',
		target: 'bun test launch',
	},
]

const ACTIVE_BRIEF: AgentActivityItem = {
	id: 'brief',
	type: 'step',
	label: 'Reading the launch brief',
	status: 'active',
}

const COMPLETE_BRIEF: AgentActivityItem = {
	...ACTIVE_BRIEF,
	status: 'complete',
}

const PENDING_SEARCH: AgentActivityItem = {
	id: 'search',
	type: 'search',
	query: 'independent coffee roasters in Portland',
	results: [],
}

const COMPLETE_SEARCH: AgentActivityItem = {
	...PENDING_SEARCH,
	results: [
		{ id: 'heart', title: 'Heart Coffee', domain: 'heartroasters.com' },
		{
			id: 'coava',
			title: 'Coava Coffee',
			domain: 'coavacoffee.com',
		},
		{
			id: 'upper-left',
			title: 'Upper Left Roasters',
			domain: 'upperleftroasters.com',
		},
	],
	moreCount: 5,
}

const READ_TOOL: AgentActivityItem = {
	id: 'read',
	type: 'tool',
	action: 'read',
	target: 'campaign-notes.md',
}

const ACTIVITY_FRAMES: AgentActivityItem[][] = [
	[ACTIVE_BRIEF],
	[COMPLETE_BRIEF, PENDING_SEARCH],
	[COMPLETE_BRIEF, COMPLETE_SEARCH],
	[COMPLETE_BRIEF, COMPLETE_SEARCH, READ_TOOL],
	[
		COMPLETE_BRIEF,
		COMPLETE_SEARCH,
		READ_TOOL,
		{
			id: 'edit',
			type: 'tool',
			action: 'edit',
			target: 'launch-plan.ts',
			additions: 42,
			deletions: 8,
		},
		{ id: 'run', type: 'tool', action: 'run', target: 'bun test launch' },
		{
			id: 'verify',
			type: 'step',
			label: 'Checking the final campaign plan',
			status: 'complete',
		},
	],
]

const TRACE_ITEMS: AgentActivityItem[] = [
	{
		id: 'plan',
		type: 'trace',
		kind: 'thinking',
		label: 'Thinking',
		detail: 'Mapping the interaction flow…',
	},
	{
		id: 'decision',
		type: 'trace',
		kind: 'message',
		label: 'Decision',
		detail: 'Use one compact disclosure',
	},
	{
		id: 'write',
		type: 'trace',
		kind: 'write',
		label: 'Draft component',
		detail: 'components/agents/run-log.tsx',
	},
	{
		id: 'verify',
		type: 'trace',
		kind: 'run',
		label: 'Validate types',
		detail: 'bun run typecheck',
	},
	{
		id: 'inspect',
		type: 'trace',
		kind: 'read',
		label: 'Inspect preview',
		detail: 'activity-preview.png',
	},
]

// Solid JSX nodes belong to each demo owner, unlike reusable React element objects.
function createSearchResults(): AgentSearchResult[] {
	return [
		{
			id: 'google',
			title: 'Google for Developers',
			domain: 'developers.google.com',
			icon: <IconGoogle size={14} />,
		},
		{
			id: 'github',
			title: 'GitHub',
			domain: 'github.com',
			icon: <IconGithub size={14} />,
		},
		{
			id: 'wikipedia',
			title: 'Wikipedia',
			domain: 'wikipedia.org',
			icon: <IconWikipedia size={14} />,
		},
		{
			id: 'vercel',
			title: 'Vercel Docs',
			domain: 'vercel.com/docs',
			icon: <IconVercel size={14} />,
		},
	]
}

type ActivityPreviewKind =
	| 'text'
	| 'steps'
	| 'search'
	| 'tools'
	| 'mixed'
	| 'trace'
const completedAt: Record<ActivityPreviewKind, number> = {
	text: STREAM_SECONDS * 1000 + 500,
	steps: 4200,
	search: 3900,
	tools: 3600,
	mixed: 4900,
	trace: 3500,
}
function sameItems(
	previous: readonly AgentActivityItem[],
	next: readonly AgentActivityItem[],
) {
	return (
		previous.length === next.length &&
		previous.every((item, index) => {
			const other = next[index] as Record<string, unknown>
			if (item === other) return true
			const keys = Object.keys(item)
			return (
				keys.length === Object.keys(other).length &&
				keys.every(
					(key) => (item as Record<string, unknown>)[key] === other[key],
				)
			)
		})
	)
}
function ActivityDemo(props: { kind: ActivityPreviewKind }) {
	const searchResults = createSearchResults()
	const policy = matchMedia('(prefers-reduced-motion: reduce)')
	const [reduced, setReduced] = createSignal(policy.matches)
	const update = () => setReduced(policy.matches)
	policy.addEventListener('change', update)
	onCleanup(() => policy.removeEventListener('change', update))
	const [elapsed, setElapsed] = createSignal(0)
	createEffect(
		() => ({ kind: props.kind, reduced: reduced() }),
		(current) => {
			if (current.reduced) {
				setElapsed(completedAt[current.kind])
				return
			}
			setElapsed(0)
			const start = performance.now()
			let frame = 0
			const tick = (now: number) => {
				const elapsed = Math.min(completedAt[current.kind], now - start)
				setElapsed(elapsed)
				if (elapsed < completedAt[current.kind])
					frame = requestAnimationFrame(tick)
			}
			frame = requestAnimationFrame(tick)
			return () => cancelAnimationFrame(frame)
		},
	)
	const complete = () => elapsed() >= completedAt[props.kind]
	const count = (first: number, interval: number, max: number) =>
		Math.max(0, Math.min(max, Math.floor((elapsed() - first) / interval) + 1))
	// The clock ticks every frame but the list changes only when an item
	// appears or changes; equal lists keep the previous array.
	const items = createMemo(
		(): AgentActivityItem[] => {
			if (props.kind === 'text')
				return REASONING.slice(
					0,
					Math.floor((elapsed() / 1000) * CHARACTERS_PER_SECOND),
				)
					.split('\n')
					.filter(Boolean)
					.map((content, index) => ({
						id: `reasoning-${index}`,
						type: 'text',
						content,
					}))
			if (props.kind === 'steps') {
				const visible = 1 + count(850, 800, STEPS.length - 1)
				return STEPS.slice(0, visible).map((step, index) => ({
					...step,
					type: 'step',
					status:
						elapsed() >= 3300 || index < visible - 1 ? 'complete' : 'active',
				}))
			}
			if (props.kind === 'tools')
				return TOOLS.slice(0, count(550, 850, TOOLS.length))
			if (props.kind === 'search') {
				const visible = count(650, 650, searchResults.length)
				return [
					{
						id: 'search',
						type: 'search',
						query: 'accessible animation patterns for React',
						results: searchResults.slice(0, visible),
						moreCount: visible === searchResults.length ? 7 : undefined,
					},
				]
			}
			if (props.kind === 'trace')
				return TRACE_ITEMS.slice(0, count(250, 650, TRACE_ITEMS.length))
			return ACTIVITY_FRAMES[count(850, 1050, ACTIVITY_FRAMES.length - 1)]
		},
		{ equals: sameItems },
	)
	const type = () =>
		props.kind === 'steps'
			? 'step'
			: props.kind === 'tools'
				? 'tool'
				: props.kind === 'mixed'
					? undefined
					: props.kind
	return (
		<AgentActivity
			items={items()}
			contentType={type()}
			status={complete() ? 'complete' : 'working'}
			duration={
				props.kind === 'text'
					? STREAM_SECONDS
					: props.kind === 'steps'
						? 4.2
						: props.kind === 'mixed'
							? 5.1
							: undefined
			}
			activeLabel={
				props.kind === 'trace' ? 'Running the agent trace…' : undefined
			}
			defaultOpen={reduced()}
			collapseOnComplete={!reduced()}
			maxHeight={
				props.kind === 'text' ? 180 : props.kind === 'trace' ? 190 : 220
			}
		/>
	)
}
function ActivityPreview(props: { kind: ActivityPreviewKind }) {
	const [run, setRun] = createSignal(0)
	return (
		<div
			data-testid={`agent-activity-${props.kind}-preview`}
			{...stylex.attrs(
				s.preview,
				(props.kind === 'mixed' || props.kind === 'trace') && s.widePreview,
				props.kind === 'trace' && s.tracePreview,
			)}
		>
			<For each={[run()]}>{() => <ActivityDemo kind={props.kind} />}</For>
			<ReplayButton onClick={() => setRun((current) => current + 1)} />
		</div>
	)
}
export function AgentActivityTextPreview() {
	return <ActivityPreview kind="text" />
}
export function AgentActivityStepsPreview() {
	return <ActivityPreview kind="steps" />
}
export function AgentActivitySearchPreview() {
	return <ActivityPreview kind="search" />
}
export function AgentActivityToolsPreview() {
	return <ActivityPreview kind="tools" />
}
export function AgentActivityMixedPreview() {
	return <ActivityPreview kind="mixed" />
}
export function AgentTracePreview() {
	return <ActivityPreview kind="trace" />
}
