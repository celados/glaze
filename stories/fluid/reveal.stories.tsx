import type { JSX } from '@solidjs/web'
import type { Meta } from 'storybook-solidjs-vite'

import * as stylex from '@stylexjs/stylex'
import { createSignal, For, onSettled, Show } from 'solid-js'

import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '../../src/components/scroll-area'
import { revealPresets, type RevealPresetName } from '../../src/reveal/presets'
import { colors, shape } from '../../src/styles/tokens.stylex'
import { button } from '../../src/stylex/button'
import { skeleton } from '../../src/stylex/skeleton'
import { text } from '../../src/stylex/text'
import { previewStory } from '../previews/preview-story'

// Reveal (Fluid Functionalism's `reveal`): `@celados/glaze/reveal.css`, plain
// CSS over the motion tiers, not a component. One class on a page's container
// reveals it on load and on scroll; `reveal-swap` and `reveal-items` hand a
// skeleton over to its data. The pages here are Tidepool, a made-up shared
// inbox, as on FF's docs page. A story's frame replays on "Replay" (a fresh
// mount, as a navigation would).
const meta = { title: 'Fluid/Reveal' } satisfies Meta

export default meta

const s = stylex.create({
	window: {
		display: 'flex',
		flexDirection: 'column',
		width: 880,
		maxWidth: '100%',
		borderRadius: shape.container,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		overflow: 'clip',
		backgroundColor: colors.background,
	},
	bar: {
		display: 'flex',
		alignItems: 'center',
		gap: 12,
		padding: 12,
		borderBottomWidth: 1,
		borderBottomStyle: 'solid',
		borderBottomColor: colors.border,
	},
	grow: { marginLeft: 'auto' },
	landingFrame: { height: 560 },
	productFrame: { height: 500 },
	specs: {
		display: 'flex',
		flexWrap: 'wrap',
		gap: 24,
		padding: 16,
		borderTopWidth: 1,
		borderTopStyle: 'solid',
		borderTopColor: colors.border,
	},
	spec: { display: 'flex', flexDirection: 'column', gap: 2 },
	mono: { fontFamily: 'ui-monospace, monospace' },
	// A landing page
	siteHeader: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		padding: '20px 40px',
	},
	siteBody: {
		display: 'flex',
		flexDirection: 'column',
		gap: 96,
		padding: '0 40px 96px',
	},
	hero: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 12,
		paddingTop: 56,
		textAlign: 'center',
	},
	actions: { display: 'flex', gap: 8, paddingTop: 4 },
	shot: {
		width: '100%',
		marginTop: 32,
		padding: 16,
		borderRadius: shape.container,
		backgroundColor: colors.muted,
	},
	shotInner: {
		overflow: 'clip',
		pointerEvents: 'none',
		borderRadius: shape.container,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		backgroundColor: colors.background,
	},
	features: {
		display: 'grid',
		gridTemplateColumns: 'repeat(3, 1fr)',
		gap: 32,
	},
	feature: { display: 'flex', flexDirection: 'column', gap: 6 },
	numbers: {
		display: 'grid',
		gridTemplateColumns: 'repeat(3, 1fr)',
		gap: 24,
		paddingBlock: 40,
		borderBlockWidth: 1,
		borderBlockStyle: 'solid',
		borderBlockColor: colors.border,
		textAlign: 'center',
	},
	stack: { display: 'flex', flexDirection: 'column', gap: 4 },
	quote: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 16,
		maxWidth: 520,
		marginInline: 'auto',
		textAlign: 'center',
	},
	plans: {
		display: 'grid',
		gridTemplateColumns: 'repeat(2, 1fr)',
		gap: 12,
	},
	plan: {
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
		padding: 24,
		borderRadius: shape.container,
		backgroundColor: colors.muted,
	},
	closing: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 20,
	},
	siteFooter: {
		display: 'flex',
		justifyContent: 'space-between',
		padding: '20px 40px',
		borderTopWidth: 1,
		borderTopStyle: 'solid',
		borderTopColor: colors.border,
	},
	// The app
	app: { display: 'flex', minHeight: 500, textAlign: 'left' },
	sidebar: {
		display: 'flex',
		flexDirection: 'column',
		gap: 16,
		width: 192,
		flexShrink: 0,
		padding: 12,
		borderRightWidth: 1,
		borderRightStyle: 'solid',
		borderRightColor: colors.border,
	},
	nav: { display: 'flex', flexDirection: 'column', gap: 2 },
	navRow: {
		display: 'flex',
		alignItems: 'center',
		gap: 8,
		padding: '6px 8px',
		borderRadius: shape.small,
	},
	navOn: { backgroundColor: colors.muted },
	dot: {
		width: 16,
		height: 16,
		borderRadius: 4,
		backgroundColor: colors.border,
	},
	main: {
		display: 'flex',
		flexDirection: 'column',
		flexGrow: 1,
		minWidth: 0,
		gap: 24,
		padding: 24,
	},
	mainHead: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
	},
	stats: {
		display: 'grid',
		gridTemplateColumns: 'repeat(3, 1fr)',
		gap: 12,
	},
	stat: {
		display: 'flex',
		flexDirection: 'column',
		gap: 4,
		padding: 16,
		borderRadius: shape.container,
		backgroundColor: colors.muted,
	},
	threads: { display: 'flex', flexDirection: 'column' },
	thread: {
		display: 'flex',
		alignItems: 'center',
		gap: 12,
		paddingBlock: 10,
		borderBottomWidth: 1,
		borderBottomStyle: 'solid',
		borderBottomColor: colors.border,
	},
	avatar: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		width: 28,
		height: 28,
		flexShrink: 0,
		borderRadius: '50%',
		backgroundColor: colors.muted,
	},
	from: { width: 96, flexShrink: 0 },
	subject: { flexGrow: 1, minWidth: 0 },
	// Skeleton sizes
	sk14: { height: 10, width: 56 },
	sk10: { height: 10, width: 40 },
	sk16: { height: 18, width: 40 },
	skRow: { height: 10, width: '100%' },
	skFrom: { height: 10, width: 80 },
	skTime: { height: 10, width: 32 },
	skIcon: { width: 16, height: 16, borderRadius: 4 },
	skAvatar: { width: 28 },
	// The standalone swap / items demos
	cardRow: { display: 'flex', gap: 16, padding: 24 },
	card: {
		display: 'flex',
		flexDirection: 'column',
		gap: 8,
		width: 240,
		padding: 16,
		borderRadius: shape.container,
		backgroundColor: colors.muted,
	},
	list: {
		display: 'flex',
		flexDirection: 'column',
		gap: 8,
		width: 320,
		padding: 24,
	},
	listRow: { display: 'flex', alignItems: 'center', gap: 12 },
	cell: { minWidth: 0 },
	// Fixed rail inside a reveal-landing hero
	fixedPage: {
		width: '100%',
		maxWidth: 720,
		marginInline: 'auto',
		display: 'flex',
		flexDirection: 'column',
		gap: 120,
		paddingBottom: 240,
	},
	fixedHero: {
		display: 'flex',
		flexDirection: 'column',
		gap: 16,
		paddingTop: 48,
	},
	fixedRail: {
		position: 'fixed',
		insetInlineStart: 24,
		top: '50%',
		transform: 'translateY(-50%)',
		display: 'flex',
		flexDirection: 'column',
		gap: 6,
		paddingBlock: 10,
		paddingInline: 12,
		borderRadius: shape.container,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		backgroundColor: colors.background,
		zIndex: 10,
	},
	fixedBlock: {
		minHeight: 360,
		padding: 32,
		borderRadius: shape.container,
		backgroundColor: colors.muted,
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
	},
})

