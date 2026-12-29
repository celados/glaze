import type { JSX } from '@solidjs/web'

import {
	IconCheck,
	IconClock,
	IconInbox,
	IconRotateCcw,
	IconSearch,
	IconUser,
} from '@celados/glaze/icons'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import { button, buttonStyle } from '@celados/glaze/stylex/button'
import { skeleton } from '@celados/glaze/stylex/skeleton'
import { text } from '@celados/glaze/stylex/text'
import { Tabs, TabsList, TabsTab } from '@celados/glaze/tabs'
import { colors, font, shape } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For, onSettled, Show } from 'solid-js'

import '@celados/glaze/reveal.css'

// Tidepool, a made-up shared inbox: the app itself, with real-world data.
// Every request takes its own time, drawn fresh on each replay, so blocks land
// in a different order each run. The sidebar is quick, each metric is its own
// request, and the threads are the slowest on average.

const sm = '@media (min-width: 640px)'

const s = stylex.create({
	demo: { display: 'flex', flexDirection: 'column', width: '100%' },
	bar: {
		display: 'flex',
		alignItems: 'center',
		gap: 12,
		padding: 12,
		borderBottomWidth: 1,
		borderBottomStyle: 'solid',
		borderBottomColor: `color-mix(in srgb, ${colors.border} 60%, transparent)`,
	},
	replay: { marginInlineStart: 'auto' },
	// The scroll box stands in for the window: a view() timeline binds to the
	// nearest scroller, the ScrollArea's viewport.
	scroller: {
		height: 500,
		backgroundColor: colors.background,
	},
	specs: {
		display: 'flex',
		flexWrap: 'wrap',
		columnGap: 40,
		rowGap: 12,
		paddingBlock: 16,
		paddingInline: { default: 16, [sm]: 24 },
		borderTopWidth: 1,
		borderTopStyle: 'solid',
		borderTopColor: `color-mix(in srgb, ${colors.border} 60%, transparent)`,
	},
	spec: { display: 'flex', flexDirection: 'column', gap: 2 },
	mono: { fontFamily: font.mono, whiteSpace: 'nowrap' },
	// The app screen.
	app: { display: 'flex', minHeight: 500, textAlign: 'left' },
	aside: {
		display: { default: 'none', [sm]: 'flex' },
		flexDirection: 'column',
		gap: 16,
		width: 192,
		flexShrink: 0,
		padding: 12,
		boxSizing: 'border-box',
		borderRightWidth: 1,
		borderRightStyle: 'solid',
		borderRightColor: colors.border,
	},
	brand: {
		display: 'flex',
		alignItems: 'center',
		gap: 8,
		paddingBlock: 4,
		paddingInline: 8,
	},
	logo: {
		display: 'grid',
		placeItems: 'center',
		width: 24,
		height: 24,
		borderRadius: 6,
		fontSize: 12,
		lineHeight: '16px',
		fontVariationSettings: font.bold,
		color: colors.background,
		backgroundColor: colors.foreground,
	},
	nav: { display: 'flex', flexDirection: 'column', gap: 2 },
	navItem: {
		display: 'flex',
		alignItems: 'center',
		gap: 8,
		paddingBlock: 6,
		paddingInline: 8,
		borderRadius: 6,
	},
	navActive: { backgroundColor: colors.muted, color: colors.foreground },
	glyph: { width: 16, height: 16, flexShrink: 0 },
	grow: { flexGrow: 1, minWidth: 0 },
	teams: { paddingTop: 16, paddingBottom: 6, paddingInline: 8 },
	dotBox: { display: 'grid', placeItems: 'center', width: 16, height: 16 },
	dot: {
		width: 6,
		height: 6,
		borderRadius: '50%',
		backgroundColor: colors.mutedForeground,
	},
	me: {
		display: 'flex',
		alignItems: 'center',
		gap: 8,
		marginTop: 'auto',
		paddingBlock: 4,
		paddingInline: 8,
	},
	avatar: {
		display: 'grid',
		placeItems: 'center',
		width: 24,
		height: 24,
		flexShrink: 0,
		borderRadius: '50%',
		fontSize: 10,
		lineHeight: '12px',
		backgroundColor: colors.muted,
	},
	main: {
		display: 'flex',
		flexDirection: 'column',
		gap: 24,
		flexGrow: 1,
		minWidth: 0,
		padding: 24,
		containerType: 'inline-size',
	},
	top: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: 16,
	},
	titles: { display: 'flex', flexDirection: 'column', minWidth: 0 },
	inbox: {
		fontSize: 20,
		lineHeight: '26px',
		fontVariationSettings: font.bold,
		color: colors.foreground,
	},
	tools: { display: 'flex', alignItems: 'center', gap: 8 },
	search: {
		display: { default: 'none', '@container (min-width: 32rem)': 'flex' },
		alignItems: 'center',
		gap: 8,
		width: 160,
		height: 28,
		paddingInline: 12,
		boxSizing: 'border-box',
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		borderRadius: 9999,
	},
	stats: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 },
	stat: {
		display: 'flex',
		flexDirection: 'column',
		gap: 4,
		padding: 16,
		borderRadius: shape.container,
		backgroundColor: colors.muted,
	},
	statValue: {
		fontSize: 24,
		lineHeight: '28px',
		fontVariationSettings: font.semibold,
		fontVariantNumeric: 'tabular-nums',
		color: colors.foreground,
	},
	threads: { display: 'flex', flexDirection: 'column' },
	thread: {
		display: 'flex',
		alignItems: 'center',
		gap: 12,
		paddingBlock: 10,
		borderTopWidth: { default: 1, ':first-child': 0 },
		borderTopStyle: 'solid',
		borderTopColor: colors.border,
	},
	unreadDot: {
		width: 6,
		height: 6,
		flexShrink: 0,
		borderRadius: '50%',
		backgroundColor: 'transparent',
	},
	unread: { backgroundColor: colors.foreground },
	initials: {
		display: 'grid',
		placeItems: 'center',
		width: 28,
		height: 28,
		flexShrink: 0,
		borderRadius: '50%',
		fontSize: 10,
		backgroundColor: colors.muted,
		color: colors.mutedForeground,
	},
	from: {
		width: 96,
		flexShrink: 0,
		overflow: 'hidden',
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
	},
	subject: {
		flexGrow: 1,
		minWidth: 0,
		overflow: 'hidden',
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
	},
	tag: {
		display: { default: 'none', '@container (min-width: 36rem)': 'inline' },
		flexShrink: 0,
		paddingInline: 8,
		fontSize: 11,
		lineHeight: '18px',
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		borderRadius: 9999,
		color: colors.mutedForeground,
	},
	time: {
		width: 36,
		flexShrink: 0,
		textAlign: 'right',
		fontVariantNumeric: 'tabular-nums',
	},
	tabular: { fontVariantNumeric: 'tabular-nums' },
	semibold: { fontVariationSettings: font.semibold },
	// 1 line of text as a skeleton: a box the line's height, so a block of
	// these is exactly as tall as the text it stands in for.
	line: { display: 'flex', alignItems: 'center', height: 16 },
	lineTall: { height: 28 },
	bone: { height: 10, backgroundColor: colors.hover },
	boneTall: { height: 20 },
	boneIcon: { width: 16, height: 16, borderRadius: 4 },
	boneAvatar: { width: 28, height: 28, flexShrink: 0, borderRadius: '50%' },
	boneTag: {
		display: { default: 'none', '@container (min-width: 36rem)': 'block' },
		width: 56,
		height: 20,
		flexShrink: 0,
		borderRadius: 9999,
	},
	boneEnd: { marginInlineStart: 'auto' },
	w: (width: string) => ({ width }),
	fade: (opacity: number) => ({ opacity }),
	gap: { width: 6, flexShrink: 0 },
})

