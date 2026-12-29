import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaCorner,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '../../src/components/scroll-area'
import {
	createWaterfallController,
	Waterfall,
	type WaterfallData,
	type WaterfallDataItem,
} from '../../src/components/waterfall'
import { button } from '../../src/stylex/button'
import { Readout } from './input-story'

// Review states of the UI SDK Waterfall
// (docs/ui-sdk-migration/components/waterfall.md); the e2e is
// tests/storybook/waterfall.spec.ts.

const styles = stylex.create({
	column: {
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
		width: 720,
		maxWidth: '100%',
	},
	controls: { display: 'flex', gap: 8, flexWrap: 'wrap' },
	scroller: { display: 'flex', flexDirection: 'column', maxHeight: 360 },
	fill: { flexGrow: 1, flexShrink: 1, minHeight: 0, height: 'auto' },
})

const secondary = () => button({ variant: 'secondary' })

export const requests: WaterfallData = [
	{ value: 'document', label: '/', start: 0, duration: 182 },
	{ value: 'styles', label: 'app.css', start: 190, duration: 96 },
	{ value: 'script', label: 'app.js', start: 192, duration: 410 },
	{ value: 'font', label: 'inter.woff2', start: 300, duration: 220 },
	{ value: 'user', label: 'api/user', start: 610, duration: 240 },
	{ value: 'avatar', label: 'avatar.png', start: 860, duration: 150 },
]

const sizes: Record<string, string> = {
	document: '14 kB',
	styles: '8 kB',
	script: '212 kB',
	font: '48 kB',
	user: '1 kB',
	avatar: '36 kB',
}

const statuses: Record<string, string> = { user: '503' }

/** A page's requests: a size column, a DOMContentLoaded mark, bar labels. */
export function WaterfallNetwork() {
	const [value, setValue] = createSignal<string | null>(null)
	return (
		<div {...stylex.props(styles.column)}>
			<Waterfall
				aria-label="Network requests"
				items={requests}
				nameLabel="Name"
				columns={[{ label: 'Size', cell: (item) => sizes[item.value] ?? '' }]}
				marks={[{ time: 620, label: 'DOMContentLoaded' }]}
				maxTicks={5}
				value={value()}
				onValueChange={(next) => setValue(next)}
				getBarLabel={(request, { start, duration }) =>
					`${sizes[request.value]}, starts at ${start}, takes ${duration}`
				}
			/>
			<Readout name="value" label="Value">
				{value() ?? 'null'}
			</Readout>
		</div>
	)
}

/** A dense timeline with a narrow name column and long tick labels. */
export function WaterfallCompact() {
	return (
		<div style={{ width: '300px', 'max-width': '100%' }}>
			<Waterfall
				aria-label="Compact requests"
				items={requests}
				nameWidth="7rem"
				size="compact"
				maxTicks={2}
				locale="en-US"
				format={{ style: 'unit', unit: 'millisecond', unitDisplay: 'long' }}
			/>
		</div>
	)
}

/** Status tones: a failed request in danger, a slow one in warning. */
export function WaterfallTones() {
	return (
		<div {...stylex.props(styles.column)}>
			<Waterfall
				aria-label="Requests by status"
				items={requests}
				defaultValue="script"
				columns={[
					{ label: 'Status', cell: (item) => statuses[item.value] ?? '200' },
				]}
				getTone={(item) =>
					item.value === 'user'
						? 'danger'
						: item.value === 'font'
							? 'warning'
							: item.value === 'document'
								? 'success'
								: item.value === 'avatar'
									? 'info'
									: undefined
				}
			/>
		</div>
	)
}

export const trace: WaterfallData = [
	{
		value: 'checkout',
		label: 'POST /checkout',
		start: 0,
		duration: 920,
		children: [
			{ value: 'auth', label: 'auth.verify', start: 12, duration: 64 },
			{
				value: 'cart',
				label: 'cart.load',
				start: 80,
				duration: 310,
				children: [
					{
						value: 'cart-db',
						label: 'db.query carts',
						start: 96,
						duration: 140,
					},
					{
						value: 'prices',
						label: 'pricing.quote',
						start: 240,
						duration: 136,
					},
				],
			},
			{
				value: 'payment',
				label: 'payments.charge',
				start: 400,
				duration: 470,
				children: [
					{ value: 'fraud', label: 'fraud.score', start: 410, duration: 120 },
					{
						value: 'gateway',
						label: 'gateway.capture',
						start: 540,
						duration: 310,
					},
				],
			},
			{ value: 'email', label: 'email.enqueue', start: 880, duration: 30 },
		],
	},
]

/** Nested spans: collapsed, expanded or with a span selected. */
export function WaterfallNested(props: {
	collapsed?: boolean
	selected?: string
}) {
	const spans = createWaterfallController()
	const [value, setValue] = createSignal<string | null>(props.selected ?? null)
	const [expanded, setExpanded] = createSignal<string[]>(
		props.collapsed ? [] : ['checkout', 'cart', 'payment'],
	)
	return (
		<div {...stylex.props(styles.column)}>
			<div {...stylex.props(styles.controls)}>
				<button
					type="button"
					onClick={() => spans.expandAll()}
					{...secondary()}
				>
					Expand all
				</button>
				<button
					type="button"
					onClick={() => spans.collapseAll()}
					{...secondary()}
				>
					Collapse all
				</button>
			</div>
			<Waterfall
				aria-label="Checkout trace"
				nameLabel="Span"
				items={trace}
				controller={spans}
				expanded={expanded()}
				onExpandedChange={(next) => setExpanded(next)}
				value={value()}
				onValueChange={(next) => setValue(next)}
				format={{ style: 'unit', unit: 'millisecond', unitDisplay: 'narrow' }}
			/>
			<Readout name="value" label="Value">
				{value() ?? 'null'}
			</Readout>
		</div>
	)
}

