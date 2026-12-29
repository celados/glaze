import * as stylex from '@stylexjs/stylex'
import { createSignal, For, onSettled } from 'solid-js'

import {
	IconLayoutGrid,
	IconListTodo,
	IconMessageSquare,
	IconUsers,
} from '../../src/components/icons'
import {
	createTabsController,
	Tabs,
	TabsList,
	TabsPanel,
	TabsTab,
	type TabsVariant,
} from '../../src/components/tabs'
import { colors, font, size } from '../../src/styles/tokens.stylex'
import { button } from '../../src/stylex/button'
import { Readout } from './input-story'

// Tabs on UI SDK (docs/ui-sdk-migration/components/tabs.md): each story is one of
// UI SDK's documented Tabs behaviors (node_modules/@ui-sdk/solid/docs/components/tabs.md)
// with Glaze's look.

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: 16, width: 480 },
	row: { display: 'flex', gap: 8, flexWrap: 'wrap' },
	panel: {
		margin: 0,
		fontFamily: font.sans,
		fontSize: size.body,
		lineHeight: 1.5,
		color: colors.mutedForeground,
	},
	field: {
		fontFamily: font.sans,
		fontSize: size.body,
		width: '100%',
		boxSizing: 'border-box',
	},
	// A phone's bottom bar: the panel above, the tabs under it.
	phone: {
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
		width: 320,
	},
})

const Text = (props: { children: string }) => (
	<p {...stylex.attrs(s.panel)}>{props.children}</p>
)

const pages = [
	{ value: 'overview', label: 'Overview', icon: IconLayoutGrid },
	{ value: 'tasks', label: 'Tasks', icon: IconListTodo },
	{ value: 'discussion', label: 'Discussion', icon: IconMessageSquare },
	{ value: 'members', label: 'Members', icon: IconUsers },
] as const

/**
 * `disabled`: Reports stays focusable for the arrow keys, but a press or Enter
 * leaves the current panel selected.
 */
export function TabsDisabled() {
	return (
		<div {...stylex.attrs(s.column)}>
			<Tabs defaultValue="overview">
				<TabsList aria-label="Dashboard">
					<TabsTab value="overview" label="Overview" />
					<TabsTab value="analytics" label="Analytics" />
					<TabsTab value="reports" label="Reports" disabled />
				</TabsList>
				<TabsPanel value="overview">
					<Text>Revenue, visitors and sign-ups for the last 30 days.</Text>
				</TabsPanel>
				<TabsPanel value="analytics">
					<Text>Where your visitors come from.</Text>
				</TabsPanel>
				<TabsPanel value="reports">
					<Text>Monthly reports are on the Pro plan.</Text>
				</TabsPanel>
			</Tabs>
		</div>
	)
}

/**
 * `activation="automatic"` on the subtle look (arrows select as they move) and
 * `loop={false}` (the arrows stop at either end).
 */
export function TabsKeyboard() {
	const ranges = ['Day', 'Week', 'Month', 'Year'] as const
	return (
		<div {...stylex.attrs(s.column)}>
			<Tabs defaultValue="Day" activation="automatic" loop={false}>
				<TabsList aria-label="Range">
					<For each={ranges}>
						{(range) => <TabsTab value={range} label={range} />}
					</For>
				</TabsList>
				<For each={ranges}>
					{(range) => (
						<TabsPanel value={range}>
							<Text>{`Visitors this ${range.toLowerCase()}.`}</Text>
						</TabsPanel>
					)}
				</For>
			</Tabs>
		</div>
	)
}

/**
 * `activation="manual"` on the underline look, whose default is automatic: an
 * app whose panels load data asynchronously selects on Enter or Space, so
 * arrowing past a tab does not start its load.
 */
export function TabsUnderlineManual() {
	const [loads, setLoads] = createSignal<string[]>([])
	return (
		<div {...stylex.attrs(s.column)}>
			<Tabs
				defaultValue="overview"
				variant="underline"
				activation="manual"
				onValueChange={(next) => next !== null && setLoads([...loads(), next])}
			>
				<TabsList aria-label="Reports">
					<For each={pages}>
						{(page) => <TabsTab value={page.value} label={page.label} />}
					</For>
				</TabsList>
				<For each={pages}>
					{(page) => (
						<TabsPanel value={page.value}>
							<Text>{`${page.label} report.`}</Text>
						</TabsPanel>
					)}
				</For>
			</Tabs>
			<Readout name="loads">{loads().join(', ') || 'none'}</Readout>
		</div>
	)
}

type Folder = 'inbox' | 'drafts' | 'sent' | 'archive'
const folders: readonly { value: Folder; label: string }[] = [
	{ value: 'inbox', label: 'Inbox' },
	{ value: 'drafts', label: 'Drafts' },
	{ value: 'sent', label: 'Sent' },
	{ value: 'archive', label: 'Archive' },
]