const threads = [
	{
		from: 'Maya Chen',
		initials: 'MC',
		subject: 'Invoice 2041 is missing the VAT line',
		tag: 'Billing',
		time: '9:41',
		unread: true,
	},
	{
		from: 'Rafael Ortiz',
		initials: 'RO',
		subject: 'Can we move the onboarding call?',
		tag: 'Sales',
		time: '9:12',
		unread: true,
	},
	{
		from: 'Lena Park',
		initials: 'LP',
		subject: 'Card ending 4242 expires in May',
		tag: 'Billing',
		time: '8:55',
		unread: false,
	},
	{
		from: 'Ines Duarte',
		initials: 'ID',
		subject: 'Love the new export, one question',
		tag: 'Support',
		time: 'Mon',
		unread: false,
	},
	{
		from: 'Tom Becker',
		initials: 'TB',
		subject: 'SSO for the second workspace?',
		tag: 'Sales',
		time: 'Mon',
		unread: false,
	},
]
const stats = [
	{ label: 'Open', value: '38' },
	{ label: 'First reply', value: '42m' },
	{ label: 'Waiting', value: '5' },
]
const nav = [
	{ icon: IconInbox, label: 'Inbox', count: '38' },
	{ icon: IconUser, label: 'Assigned to me', count: '5' },
	{ icon: IconClock, label: 'Snoozed', count: '2' },
	{ icon: IconCheck, label: 'Done' },
]
const teams = ['Support', 'Billing', 'Sales']