/**
 * Adds reveal classes beside a StyleX element's own: Solid's spread replaces
 * `class`, so the two are joined here.
 */
const withClass = (reveal: string, ...styles: stylex.StyleXStyles[]) => {
	const attrs = stylex.props(...styles)
	return { ...attrs, class: `${reveal} ${attrs.class ?? ''}`.trim() }
}

// ---------------------------------------------------------------------------
// Tidepool's data
// ---------------------------------------------------------------------------

const threads = [
	{
		from: 'Maya Chen',
		initials: 'MC',
		subject: 'Invoice 2041 is missing the VAT line',
		time: '9:41',
		unread: true,
	},
	{
		from: 'Rafael Ortiz',
		initials: 'RO',
		subject: 'Can we move the onboarding call?',
		time: '9:12',
		unread: true,
	},
	{
		from: 'Lena Park',
		initials: 'LP',
		subject: 'Card ending 4242 expires in May',
		time: '8:55',
		unread: false,
	},
	{
		from: 'Ines Duarte',
		initials: 'ID',
		subject: 'Love the new export, one question',
		time: 'Mon',
		unread: false,
	},
	{
		from: 'Tom Becker',
		initials: 'TB',
		subject: 'SSO for the second workspace?',
		time: 'Mon',
		unread: false,
	},
]
const stats = [
	{ label: 'Open', value: '38' },
	{ label: 'First reply', value: '42m' },
	{ label: 'Waiting', value: '5' },
]
const nav = ['Inbox', 'Assigned to me', 'Snoozed', 'Done']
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
const plans = [
	{ name: 'Starter', note: 'For a team of up to 3', price: '$0' },
	{ name: 'Team', note: 'Per seat, per month', price: '$12' },
]

