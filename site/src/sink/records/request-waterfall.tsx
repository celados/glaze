// Ported from vercel-labs/ui apps/docs/app/sink/tiles/records.tsx (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0): the React shell rewritten on Glaze's Waterfall and SegmentedControl.
import {
	SegmentedControl,
	SegmentedControlItem,
} from '@celados/glaze/segmented-control'
import { colors, font, typography } from '@celados/glaze/tokens.stylex'
import { success, warning } from '@celados/glaze/tokens/status.stylex'
import {
	visibleWaterfallRows,
	Waterfall,
	type WaterfallData,
} from '@celados/glaze/waterfall'
import * as stylex from '@stylexjs/stylex'
import { createMemo, createSignal, For, Show } from 'solid-js'

const requests: WaterfallData = [
	{ value: 'document', label: 'dashboard', start: 0, duration: 168 },
	{ value: 'styles', label: 'app.css', start: 176, duration: 92 },
	{
		value: 'script',
		label: 'app.js',
		start: 180,
		duration: 386,
		children: [
			{ value: 'charts', label: 'charts.js', start: 590, duration: 174 },
			{ value: 'table', label: 'table.js', start: 598, duration: 122 },
		],
	},
	{ value: 'font', label: 'geist.woff2', start: 284, duration: 196 },
	{
		value: 'projects',
		label: 'api/projects',
		start: 612,
		duration: 248,
		children: [
			{ value: 'avatar-1', label: 'ada.webp', start: 872, duration: 96 },
			{ value: 'avatar-2', label: 'linus.webp', start: 878, duration: 132 },
		],
	},
	{ value: 'usage', label: 'api/usage', start: 620, duration: 412 },
	{ value: 'analytics', label: 'insights.js', start: 1046, duration: 150 },
]

const requestInfo: Record<
	string,
	{ type: string; size: string; status: number; initiator: string }
> = {
	document: { type: 'doc', size: '14 kB', status: 200, initiator: 'Other' },
	styles: { type: 'css', size: '9 kB', status: 200, initiator: 'dashboard' },
	script: { type: 'js', size: '212 kB', status: 200, initiator: 'dashboard' },
	charts: { type: 'js', size: '88 kB', status: 200, initiator: 'app.js' },
	table: { type: 'js', size: '41 kB', status: 200, initiator: 'app.js' },
	font: { type: 'font', size: '48 kB', status: 200, initiator: 'app.css' },
	projects: { type: 'api', size: '3 kB', status: 200, initiator: 'app.js' },
	'avatar-1': { type: 'img', size: '6 kB', status: 200, initiator: 'app.js' },
	'avatar-2': { type: 'img', size: '7 kB', status: 304, initiator: 'app.js' },
	usage: { type: 'api', size: '1 kB', status: 200, initiator: 'app.js' },
	analytics: { type: 'js', size: '22 kB', status: 200, initiator: 'app.js' },
}

// Upstream colors each bar by resource type; Glaze's Waterfall fills a bar
// with a status role, so the types that have a fitting role take it and the
// rest keep the neutral fill.
const typeTone = {
	doc: 'info',
	js: 'warning',
	api: 'success',
	img: 'danger',
} as const

const milliseconds = {
	style: 'unit',
	unit: 'millisecond',
	unitDisplay: 'narrow',
} as const

const requestFilters = [
	{ value: 'all', label: 'All' },
	{ value: 'js', label: 'JS' },
	{ value: 'api', label: 'Fetch' },
	{ value: 'img', label: 'Img' },
]

const requestsOfType = (type: string): WaterfallData =>
	type === 'all'
		? requests
		: requests.flatMap((item) => {
				const children = item.children?.filter(
					(child) => requestInfo[child.value]!.type === type,
				)
				const kept = requestInfo[item.value]!.type === type || children?.length
				return kept
					? [{ ...item, children: children?.length ? children : undefined }]
					: []
			})

const columns = [
	{
		label: 'Size',
		cell: (item: { value: string }) => requestInfo[item.value]!.size,
	},
]
const marks = [
	{ time: 572, label: 'DCL' },
	{ time: 1032, label: 'Load' },
]