/** The values each class sets, in 1 quiet row. */
const specs = {
	'reveal-product': [
		['Spring', 'spring.moderate'],
		['Rise', 'None'],
		['Scale', 'None'],
		['Step', '0.06s'],
		['Scroll', 'None'],
	],
	'reveal-product-subtle': [
		['Spring', 'spring.moderate'],
		['Rise', 'None'],
		['Scale', 'None'],
		['Step', '0.04s'],
		['Scroll', 'None'],
	],
}

type Ready = { sidebar: boolean; stats: boolean[]; threads: boolean }

const between = (min: number, max: number) => min + Math.random() * (max - min)

function Line(props: { width: string; tall?: boolean }) {
	return (
		<span {...stylex.attrs(s.line, props.tall && s.lineTall)}>
			<span
				{...skeleton(
					{ shape: 'line' },
					s.bone,
					props.tall && s.boneTall,
					s.w(props.width),
				)}
			/>
		</span>
	)
}

/**
 * A skeleton and its real block in 1 \`reveal-swap\` cell: the skeleton stays
 * mounted and fades out as the block fades in on top of it.
 */
function Swap(props: {
	ready: boolean
	skeleton: JSX.Element
	children: JSX.Element
}) {
	return (
		<div class="reveal-swap">
			{props.skeleton}
			<Show when={props.ready}>{props.children}</Show>
		</div>
	)
}