// ---------------------------------------------------------------------------
// The app screen: a sidebar beside the preset, a main column that takes it
// ---------------------------------------------------------------------------

type Ready = { sidebar: boolean; stats: boolean[]; threads: boolean }

/**
 * A skeleton and its real block in 1 `reveal-swap` cell. With no `ready` (the
 * landing page's product shot, not loading) the skeleton is skipped.
 */
function SwapCell(props: {
	ready: boolean | undefined
	skeleton: JSX.Element
	children: JSX.Element
}) {
	return (
		<Show when={props.ready !== undefined} fallback={props.children}>
			<div {...withClass('reveal-swap', s.cell)}>
				{props.skeleton}
				<Show when={props.ready}>{props.children}</Show>
			</div>
		</Show>
	)
}

function Sidebar(props: { ready?: boolean }) {
	const row = (label: string, on: () => boolean) => (
		<span {...stylex.props(s.navRow, on() && s.navOn)}>
			<span {...stylex.props(s.dot)} />
			<span {...text({ role: 'caption', tone: on() ? 'default' : 'muted' })}>
				{label}
			</span>
		</span>
	)
	return (
		<aside {...stylex.props(s.sidebar)}>
			<span {...text({ role: 'body', weight: 'semibold' })}>Tidepool</span>
			<SwapCell
				ready={props.ready}
				skeleton={
					<div aria-hidden="true" {...withClass('reveal-items', s.nav)}>
						<For each={[...nav, ...teams]}>
							{(label) => (
								<span {...stylex.props(s.navRow)}>
									<span {...skeleton({}, s.skIcon)} />
									<span {...skeleton({ shape: 'line' }, s.sk10)} />
									<span hidden>{label}</span>
								</span>
							)}
						</For>
					</div>
				}
			>
				<nav {...withClass('reveal-items', s.nav)}>
					<For each={nav}>{(label, i) => row(label, () => i() === 0)}</For>
					<For each={teams}>{(label) => row(label, () => false)}</For>
				</nav>
			</SwapCell>
		</aside>
	)
}

function Stat(props: { label: string; value: string }) {
	return (
		<div {...stylex.props(s.stat)}>
			<span {...text({ role: 'caption', tone: 'muted' })}>{props.label}</span>
			<span {...text({ role: 'heading' })}>{props.value}</span>
		</div>
	)
}

function Threads(props: { ready?: boolean }) {
	return (
		<SwapCell
			ready={props.ready}
			skeleton={
				<div aria-hidden="true" {...withClass('reveal-items', s.threads)}>
					<For each={threads}>
						{() => (
							<div {...stylex.props(s.thread)}>
								<span {...skeleton({ shape: 'circle' }, s.skAvatar)} />
								<span {...skeleton({ shape: 'line' }, s.skFrom)} />
								<span {...stylex.props(s.subject)}>
									<span {...skeleton({ shape: 'line' }, s.skRow)} />
								</span>
								<span {...skeleton({ shape: 'line' }, s.skTime)} />
							</div>
						)}
					</For>
				</div>
			}
		>
			<div {...withClass('reveal-items', s.threads)}>
				<For each={threads}>
					{(t) => (
						<div {...stylex.props(s.thread)}>
							<span {...stylex.props(s.avatar)}>
								<span {...text({ role: 'caption', tone: 'muted' })}>
									{t.initials}
								</span>
							</span>
							<span
								{...text(
									{
										role: 'caption',
										weight: t.unread ? 'semibold' : 'normal',
									},
									s.from,
								)}
							>
								{t.from}
							</span>
							<span
								{...text(
									{ role: 'caption', tone: t.unread ? 'default' : 'muted' },
									s.subject,
								)}
							>
								{t.subject}
							</span>
							<span {...text({ role: 'caption', tone: 'muted' })}>
								{t.time}
							</span>
						</div>
					)}
				</For>
			</div>
		</SwapCell>
	)
}