/**
 * Controlled `value` typed by the app (`Tabs<Folder>`), a `controller` driven
 * from outside, a refused change (`details.cancel()` on Archive) and `null`,
 * which selects nothing.
 */
export function TabsController() {
	const tabs = createTabsController<Folder>()
	const [value, setValue] = createSignal<Folder | null>('inbox')
	const [reason, setReason] = createSignal('none')
	return (
		<div {...stylex.attrs(s.column)}>
			<div {...stylex.attrs(s.row)}>
				<button
					type="button"
					{...button({ variant: 'secondary' })}
					onClick={() => tabs.select('sent')}
				>
					Show Sent
				</button>
				<button
					type="button"
					{...button({ variant: 'secondary' })}
					onClick={() => tabs.setValue(null)}
				>
					Select none
				</button>
			</div>
			<Tabs
				variant="underline"
				controller={tabs}
				value={value()}
				onValueChange={(next, details) => {
					setReason(details.reason)
					if (next === 'archive') return details.cancel()
					setValue(next)
				}}
			>
				<TabsList aria-label="Mail">
					<For each={folders}>
						{(folder) => <TabsTab value={folder.value} label={folder.label} />}
					</For>
				</TabsList>
				<For each={folders}>
					{(folder) => (
						<TabsPanel value={folder.value}>
							<Text>{`${folder.label} messages.`}</Text>
						</TabsPanel>
					)}
				</For>
			</Tabs>
			<Readout name="value">{value() ?? 'null'}</Readout>
			<Readout name="reason">{reason()}</Readout>
		</div>
	)
}

/** `keepMounted`: the Reply panel keeps its draft while Formatting shows. */
export function TabsKeepMounted() {
	return (
		<div {...stylex.attrs(s.column)}>
			<Tabs defaultValue="reply">
				<TabsList aria-label="Comment">
					<TabsTab value="reply" label="Reply" />
					<TabsTab value="formatting" label="Formatting" />
				</TabsList>
				<TabsPanel value="reply" keepMounted>
					<textarea aria-label="Message" rows={3} {...stylex.attrs(s.field)} />
				</TabsPanel>
				<TabsPanel value="formatting">
					<Text>Use **bold**, _italics_ and `code`.</Text>
				</TabsPanel>
			</Tabs>
		</div>
	)
}

/** `hiddenUntilFound`: find in page reaches the hidden panels' text. */
export function TabsFindInPage() {
	const policies = [
		{ value: 'shipping', label: 'Shipping', text: 'Orders leave in two days.' },
		{
			value: 'returns',
			label: 'Returns',
			text: 'Opened electronics carry a restocking fee.',
		},
	] as const
	return (
		<div {...stylex.attrs(s.column)}>
			<Tabs defaultValue="shipping" hiddenUntilFound variant="underline">
				<TabsList aria-label="Policies">
					<For each={policies}>
						{(policy) => <TabsTab value={policy.value} label={policy.label} />}
					</For>
				</TabsList>
				<For each={policies}>
					{(policy) => (
						<TabsPanel value={policy.value}>
							<Text>{policy.text}</Text>
						</TabsPanel>
					)}
				</For>
			</Tabs>
		</div>
	)
}