/** The app: a sidebar beside the preset, and a main column that takes it. */
function AppScreen(props: { preset: string; ready: Ready }) {
	// The preset class joins the main column's StyleX class.
	const main = stylex.attrs(s.main)
	return (
		<div {...stylex.attrs(s.app)}>
			<aside {...stylex.attrs(s.aside)}>
				<span {...stylex.attrs(s.brand)}>
					<span {...stylex.attrs(s.logo)}>T</span>
					<span {...text({ weight: 'semibold' })}>Tidepool</span>
				</span>
				<Swap
					ready={props.ready.sidebar}
					skeleton={
						<div
							aria-hidden="true"
							class={[stylex.attrs(s.nav).class, 'reveal-items']}
						>
							<For each={nav}>
								{(_, index) => (
									<span {...stylex.attrs(s.navItem)}>
										<span {...skeleton({}, s.bone, s.boneIcon)} />
										<Line width={['48px', '96px', '64px', '40px'][index()]!} />
									</span>
								)}
							</For>
							<span {...stylex.attrs(s.teams)}>
								<Line width="40px" />
							</span>
							<For each={teams}>
								{(_, index) => (
									<span {...stylex.attrs(s.navItem)}>
										<span {...skeleton({}, s.bone, s.boneIcon)} />
										<Line width={['56px', '48px', '40px'][index()]!} />
									</span>
								)}
							</For>
						</div>
					}
				>
					<nav class={[stylex.attrs(s.nav).class, 'reveal-items']}>
						<For each={nav}>
							{(item, index) => (
								<span
									{...text(
										{ role: 'caption', tone: 'muted' },
										s.navItem,
										index() === 0 && s.navActive,
									)}
								>
									<item.icon {...stylex.attrs(s.glyph)} aria-hidden="true" />
									<span {...stylex.attrs(s.grow)}>{item.label}</span>
									<span {...stylex.attrs(s.tabular)}>{item.count}</span>
								</span>
							)}
						</For>
						<span {...text({ role: 'caption', tone: 'muted' }, s.teams)}>
							Teams
						</span>
						<For each={teams}>
							{(team) => (
								<span {...text({ role: 'caption', tone: 'muted' }, s.navItem)}>
									<span {...stylex.attrs(s.dotBox)}>
										<span {...stylex.attrs(s.dot)} />
									</span>
									{team}
								</span>
							)}
						</For>
					</nav>
				</Swap>
				<span {...text({ role: 'caption', tone: 'muted' }, s.me)}>
					<span {...stylex.attrs(s.avatar)}>AL</span>
					Ana Lima
				</span>
			</aside>
			<main {...main} class={[main.class, props.preset]}>
				<div {...stylex.attrs(s.top)}>
					<div {...stylex.attrs(s.titles)}>
						<span {...stylex.attrs(s.inbox)}>Inbox</span>
						<span {...text({ role: 'caption', tone: 'muted' })}>
							38 open, 5 waiting on you
						</span>
					</div>
					<div {...stylex.attrs(s.tools)}>
						<span {...text({ role: 'caption', tone: 'muted' }, s.search)}>
							<IconSearch {...stylex.attrs(s.glyph)} aria-hidden="true" />
							Search
						</span>
						<button
							type="button"
							tabindex={-1}
							{...button({ size: 'compact' })}
						>
							New thread
						</button>
					</div>
				</div>
				{/* Each metric is its own request, so each card swaps on its own. */}
				<div class={[stylex.attrs(s.stats).class, 'reveal-items']}>
					<For each={stats}>
						{(stat, index) => (
							<Swap
								ready={props.ready.stats[index()]!}
								skeleton={
									<div aria-hidden="true" {...stylex.attrs(s.stat)}>
										<Line width="56px" />
										<Line width="40px" tall />
									</div>
								}
							>
								<div {...stylex.attrs(s.stat)}>
									<span {...text({ role: 'caption', tone: 'muted' })}>
										{stat.label}
									</span>
									<span {...stylex.attrs(s.statValue)}>{stat.value}</span>
								</div>
							</Swap>
						)}
					</For>
				</div>
				<Swap
					ready={props.ready.threads}
					skeleton={
						<div
							aria-hidden="true"
							class={[stylex.attrs(s.threads).class, 'reveal-items']}
						>
							<For each={threads}>
								{(_, index) => (
									<div {...stylex.attrs(s.thread)}>
										<span {...stylex.attrs(s.gap)} />
										<span {...skeleton({}, s.bone, s.boneAvatar)} />
										<Line width="80px" />
										<span {...stylex.attrs(s.grow)}>
											<Line width="100%" />
										</span>
										<span
											{...skeleton(
												{},
												s.bone,
												s.boneTag,
												s.fade(1 - index() * 0.05),
											)}
										/>
										<span {...stylex.attrs(s.boneEnd)}>
											<Line width="32px" />
										</span>
									</div>
								)}
							</For>
						</div>
					}
				>
					<div class={[stylex.attrs(s.threads).class, 'reveal-items']}>
						<For each={threads}>
							{(thread) => (
								<div {...stylex.attrs(s.thread)}>
									<span
										{...stylex.attrs(s.unreadDot, thread.unread && s.unread)}
									/>
									<span {...stylex.attrs(s.initials)}>{thread.initials}</span>
									<span
										{...text(
											{ role: 'caption' },
											s.from,
											thread.unread && s.semibold,
										)}
									>
										{thread.from}
									</span>
									<span
										{...text(
											{
												role: 'caption',
												tone: thread.unread ? 'default' : 'muted',
											},
											s.subject,
										)}
									>
										{thread.subject}
									</span>
									<span {...stylex.attrs(s.tag)}>{thread.tag}</span>
									<span {...text({ role: 'caption', tone: 'muted' }, s.time)}>
										{thread.time}
									</span>
								</div>
							)}
						</For>
					</div>
				</Swap>
			</main>
		</div>
	)
}