/**
 * The app. With `ready`, each data block shows its skeleton until it is ready;
 * without, the screen renders loaded. `class` goes on the main column, the
 * container of the preset.
 */
function AppScreen(props: { preset?: RevealPresetName; ready?: Ready }) {
	return (
		<div {...stylex.props(s.app)}>
			<Sidebar ready={props.ready?.sidebar} />
			<main {...withClass(props.preset ?? '', s.main)}>
				<div {...stylex.props(s.mainHead)}>
					<div {...stylex.props(s.stack)}>
						<span {...text({ role: 'title' })}>Inbox</span>
						<span {...text({ role: 'caption', tone: 'muted' })}>
							38 open, 5 waiting on you
						</span>
					</div>
					<span tabindex={-1} {...button({ variant: 'primary' })}>
						New thread
					</span>
				</div>
				<div {...withClass('reveal-items', s.stats)}>
					<For each={stats}>
						{(stat, i) => (
							<SwapCell
								ready={props.ready?.stats[i()]}
								skeleton={
									<div aria-hidden="true" {...stylex.props(s.stat)}>
										<span {...skeleton({ shape: 'line' }, s.sk14)} />
										<span {...skeleton({ shape: 'line' }, s.sk16)} />
									</div>
								}
							>
								<Stat label={stat.label} value={stat.value} />
							</SwapCell>
						)}
					</For>
				</div>
				<Threads ready={props.ready?.threads} />
			</main>
		</div>
	)
}

/**
 * Every request takes its own time, here fixed so a replay lands in the same
 * order: the sidebar first, then each metric, the threads last.
 */
function LoadingApp(props: { preset: RevealPresetName }) {
	const [ready, setReady] = createSignal<Ready>({
		sidebar: false,
		stats: stats.map(() => false),
		threads: false,
	})
	onSettled(() => {
		const land = (update: (r: Ready) => Ready, ms: number) =>
			setTimeout(() => setReady(update), ms)
		const timers = [
			land((r) => ({ ...r, sidebar: true }), 300),
			...stats.map((_, i) =>
				land(
					(r) => ({ ...r, stats: r.stats.map((on, j) => on || j === i) }),
					700 + i * 300,
				),
			),
			land((r) => ({ ...r, threads: true }), 1500),
		]
		return () => timers.forEach(clearTimeout)
	})
	return <AppScreen preset={props.preset} ready={ready()} />
}

// ---------------------------------------------------------------------------
// The landing page: nav and footer sit outside the preset
// ---------------------------------------------------------------------------

function LandingPage(props: { preset: RevealPresetName }) {
	return (
		<div>
			<header {...stylex.props(s.siteHeader)}>
				<span {...text({ role: 'body', weight: 'semibold' })}>Tidepool</span>
				<span {...text({ role: 'caption', tone: 'muted' })}>
					Product · Pricing · Sign in
				</span>
			</header>
			<div {...withClass(props.preset, s.siteBody)}>
				<section {...stylex.props(s.hero)}>
					<span {...text({ role: 'caption', tone: 'muted' })}>
						The shared inbox for support teams
					</span>
					<h3 {...text({ role: 'display' })}>Every email, answered once.</h3>
					<p {...text({ role: 'subtitle', tone: 'muted' })}>
						Claim a thread, reply together, and see who is waiting on you.
					</p>
					<div {...stylex.props(s.actions)}>
						<span {...button({ variant: 'primary' })}>Start free</span>
						<span {...button({ variant: 'secondary' })}>Book a demo</span>
					</div>
					{/* On screen at first paint, so it belongs to the hero: it plays on
					    load with the copy instead of waiting half revealed for a scroll. */}
					<div {...stylex.props(s.shot)}>
						<div aria-hidden="true" {...stylex.props(s.shotInner)}>
							<AppScreen />
						</div>
					</div>
				</section>
				<section {...stylex.props(s.features)}>
					<For each={features}>
						{(f) => (
							<div {...withClass('reveal-scroll', s.feature)}>
								<span {...text({ role: 'body', weight: 'semibold' })}>
									{f.title}
								</span>
								<span {...text({ role: 'body', tone: 'muted' })}>{f.body}</span>
							</div>
						)}
					</For>
				</section>
				<section {...stylex.props(s.numbers)}>
					<For each={numbers}>
						{(n) => (
							<div {...stylex.props(s.stack)}>
								<span {...text({ role: 'heading' })}>{n.value}</span>
								<span {...text({ role: 'caption', tone: 'muted' })}>
									{n.label}
								</span>
							</div>
						)}
					</For>
				</section>
				<section {...stylex.props(s.quote)}>
					<p {...text({ role: 'heading' })}>
						“First reply went from 6 hours to 40 minutes. Nobody answers the
						same customer twice.”
					</p>
					<span {...text({ role: 'caption', tone: 'muted' })}>
						Ana Lima, Head of Support, Northwind
					</span>
				</section>
				<section {...stylex.props(s.plans)}>
					<For each={plans}>
						{(plan) => (
							<div {...withClass('reveal-scroll', s.plan)}>
								<span {...text({ role: 'body', weight: 'semibold' })}>
									{plan.name}
								</span>
								<span {...text({ role: 'caption', tone: 'muted' })}>
									{plan.note}
								</span>
								<span {...text({ role: 'heading' })}>{plan.price}</span>
							</div>
						)}
					</For>
				</section>
				<section {...stylex.props(s.closing)}>
					<h4 {...text({ role: 'heading' })}>Answer once.</h4>
					<span {...button({ variant: 'primary' })}>Start free</span>
				</section>
			</div>
			<footer {...stylex.props(s.siteFooter)}>
				<span {...text({ role: 'caption', tone: 'muted' })}>© Tidepool</span>
				<span {...text({ role: 'caption', tone: 'muted' })}>
					Privacy · Terms
				</span>
			</footer>
		</div>
	)
}