const current = () => location.hash.replace(/^#\//, '') || 'overview'

/** The page the hash names; updates on `hashchange`. */
function useRoute() {
	const [route, setRoute] = createSignal('overview')
	onSettled(() => {
		setRoute(current())
		const sync = () => setRoute(current())
		window.addEventListener('hashchange', sync)
		return () => window.removeEventListener('hashchange', sync)
	})
	return route
}

/**
 * Tabs that navigate (UI SDK "Links" and "Route Tabs"; was `TabsNav`): each tab
 * renders a link, and the value is derived from the route, so there is no
 * change handler. The "route" is the location hash. `router` owns each link as
 * a router `Link` does (no document load).
 */
export function TabsLinks(props: {
	variant: TabsVariant
	icons?: boolean
	router?: boolean
}) {
	const route = useRoute()
	return (
		<div {...stylex.attrs(s.column)}>
			<Tabs variant={props.variant} value={route()}>
				<TabsList aria-label="Project">
					<For each={pages}>
						{(page) => (
							<TabsTab
								value={page.value}
								label={page.label}
								icon={props.icons ? page.icon : undefined}
								render={(link) => <a {...link} href={`#/${page.value}`} />}
								onClick={(event) => {
									if (!props.router) return
									// A router Link takes only an uncancelled, unmodified
									// primary click; Cmd/Ctrl/Shift/Alt-click and the other
									// buttons stay the browser's (a new tab or window).
									if (
										event.defaultPrevented ||
										event.button !== 0 ||
										event.metaKey ||
										event.ctrlKey ||
										event.shiftKey ||
										event.altKey
									)
										return
									// Its own navigation, no document load. The route then
									// selects the tab.
									event.preventDefault()
									history.pushState(null, '', `#/${page.value}`)
									window.dispatchEvent(new HashChangeEvent('hashchange'))
								}}
							/>
						)}
					</For>
				</TabsList>
				<For each={pages}>
					{(page) => (
						<TabsPanel value={page.value}>
							<p data-key="page" {...stylex.attrs(s.panel)}>
								{route()}
							</p>
						</TabsPanel>
					)}
				</For>
			</Tabs>
		</div>
	)
}

/** Right to left: the arrows follow the reading direction, the bar its start. */
export function TabsRtl() {
	return (
		<div dir="rtl" {...stylex.attrs(s.column)}>
			<Tabs defaultValue="overview" variant="underline">
				<TabsList aria-label="RTL horizontal">
					<For each={pages}>
						{(page) => <TabsTab value={page.value} label={page.label} />}
					</For>
				</TabsList>
				<For each={pages}>
					{(page) => (
						<TabsPanel value={page.value}>
							<Text>{`${page.label} (right to left, horizontal).`}</Text>
						</TabsPanel>
					)}
				</For>
			</Tabs>
			<Tabs defaultValue="overview" variant="underline" orientation="vertical">
				<TabsList aria-label="RTL vertical">
					<For each={pages}>
						{(page) => <TabsTab value={page.value} label={page.label} />}
					</For>
				</TabsList>
				<For each={pages}>
					{(page) => (
						<TabsPanel value={page.value}>
							<Text>{`${page.label} (right to left).`}</Text>
						</TabsPanel>
					)}
				</For>
			</Tabs>
		</div>
	)
}

/**
 * The selected tab changes size while it stays selected: a longer label, and a
 * narrower frame that makes the list scroll. The indicator follows.
 */
export function TabsResize() {
	const [long, setLong] = createSignal(false)
	const [narrow, setNarrow] = createSignal(false)
	return (
		<div {...stylex.attrs(s.column)}>
			<div {...stylex.attrs(s.row)}>
				<button
					type="button"
					{...button({ variant: 'secondary' })}
					onClick={() => setLong(!long())}
				>
					Longer label
				</button>
				<button
					type="button"
					{...button({ variant: 'secondary' })}
					onClick={() => setNarrow(!narrow())}
				>
					Narrow frame
				</button>
			</div>
			<div
				data-testid="resize-frame"
				style={{ width: narrow() ? '200px' : '480px' }}
			>
				<Tabs defaultValue="tasks">
					<TabsList aria-label="Resizing">
						<TabsTab value="overview" label="Overview" />
						<TabsTab
							value="tasks"
							label={long() ? 'Tasks assigned to me' : 'Tasks'}
						/>
						<TabsTab value="members" label="Members" />
					</TabsList>
				</Tabs>
			</div>
		</div>
	)
}

/**
 * A bottom tab bar: the panels come first in the DOM, the list under them (the
 * order UI SDK's server rendering is measured on).
 */
export function TabsPanelsFirst() {
	return (
		<div {...stylex.attrs(s.phone)}>
			<Tabs defaultValue="tasks">
				<For each={pages}>
					{(page) => (
						<TabsPanel value={page.value}>
							<Text>{`${page.label} screen.`}</Text>
						</TabsPanel>
					)}
				</For>
				<TabsList aria-label="Sections">
					<For each={pages}>
						{(page) => (
							<TabsTab value={page.value} label={page.label} icon={page.icon} />
						)}
					</For>
				</TabsList>
			</Tabs>
		</div>
	)
}

/** Native attributes, handlers, `render` and `class` / `style` on the parts. */
export function TabsNativeProps() {
	const [view, setView] = createSignal('list')
	const [keys, setKeys] = createSignal('none')
	return (
		<div {...stylex.attrs(s.column)}>
			<Tabs
				value={view()}
				onValueChange={(next) => next !== null && setView(next)}
				data-testid="native-tabs"
				style={{ 'margin-inline-start': '2px' }}
			>
				<TabsList aria-label="Views" id="native-list">
					<TabsTab
						value="list"
						label="List"
						data-probe="list"
						onKeyDown={(event) => setKeys(event.key)}
					/>
					<TabsTab
						value="board"
						label="Board"
						data-probe="board"
						// Keeps UI SDK's arrow navigation off this tab.
						onKeyDown={(event) => {
							if (event.key.startsWith('Arrow')) event.preventDefault()
						}}
					/>
					<TabsTab
						value="table"
						label="Table"
						class={(state) => (state.selected ? 'app-selected' : 'app-idle')}
						render={(props) => <button {...props} data-testid="rendered-tab" />}
					/>
				</TabsList>
				<TabsPanel value="list" id="native-panel" data-probe="panel">
					<Text>List view.</Text>
				</TabsPanel>
			</Tabs>
			<Readout name="view">{view()}</Readout>
			<Readout name="keys">{keys()}</Readout>
		</div>
	)
}