/** Selection reported once, with its reason. */
export function WaterfallReasons() {
	const [log, setLog] = createSignal<string[]>([])
	return (
		<div {...stylex.props(styles.column)}>
			<Waterfall
				aria-label="Checkout trace"
				items={trace}
				defaultExpanded={['checkout']}
				onValueChange={(next, details) =>
					setLog((all) => [...all, `value:${next}:${details.reason}`])
				}
				onExpandedChange={(next, details) =>
					setLog((all) => [
						...all,
						`expanded:${next.join('+')}:${details.reason}`,
					])
				}
			/>
			<Readout name="log">{log().join(' | ')}</Readout>
		</div>
	)
}

const dashboard: WaterfallData = [
	{
		value: 'render',
		label: 'render /dashboard',
		start: 0,
		duration: 1200,
		children: [
			{ value: 'session', label: 'session', start: 20, duration: 80 },
			{ value: 'metrics', label: 'metrics', start: 110, duration: 640 },
			{ value: 'alerts', label: 'alerts', start: 110, duration: 260 },
			{ value: 'html', label: 'stream html', start: 760, duration: 420 },
		],
	},
]
const full: [number, number] = [0, 1200]

/** `range`: zoom and pan; bars outside shrink to the edge. */
export function WaterfallZoom() {
	const [range, setRange] = createSignal(full)
	const zoom = (factor: number) => {
		const [start, end] = range()
		const center = (start + end) / 2
		const half = Math.min(((end - start) * factor) / 2, full[1] / 2)
		const from = Math.min(Math.max(full[0], center - half), full[1] - half * 2)
		setRange([from, from + half * 2])
	}
	return (
		<div {...stylex.props(styles.column)}>
			<div {...stylex.props(styles.controls)}>
				<button type="button" onClick={() => zoom(0.5)} {...secondary()}>
					Zoom in
				</button>
				<button type="button" onClick={() => zoom(2)} {...secondary()}>
					Zoom out
				</button>
				<button type="button" onClick={() => setRange(full)} {...secondary()}>
					Reset
				</button>
			</div>
			<Waterfall
				aria-label="Dashboard render"
				nameLabel="Span"
				items={dashboard}
				range={range()}
				defaultExpanded={['render']}
				defaultValue="metrics"
				marks={[{ time: 750, label: 'first byte' }]}
			/>
		</div>
	)
}

const jobs = 2000
const large: WaterfallDataItem[] = Array.from(
	{ length: jobs / 10 },
	(_, g) => ({
		value: `group-${g + 1}`,
		label: `group ${g + 1}`,
		start: g * 40,
		duration: 120,
		children: Array.from({ length: 10 }, (_, j) => ({
			value: `job-${g * 10 + j + 1}`,
			label: `job ${g * 10 + j + 1}`,
			start: g * 40 + j * 4,
			duration: 20 + ((g * 7 + j * 3) % 60),
		})),
	}),
)

/** A trace of 2,000 spans, only the open groups rendered, in a scroller. */
export function WaterfallLarge() {
	const trace = createWaterfallController()
	return (
		<div {...stylex.props(styles.column)}>
			<div {...stylex.props(styles.controls)}>
				<button
					type="button"
					onClick={() => trace.expandAll()}
					{...secondary()}
				>
					Expand all
				</button>
				<button
					type="button"
					onClick={() => trace.collapseAll()}
					{...secondary()}
				>
					Collapse all
				</button>
			</div>
			<ScrollArea styles={styles.scroller}>
				<ScrollAreaViewport styles={styles.fill}>
					<ScrollAreaContent>
						<Waterfall
							aria-label="Large trace"
							nameLabel="Span"
							items={large}
							controller={trace}
							columns={[
								{ label: 'Took', cell: (item) => `${item.duration} ms` },
							]}
						/>
					</ScrollAreaContent>
				</ScrollAreaViewport>
				<ScrollAreaScrollbar />
				<ScrollAreaScrollbar orientation="horizontal" />
				<ScrollAreaCorner />
			</ScrollArea>
		</div>
	)
}

/** Native attributes land on the treegrid; the header is optional. */
export function WaterfallNative() {
	const [keys, setKeys] = createSignal(0)
	return (
		<div {...stylex.props(styles.column)}>
			<Waterfall
				aria-label="Bare requests"
				data-testid="native-waterfall"
				id="native-waterfall"
				class="app-waterfall"
				style={{ '--app-mark': '1' }}
				onKeyDown={() => setKeys((n) => n + 1)}
				header={false}
				items={requests}
			/>
			<Readout name="keys">{keys()}</Readout>
		</div>
	)
}