// ---------------------------------------------------------------------------
// The window: the page in a scroll frame, Replay, and the preset's values
// ---------------------------------------------------------------------------

function Spec(props: { label: string; value: string }) {
	return (
		<div {...stylex.props(s.spec)}>
			<span {...text({ role: 'caption', tone: 'muted' })}>{props.label}</span>
			<span {...text({ role: 'caption' }, s.mono)}>{props.value}</span>
		</div>
	)
}

function Specs(props: { name: RevealPresetName }) {
	const p = () =>
		revealPresets[props.name] as (typeof revealPresets)[RevealPresetName] & {
			distance?: number
			scale?: number
			scroll?: number
			scrollStart?: number
		}
	return (
		<div data-testid="reveal-specs" {...stylex.props(s.specs)}>
			<Spec label="Class" value={`.${props.name}`} />
			<Spec label="Spring" value={`spring.${p().spring}`} />
			<Spec label="Rise" value={p().distance ? `${p().distance}px` : 'None'} />
			<Spec label="Scale" value={p().scale ? String(p().scale) : 'None'} />
			<Spec label="Step" value={`${p().step}s`} />
			<Spec
				label="Scroll"
				value={p().scroll ? `${p().scrollStart}–${p().scroll}px` : 'None'}
			/>
		</div>
	)
}

function Window(props: {
	name: RevealPresetName
	kind: 'landing' | 'product'
}) {
	const [run, setRun] = createSignal(0)
	let scroller: HTMLDivElement | undefined
	return (
		<div {...stylex.props(s.window)}>
			<div {...stylex.props(s.bar)}>
				<span {...text({ role: 'caption', tone: 'muted' })}>
					Scroll the page
				</span>
				<button
					type="button"
					data-testid="reveal-replay"
					{...button({}, s.grow)}
					onClick={() => {
						scroller?.scrollTo({ top: 0 })
						setRun((r) => r + 1)
					}}
				>
					Replay
				</button>
			</div>
			<ScrollArea
				styles={props.kind === 'landing' ? s.landingFrame : s.productFrame}
			>
				<ScrollAreaViewport
					ref={scroller}
					tabindex={0}
					data-testid="reveal-frame"
				>
					<ScrollAreaContent>
						{/* A fresh mount per run, keyed by the run number. */}
						<For each={[run()]}>
							{() =>
								props.kind === 'landing' ? (
									<LandingPage preset={props.name} />
								) : (
									<LoadingApp preset={props.name} />
								)
							}
						</For>
					</ScrollAreaContent>
				</ScrollAreaViewport>
				<ScrollAreaScrollbar />
			</ScrollArea>
			<Specs name={props.name} />
		</div>
	)
}

/** A page read once: the hero plays on load, each section rises on scroll. */
export const Landing = previewStory(() => (
	<Window name="reveal-landing" kind="landing" />
))

/** `-subtle`: a shorter rise, less scale, shorter steps. */
export const LandingSubtle = previewStory(() => (
	<Window name="reveal-landing-subtle" kind="landing" />
))

