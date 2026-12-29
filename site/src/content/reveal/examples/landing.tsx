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
import { text } from '@celados/glaze/stylex/text'
import { Tabs, TabsList, TabsTab } from '@celados/glaze/tabs'
import { colors, font, shape } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For, onSettled, Show } from 'solid-js'

import '@celados/glaze/reveal.css'

// Tidepool, a made-up shared inbox, and its landing page. The header and
// footer sit outside the preset, so they stay put.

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
		height: 560,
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
	header: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		paddingBlock: 20,
		paddingInline: { default: 24, [sm]: 40 },
	},
	links: { display: 'flex', gap: 20 },
	wide: { display: { default: 'none', [sm]: 'inline' } },
	page: {
		display: 'flex',
		flexDirection: 'column',
		gap: 112,
		paddingInline: { default: 24, [sm]: 40 },
		paddingBottom: 112,
	},
	hero: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 12,
		paddingTop: 64,
		textAlign: 'center',
	},
	headline: {
		margin: 0,
		maxWidth: 512,
		fontSize: { default: 36, [sm]: 48 },
		lineHeight: { default: '40px', [sm]: '52px' },
		fontWeight: 'inherit',
		fontVariationSettings: font.bold,
		color: colors.foreground,
		textWrap: 'balance',
	},
	lead: { margin: 0, maxWidth: 384, textWrap: 'balance' },
	actions: { display: 'flex', gap: 8, paddingTop: 4 },
	// The product shot is on screen at first paint, so it belongs to the hero:
	// it plays on load with the copy.
	shot: {
		marginTop: 36,
		width: { default: 'calc(100% + 24px)', [sm]: 'calc(100% + 48px)' },
		overflow: 'hidden',
		pointerEvents: 'none',
		userSelect: 'none',
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		borderRadius: shape.container,
		backgroundColor: colors.background,
	},
	three: {
		display: 'grid',
		gridTemplateColumns: { default: '1fr', [sm]: 'repeat(3, 1fr)' },
		gap: 32,
	},
	feature: { display: 'flex', flexDirection: 'column', gap: 6 },
	numbers: {
		display: 'grid',
		gridTemplateColumns: 'repeat(3, 1fr)',
		gap: 24,
		paddingBlock: 40,
		textAlign: 'center',
		borderBlockWidth: 1,
		borderBlockStyle: 'solid',
		borderBlockColor: colors.border,
	},
	number: { display: 'flex', flexDirection: 'column', gap: 4 },
	big: {
		fontSize: 32,
		lineHeight: '38px',
		fontVariationSettings: font.bold,
		fontVariantNumeric: 'tabular-nums',
		color: colors.foreground,
	},
	center: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 16,
		textAlign: 'center',
	},
	quote: {
		margin: 0,
		maxWidth: 512,
		fontSize: 24,
		lineHeight: '32px',
		fontVariationSettings: font.semibold,
		color: colors.foreground,
	},
	column: { display: 'flex', flexDirection: 'column', gap: 24 },
	h4: {
		margin: 0,
		fontSize: 22,
		lineHeight: '28px',
		fontWeight: 'inherit',
		fontVariationSettings: font.bold,
		color: colors.foreground,
	},
	steps: { margin: 0, padding: 0, listStyle: 'none' },
	plans: {
		display: 'grid',
		gridTemplateColumns: { default: '1fr', [sm]: '1fr 1fr' },
		gap: 12,
		width: '100%',
	},
	plan: {
		display: 'flex',
		flexDirection: 'column',
		gap: 16,
		padding: 24,
		borderRadius: shape.container,
		backgroundColor: colors.muted,
	},
	perks: {
		display: 'flex',
		flexDirection: 'column',
		gap: 6,
		margin: 0,
		padding: 0,
		listStyle: 'none',
	},
	closing: {
		margin: 0,
		fontSize: 28,
		lineHeight: '34px',
		fontWeight: 'inherit',
		fontVariationSettings: font.bold,
		color: colors.foreground,
	},
	footer: {
		display: 'flex',
		justifyContent: 'space-between',
		paddingBlock: 20,
		paddingInline: { default: 24, [sm]: 40 },
		borderTopWidth: 1,
		borderTopStyle: 'solid',
		borderTopColor: colors.border,
	},
	// The app screen inside the product shot.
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
const features = [
	{
		title: '1 inbox',
		body: 'Support, sales, and billing in one list, sorted by who owes a reply.',
	},
	{
		title: 'Claim, then type',
		body: 'A name on the thread before the draft. Nobody answers twice.',
	},
	{
		title: 'Quiet nudges',
		body: 'A thread waiting 4 hours pings its owner once. Only its owner.',
	},
]
const numbers = [
	{ value: '40m', label: 'First reply' },
	{ value: '3×', label: 'Threads per agent' },
	{ value: '0', label: 'Double replies' },
]
const steps = [
	{
		title: 'Forward your address',
		body: 'Point support@ at Tidepool. Old threads come along.',
	},
	{
		title: 'Invite the team',
		body: 'Everyone sees the same inbox and who owns what.',
	},
	{
		title: 'Set your nudges',
		body: 'Pick how long a customer can wait before someone hears.',
	},
]
const plans = [
	{
		name: 'Starter',
		note: 'For a team of up to 3',
		price: '$0',
		perks: ['1 shared inbox', 'Claims and nudges', '30 days of history'],
	},
	{
		name: 'Team',
		note: 'Per seat, per month',
		price: '$12',
		perks: ['Unlimited inboxes', 'Shared drafts', 'Reports and CSV export'],
	},
]