function ProductApp(props: { preset: string }) {
	const [ready, setReady] = createSignal<Ready>({
		sidebar: false,
		stats: stats.map(() => false),
		threads: false,
	})
	onSettled(() => {
		const land = (update: (r: Ready) => Ready, min: number, max: number) =>
			setTimeout(() => setReady(update), between(min, max))
		const timers = [
			land((r) => ({ ...r, sidebar: true }), 150, 450),
			...stats.map((_, i) =>
				land(
					(r) => ({ ...r, stats: r.stats.map((on, j) => on || j === i) }),
					400,
					1300,
				),
			),
			land((r) => ({ ...r, threads: true }), 700, 1600),
		]
		return () => timers.forEach(clearTimeout)
	})
	return <AppScreen preset={props.preset} ready={ready()} />
}

export default function RevealProduct() {
	const [mode, setMode] = createSignal<'Default' | 'Subtle'>('Default')
	const [run, setRun] = createSignal(0)
	// Plays only once half of it is on screen, so a visitor who scrolls to it
	// sees it run instead of its end state.
	const [seen, setSeen] = createSignal(false)
	let scroller!: HTMLDivElement
	onSettled(() => {
		const observer = new IntersectionObserver(
			(entries) => {
				if (entries.some((entry) => entry.isIntersecting)) {
					setSeen(true)
					observer.disconnect()
				}
			},
			{ threshold: 0.5 },
		)
		observer.observe(scroller)
		return () => observer.disconnect()
	})
	const preset = () =>
		mode() === 'Subtle' ? 'reveal-product-subtle' : 'reveal-product'
	const restart = () => scroller.scrollTo({ top: 0 })
	return (
		<div {...stylex.attrs(s.demo)}>
			<div {...stylex.attrs(s.bar)}>
				<Tabs
					value={mode()}
					onValueChange={(value) => {
						if (!value) return
						setMode(value)
						restart()
					}}
				>
					<TabsList aria-label="Intensity">
						<TabsTab value="Default" label="Default" />
						<TabsTab value="Subtle" label="Subtle" />
					</TabsList>
				</Tabs>
				<button
					type="button"
					onClick={() => {
						restart()
						setRun((n) => n + 1)
					}}
					{...button({ leadingIcon: true }, s.replay)}
				>
					<IconRotateCcw {...buttonStyle().icon()} />
					Replay
				</button>
			</div>
			{/* The page itself, edge to edge in the frame. */}
			<ScrollArea styles={s.scroller}>
				<ScrollAreaViewport
					ref={scroller}
					tabindex={0}
					role="region"
					aria-label="Tidepool inbox"
				>
					<ScrollAreaContent>
						<Show when={seen()}>
							{/* A fresh mount per run and per mode, as a navigation would. */}
							<For each={[`${preset()}-${run()}`]}>
								{() => <ProductApp preset={preset()} />}
							</For>
						</Show>
					</ScrollAreaContent>
				</ScrollAreaViewport>
				<ScrollAreaScrollbar />
			</ScrollArea>
			<div {...stylex.attrs(s.specs)}>
				<div {...stylex.attrs(s.spec)}>
					<span {...text({ role: 'caption', tone: 'muted' })}>Class</span>
					<span {...text({ role: 'caption' }, s.mono)}>.{preset()}</span>
				</div>
				<For each={specs[preset()]}>
					{([label, value]) => (
						<div {...stylex.attrs(s.spec)}>
							<span {...text({ role: 'caption', tone: 'muted' })}>{label}</span>
							<span {...text({ role: 'caption' }, s.mono)}>{value}</span>
						</div>
					)}
				</For>
			</div>
		</div>
	)
}