/**
 * The app: every block fades in on load, each metric and the threads swap from
 * their skeletons as data lands.
 */
export const Product = previewStory(() => (
	<Window name="reveal-product" kind="product" />
))

/** `-subtle`: shorter steps. */
export const ProductSubtle = previewStory(() => (
	<Window name="reveal-product-subtle" kind="product" />
))

/** `reveal-swap`: a skeleton and its block in 1 cell; the toggle lands the data. */
export const Swap = previewStory(() => {
	const [ready, setReady] = createSignal(false)
	return (
		<div>
			<div {...stylex.props(s.cardRow)}>
				<div {...withClass('reveal-swap', s.cell)} data-testid="reveal-swap">
					<div aria-hidden="true" {...stylex.props(s.card)}>
						<span {...skeleton({ shape: 'line' }, s.sk14)} />
						<span {...skeleton({ shape: 'line' }, s.sk16)} />
					</div>
					<Show when={ready()}>
						<div {...stylex.props(s.card)}>
							<span {...text({ role: 'caption', tone: 'muted' })}>
								First reply
							</span>
							<span {...text({ role: 'heading' })}>42m</span>
						</div>
					</Show>
				</div>
			</div>
			<button
				type="button"
				data-testid="reveal-toggle"
				{...button({})}
				onClick={() => setReady((r) => !r)}
			>
				{ready() ? 'Show skeleton' : 'Land the data'}
			</button>
		</div>
	)
})

/** `reveal-items`: the block stays still, its children arrive one by one. */
export const Items = previewStory(() => {
	const [run, setRun] = createSignal(0)
	return (
		<div>
			<For each={[run()]}>
				{() => (
					<div
						data-testid="reveal-items"
						{...withClass('reveal-items', s.list)}
					>
						<For each={threads}>
							{(t) => (
								<div {...stylex.props(s.listRow)}>
									<span {...stylex.props(s.avatar)}>
										<span {...text({ role: 'caption', tone: 'muted' })}>
											{t.initials}
										</span>
									</span>
									<span {...text({ role: 'caption' })}>{t.from}</span>
								</div>
							)}
						</For>
					</div>
				)}
			</For>
			<button
				type="button"
				{...button({})}
				onClick={() => setRun((r) => r + 1)}
			>
				Replay
			</button>
		</div>
	)
})

const railSections = ['Overview', 'Features', 'Numbers', 'Pricing']

/**
 * A `position: fixed` rail inside the hero of `reveal-landing-subtle` stays
 * pinned to the viewport as the page scrolls past the hero.
 */
export const FixedInHero = previewStory(() => (
	<main {...withClass('reveal-landing-subtle', s.fixedPage)}>
		<section {...stylex.props(s.fixedHero)}>
			<nav
				aria-label="On this page"
				data-testid="reveal-fixed-rail"
				{...stylex.props(s.fixedRail)}
			>
				<For each={railSections}>
					{(label, i) => (
						<span
							{...text({
								role: 'caption',
								tone: i() === 0 ? 'default' : 'muted',
							})}
						>
							§{i() + 1} {label}
						</span>
					)}
				</For>
			</nav>
			<span {...text({ role: 'caption', tone: 'muted' })}>
				The shared inbox for support teams
			</span>
			<h2 data-testid="reveal-hero-title" {...text({ role: 'display' })}>
				Every email, answered once.
			</h2>
			<p {...text({ role: 'subtitle', tone: 'muted' })}>
				Scroll down: the fixed rail inside the hero stays pinned to the viewport
				while later sections enter and leave on scroll.
			</p>
			<div data-testid="reveal-hero-card" {...stylex.props(s.fixedBlock)}>
				<span {...text({ role: 'heading' })}>Hero preview</span>
				<span {...text({ role: 'body', tone: 'muted' })}>
					The hero plays on load without leaving a transform on the first
					section, so fixed descendants stay attached to the viewport.
				</span>
			</div>
		</section>
		<For each={railSections.slice(1)}>
			{(title, i) => (
				<section
					data-testid={i() === 0 ? 'reveal-later-section' : undefined}
					{...stylex.props(s.fixedBlock)}
				>
					<h3 {...text({ role: 'heading' })}>{title}</h3>
					<p {...text({ role: 'body', tone: 'muted' })}>
						Section content revealed on scroll once the hero has passed.
					</p>
				</section>
			)}
		</For>
	</main>
))