/** The values each class sets, in 1 quiet row. */
const specs = {
	'reveal-landing': [
		['Spring', 'spring.slow'],
		['Rise', '12px'],
		['Scale', '0.94'],
		['Step', '0.1s'],
		['Scroll', '12–120px'],
	],
	'reveal-landing-subtle': [
		['Spring', 'spring.slow'],
		['Rise', '8px'],
		['Scale', '0.98'],
		['Step', '0.06s'],
		['Scroll', '8–60px'],
	],
}

/** The app, loaded: the product shot on the landing page. */
function AppScreen() {
	return (
		<div {...stylex.attrs(s.app)}>
			<aside {...stylex.attrs(s.aside)}>
				<span {...stylex.attrs(s.brand)}>
					<span {...stylex.attrs(s.logo)}>T</span>
					<span {...text({ weight: 'semibold' })}>Tidepool</span>
				</span>
				<nav {...stylex.attrs(s.nav)}>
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
				<span {...text({ role: 'caption', tone: 'muted' }, s.me)}>
					<span {...stylex.attrs(s.avatar)}>AL</span>
					Ana Lima
				</span>
			</aside>
			<div {...stylex.attrs(s.main)}>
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
				<div {...stylex.attrs(s.stats)}>
					<For each={stats}>
						{(stat) => (
							<div {...stylex.attrs(s.stat)}>
								<span {...text({ role: 'caption', tone: 'muted' })}>
									{stat.label}
								</span>
								<span {...stylex.attrs(s.statValue)}>{stat.value}</span>
							</div>
						)}
					</For>
				</div>
				<div {...stylex.attrs(s.threads)}>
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
			</div>
		</div>
	)
}