const s = stylex.create({
	root: {
		display: 'flex',
		flexDirection: 'column',
		gap: 10,
		alignSelf: 'stretch',
		width: '100%',
		minWidth: 0,
	},
	toolbar: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: 8,
	},
	title: {
		fontSize: typography.fontSize5,
		fontVariationSettings: font.semibold,
	},
	line: {
		display: 'flex',
		flexWrap: 'wrap',
		alignItems: 'center',
		columnGap: 10,
		rowGap: 4,
		margin: 0,
		paddingInline: 4,
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		lineHeight: 1.5,
		fontVariantNumeric: 'tabular-nums',
		color: colors.mutedForeground,
	},
	// The name column gives way to the axis: the tile is narrower than a page.
	waterfall: {
		gridTemplateColumns: 'minmax(7rem, 10rem) auto minmax(12rem, 1fr)',
	},
	name: { color: colors.cardForeground },
	summary: {
		paddingTop: 8,
		borderTopWidth: 1,
		borderTopStyle: 'solid',
		borderTopColor: colors.border,
	},
	value: { color: colors.cardForeground },
	ok: { color: success.text },
	cached: { color: warning.text },
})

/** Every request on one clock; arrows move, Right and Left open and close a request's children. */
export default function RequestWaterfall() {
	const [filter, setFilter] = createSignal('all')
	const [expanded, setExpanded] = createSignal(['script', 'projects'])
	const [selected, setSelected] = createSignal<string | null>('usage')
	const shown = createMemo(() => requestsOfType(filter()))
	const chosen = () =>
		visibleWaterfallRows(shown(), expanded()).find(
			(row) => row.item.value === selected(),
		)?.item
	const count = () =>
		shown().flatMap((item) => [item, ...(item.children ?? [])]).length

	return (
		<div {...stylex.props(s.root)}>
			<div {...stylex.props(s.toolbar)}>
				<span {...stylex.props(s.title)}>Network</span>
				<SegmentedControl
					aria-label="Request type"
					size="compact"
					value={filter()}
					onValueChange={(value) => value && setFilter(value)}
				>
					<For each={requestFilters}>
						{(option) => (
							<SegmentedControlItem value={option.value} label={option.label} />
						)}
					</For>
				</SegmentedControl>
			</div>
			<Waterfall
				aria-label="Network requests"
				items={shown()}
				range={[0, 1200]}
				expanded={expanded()}
				onExpandedChange={(value) => {
					setExpanded(value)
				}}
				value={selected()}
				onValueChange={setSelected}
				format={milliseconds}
				locale="en-US"
				getBarLabel={(request, { start, duration }) =>
					`${requestInfo[request.value]!.size}, starts at ${start}, takes ${duration}`
				}
				nameWidth="minmax(6rem, 30%)"
				columns={columns}
				marks={marks}
				maxTicks={5}
				getTone={(request) =>
					typeTone[requestInfo[request.value]!.type as keyof typeof typeTone]
				}
				styles={s.waterfall}
			/>
			<p {...stylex.props(s.line)} aria-live="polite">
				<Show when={chosen()} fallback={<span>Select a request.</span>}>
					{(item) => (
						<>
							<span {...stylex.props(s.name)}>{item().label}</span>
							<span
								{...stylex.props(
									requestInfo[item().value]!.status === 304 ? s.cached : s.ok,
								)}
							>
								{requestInfo[item().value]!.status}
							</span>
							<span>{requestInfo[item().value]!.type}</span>
							<span>{item().duration} ms</span>
							<span>from {requestInfo[item().value]!.initiator}</span>
						</>
					)}
				</Show>
			</p>
			<p {...stylex.props(s.line, s.summary)}>
				<span>
					<span {...stylex.props(s.value)}>{count()}</span> requests
				</span>
				<span>
					DOMContentLoaded <span {...stylex.props(s.value)}>572 ms</span>
				</span>
				<span>
					Load <span {...stylex.props(s.value)}>1.03 s</span>
				</span>
			</p>
		</div>
	)
}