function LandingPage(props: { preset: string }) {
	// The preset class joins the container's StyleX class.
	const page = stylex.attrs(s.page)
	return (
		<div>
			<header {...text({ role: 'caption' }, s.header)}>
				<span {...text({ weight: 'bold' })}>Tidepool</span>
				<span {...text({ role: 'caption', tone: 'muted' }, s.links)}>
					<span {...stylex.attrs(s.wide)}>Product</span>
					<span {...stylex.attrs(s.wide)}>Pricing</span>
					<span {...text({ role: 'caption' })}>Sign in</span>
				</span>
			</header>
			<div {...page} class={[page.class, props.preset]}>
				<section {...stylex.attrs(s.hero)}>
					<span {...text({ role: 'caption', tone: 'muted' })}>
						The shared inbox for support teams
					</span>
					<h3 {...stylex.attrs(s.headline)}>Every email, answered once.</h3>
					<p {...text({ role: 'subtitle', tone: 'muted' }, s.lead)}>
						Claim a thread, reply together, and see who is waiting on you.
					</p>
					<div {...stylex.attrs(s.actions)}>
						<button type="button" tabindex={-1} {...button()}>
							Start free
						</button>
						<button
							type="button"
							tabindex={-1}
							{...button({ variant: 'secondary' })}
						>
							Book a demo
						</button>
					</div>
					<div aria-hidden="true" {...stylex.attrs(s.shot)}>
						<AppScreen />
					</div>
				</section>
				<section {...stylex.attrs(s.three)}>
					<For each={features}>
						{(feature) => (
							<div {...stylex.attrs(s.feature)}>
								<span {...text({ weight: 'semibold' })}>{feature.title}</span>
								<span {...text({ tone: 'muted' })}>{feature.body}</span>
							</div>
						)}
					</For>
				</section>
				<section {...stylex.attrs(s.numbers)}>
					<For each={numbers}>
						{(number) => (
							<div {...stylex.attrs(s.number)}>
								<span {...stylex.attrs(s.big)}>{number.value}</span>
								<span {...text({ role: 'caption', tone: 'muted' })}>
									{number.label}
								</span>
							</div>
						)}
					</For>
				</section>
				<section {...stylex.attrs(s.center)}>
					<p {...stylex.attrs(s.quote)}>
						“First reply went from 6 hours to 40 minutes. Nobody answers the
						same customer twice.”
					</p>
					<span {...text({ role: 'caption', tone: 'muted' })}>
						Ana Lima, Head of Support, Northwind
					</span>
				</section>
				<section {...stylex.attrs(s.column)}>
					<h4 {...stylex.attrs(s.h4)}>Live in an afternoon</h4>
					<ol {...stylex.attrs(s.steps, s.three)}>
						<For each={steps}>
							{(step, index) => (
								<li {...stylex.attrs(s.feature)}>
									<span
										{...text({ role: 'caption', tone: 'muted' }, s.tabular)}
									>
										{index() + 1}
									</span>
									<span {...text({ weight: 'semibold' })}>{step.title}</span>
									<span {...text({ tone: 'muted' })}>{step.body}</span>
								</li>
							)}
						</For>
					</ol>
				</section>
				<section {...stylex.attrs(s.center)}>
					<h4 {...stylex.attrs(s.h4)}>Simple pricing</h4>
					<div {...stylex.attrs(s.plans)}>
						<For each={plans}>
							{(plan) => (
								<div {...stylex.attrs(s.plan)}>
									<div {...stylex.attrs(s.feature)}>
										<span {...text({ weight: 'semibold' })}>{plan.name}</span>
										<span {...text({ role: 'caption', tone: 'muted' })}>
											{plan.note}
										</span>
									</div>
									<span {...stylex.attrs(s.big)}>{plan.price}</span>
									<ul {...text({ role: 'caption', tone: 'muted' }, s.perks)}>
										<For each={plan.perks}>{(perk) => <li>{perk}</li>}</For>
									</ul>
								</div>
							)}
						</For>
					</div>
				</section>
				<section {...stylex.attrs(s.center)}>
					<h4 {...stylex.attrs(s.closing)}>Answer once.</h4>
					<button type="button" tabindex={-1} {...button()}>
						Start free
					</button>
				</section>
			</div>
			<footer {...text({ role: 'caption', tone: 'muted' }, s.footer)}>
				<span>© Tidepool</span>
				<span {...stylex.attrs(s.links)}>
					<span>Privacy</span>
					<span>Terms</span>
				</span>
			</footer>
		</div>
	)
}

export default function RevealLanding() {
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
		mode() === 'Subtle' ? 'reveal-landing-subtle' : 'reveal-landing'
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
					aria-label="Tidepool landing page"
				>
					<ScrollAreaContent>
						<Show when={seen()}>
							{/* A fresh mount per run and per mode, as a navigation would. */}
							<For each={[`${preset()}-${run()}`]}>
								{() => <LandingPage preset={preset()} />}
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
