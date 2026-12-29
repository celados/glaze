// The home bento's own demos: FF's tile scenarios (app/components/bento-previews.tsx)
// built on Glaze, trimmed to a 300px tile row. A tile whose page example
// already fits reuses that example instead (see bento.tsx).
import {
	Accordion,
	AccordionHeader,
	AccordionItem,
	AccordionPanel,
	AccordionTrigger,
} from '@celados/glaze/accordion'
import { AreaChart } from '@celados/glaze/area-chart'
import {
	Autocomplete,
	AutocompleteContent,
	AutocompleteInput,
} from '@celados/glaze/autocomplete'
import { Badge } from '@celados/glaze/badge'
import {
	Banner,
	BannerAction,
	BannerActions,
	BannerDescription,
	BannerTitle,
} from '@celados/glaze/banner'
import { Calendar, type CalendarValue } from '@celados/glaze/calendar'
import {
	Card,
	CardGroup,
	CardHeader,
	CardMedia,
	CardTitle,
} from '@celados/glaze/card'
import {
	Carousel,
	CarouselContent,
	CarouselIndicatorGroup,
	CarouselItem,
	CarouselPlayToggle,
	CarouselViewport,
} from '@celados/glaze/carousel'
import { ChatMessage } from '@celados/glaze/chat-message'
import { ColorPicker } from '@celados/glaze/color-picker'
import {
	Command,
	CommandEmpty,
	CommandInput,
	CommandList,
	type CommandData,
} from '@celados/glaze/command'
import {
	IconBell,
	IconBrain,
	IconCircle,
	IconFolder,
	IconGlobe,
	IconHome,
	IconImage,
	IconInbox,
	IconLink,
	IconMoon,
	IconPalette,
	IconPencil,
	IconRotateCcw,
	IconSearch,
	IconShield,
	IconSquare,
} from '@celados/glaze/icons'
import { InputMessage } from '@celados/glaze/input-message'
import { KeyCaps } from '@celados/glaze/kbd'
import {
	Menu,
	MenuContent,
	MenuRadioGroup,
	MenuRadioItem,
	MenuTrigger,
} from '@celados/glaze/menu'
import { NavItem, NavMenu } from '@celados/glaze/nav-menu'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import {
	SegmentedControl,
	SegmentedControlItem,
} from '@celados/glaze/segmented-control'
import { Slider } from '@celados/glaze/slider'
import { button } from '@celados/glaze/stylex/button'
import { carouselStyle } from '@celados/glaze/stylex/carousel'
import { surface } from '@celados/glaze/stylex/surface'
import { text } from '@celados/glaze/stylex/text'
import { Switch } from '@celados/glaze/switch'
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from '@celados/glaze/table'
import {
	ThinkingStep,
	ThinkingStepDetails,
	ThinkingSteps,
	ThinkingStepsContent,
	ThinkingStepSource,
	ThinkingStepSources,
	ThinkingStepsHeader,
} from '@celados/glaze/thinking-steps'
import { Toc } from '@celados/glaze/toc'
import { Toggle, ToggleGroup } from '@celados/glaze/toggle'
import {
	colors,
	font,
	shape,
	size,
	typography,
} from '@celados/glaze/tokens.stylex'
import {
	Toolbar,
	ToolbarButton,
	ToolbarSeparator,
} from '@celados/glaze/toolbar'
import * as stylex from '@stylexjs/stylex'
import { createEffect, createSignal, For } from 'solid-js'

const s = stylex.create({
	w280: { width: '100%', maxWidth: 280 },
	// FF's shortcut sheet: one column on a phone, two from 640px.
	shortcuts: {
		display: 'grid',
		gridTemplateColumns: {
			default: 'minmax(0, 1fr)',
			'@media (min-width: 640px)': 'repeat(2, minmax(0, 1fr))',
		},
		columnGap: 40,
		rowGap: 12,
		width: '100%',
		maxWidth: 520,
	},
	shortcut: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: 16,
	},
	w300: { width: '100%', maxWidth: 300 },
	w380: { width: '100%', maxWidth: 380 },
	w420: { width: '100%', maxWidth: 420 },
	tocTile: { position: 'relative', width: '100%', height: '100%' },
	tocPane: { width: '100%', height: '100%' },
	tocArticle: {
		maxWidth: 384,
		paddingBlock: 32,
		paddingInlineStart: 64,
		paddingInlineEnd: 32,
	},
	tocHeading: { marginTop: 16, marginBottom: 4 },
	tocBody: { marginBlock: 0 },
	tocRail: {
		position: 'absolute',
		left: 24,
		top: '50%',
		transform: 'translateY(-50%)',
	},
	w440: { width: '100%', maxWidth: 440 },
	w520: { width: '100%', maxWidth: 520 },
	full: { width: '100%' },
	column: { display: 'flex', flexDirection: 'column', gap: 12 },
	gap4: { gap: 4 },
	gap32: { gap: 32 },
	row: {
		display: 'flex',
		flexWrap: 'wrap',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 8,
	},
	muted: {
		margin: 0,
		color: colors.mutedForeground,
		fontSize: size.text,
	},
	command: {
		display: 'flex',
		flexDirection: 'column',
		maxHeight: 440,
		overflow: 'hidden',
		borderRadius: shape.container,
	},
	// A whole app in miniature: the rail beside an empty main region.
	app: {
		display: 'flex',
		width: '100%',
		maxWidth: 620,
		height: { default: 360, '@container (min-width: 560px)': 460 },
		overflow: 'hidden',
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		borderRadius: shape.container,
		backgroundColor: colors.background,
	},
	rail: {
		display: 'flex',
		flexDirection: 'column',
		gap: 16,
		width: { default: '100%', '@container (min-width: 560px)': 224 },
		flexShrink: 0,
		padding: 8,
		boxSizing: 'border-box',
	},
	inset: {
		display: { default: 'none', '@container (min-width: 560px)': 'block' },
		flexGrow: 1,
		marginBlock: 8,
		marginInlineEnd: 8,
		borderRadius: shape.container,
		backgroundColor: colors.card,
		boxShadow: `0 0 0 1px ${colors.border}`,
	},
	workspace: {
		display: 'flex',
		alignItems: 'center',
		gap: 8,
		paddingInline: 8,
		paddingBlock: 6,
		fontSize: size.text,
		fontVariationSettings: font.semibold,
	},
	logo: {
		display: 'grid',
		placeItems: 'center',
		width: 20,
		height: 20,
		borderRadius: 6,
		backgroundColor: colors.foreground,
		color: colors.background,
		fontSize: 10,
	},
	groupLabel: {
		margin: 0,
		paddingInline: 8,
		paddingBlockEnd: 4,
		color: colors.mutedForeground,
		fontSize: typography.fontSize3,
	},
	slide: {
		display: 'grid',
		placeItems: 'center',
		height: 120,
		borderRadius: shape.panel,
		backgroundColor: colors.muted,
		color: colors.foreground,
		fontSize: size.title,
	},
	chartHead: {
		display: 'flex',
		alignItems: 'baseline',
		justifyContent: 'space-between',
		gap: 8,
	},
	stat: {
		margin: 0,
		fontSize: typography.fontSize7,
		lineHeight: typography.lineHeight7,
		fontVariationSettings: font.semibold,
		fontVariantNumeric: 'tabular-nums',
	},
})

export function InputMessagePreview() {
	const [value, setValue] = createSignal('')
	return (
		<div {...stylex.props(s.w440)}>
			<InputMessage
				value={value()}
				onValueChange={setValue}
				onSend={() => setValue('')}
				placeholderSuggestion="Why is every other input box so stiff?"
			/>
		</div>
	)
}

export function ColorPickerPreview() {
	return (
		<ColorPicker
			aria-label="Accent color"
			defaultValue="#6B97FF"
			swatches={[
				'#6B97FF',
				'#A78BFA',
				'#F472B6',
				'#FB923C',
				'#FACC15',
				'#34D399',
				'#22D3EE',
			]}
		/>
	)
}

const switches = [
	{ label: 'Notifications', on: true },
	{ label: 'Auto-update', on: false },
	{ label: 'Share analytics', on: true },
]

export function SwitchPreview() {
	return (
		<div {...stylex.props(s.column)}>
			<For each={switches}>
				{(item) => <Switch label={item.label} defaultChecked={item.on} />}
			</For>
		</div>
	)
}

const cards = [
	{ icon: IconCircle, title: 'Fluid motion' },
	{ icon: IconShield, title: 'Accessible' },
	{ icon: IconPalette, title: 'Yours to theme' },
	{ icon: IconMoon, title: 'Dark mode ready' },
]

/** A medium tile: four compact inline rows under one fluid hover. */
export function CardPreview() {
	return (
		<div {...stylex.props(s.w520)}>
			<CardGroup orientation="inline" fluidHover>
				<For each={cards}>
					{(item) => (
						<Card size="compact" label={item.title} onClick={() => {}}>
							<CardMedia icon={item.icon} />
							<CardHeader>
								<CardTitle>{item.title}</CardTitle>
							</CardHeader>
						</Card>
					)}
				</For>
			</CardGroup>
		</div>
	)
}

const commands: CommandData = [
	{
		type: 'group',
		label: 'Suggestions',
		items: [
			{ value: 'calendar', label: 'Calendar' },
			{ value: 'search', label: 'Search docs' },
			{ value: 'new', label: 'New project' },
		],
	},
	{ type: 'separator' },
	{
		type: 'group',
		label: 'Settings',
		items: [
			{
				value: 'profile',
				label: 'Profile',
				shortcut: 'mod+shift+p',
			},
			{
				value: 'preferences',
				label: 'Preferences',
				shortcut: 'mod+,',
			},
			{
				value: 'theme',
				label: 'Change theme…',
				items: [
					{ value: 'light', label: 'Light' },
					{ value: 'dark', label: 'Dark' },
				],
			},
		],
	},
]

export function CommandPreview() {
	return (
		<div {...surface({ level: 3 }, s.command, s.w520)}>
			<Command items={commands}>
				<CommandInput
					aria-label="Search commands"
					placeholder="Type a command or search…"
				/>
				<CommandEmpty>No results found.</CommandEmpty>
				<CommandList />
			</Command>
		</div>
	)
}

const places = [
	{ href: '/home', label: 'Home', icon: IconHome },
	{ href: '/inbox', label: 'Inbox', icon: IconInbox },
	{ href: '/projects', label: 'Projects', icon: IconFolder },
	{ href: '/alerts', label: 'Alerts', icon: IconBell },
]

const threads = [
	{ href: '/t/launch', label: 'Launch checklist', isNew: true },
	{ href: '/t/pricing', label: 'Pricing page copy', isUpdated: true },
	{ href: '/t/onboarding', label: 'Onboarding flow' },
	{ href: '/t/retro', label: 'Q4 retro notes' },
]

/** FF's sidebar tile on Glaze's NavMenu: a rail of places and threads. */
export function NavMenuPreview() {
	// The app's router owns the current route; the tile keeps it in a signal.
	const [route, setRoute] = createSignal('/inbox')
	const go = (href: string) => (event: MouseEvent) => {
		event.preventDefault()
		setRoute(href)
	}
	return (
		<div {...stylex.props(s.app)}>
			<div {...stylex.props(s.rail)}>
				<div {...stylex.props(s.workspace)}>
					<span aria-hidden="true" {...stylex.props(s.logo)}>
						A
					</span>
					Acme Inc
				</div>
				<NavMenu activeSlug={route()} aria-label="Places">
					<For each={places}>
						{(link, index) => (
							<NavItem
								index={index()}
								href={link.href}
								label={link.label}
								icon={link.icon}
								onClick={go(link.href)}
							/>
						)}
					</For>
				</NavMenu>
				<div>
					<p {...stylex.props(s.groupLabel)}>Threads</p>
					<NavMenu activeSlug={route()} aria-label="Threads">
						<For each={threads}>
							{(link, index) => (
								<NavItem
									index={index()}
									href={link.href}
									label={link.label}
									isNew={link.isNew}
									isUpdated={link.isUpdated}
									onClick={go(link.href)}
								/>
							)}
						</For>
					</NavMenu>
				</div>
			</div>
			<div aria-hidden="true" {...stylex.props(s.inset)} />
		</div>
	)
}

export function ChatMessagePreview() {
	return (
		<div {...stylex.props(s.column, s.gap4, s.w300)}>
			<ChatMessage from="user" size="compact" entrance={false}>
				Why is every other input box so stiff?
			</ChatMessage>
			<ChatMessage from="assistant" size="compact" entrance={false}>
				Because nothing about them moves with you.
			</ChatMessage>
		</div>
	)
}

export function ThinkingStepsPreview() {
	return (
		<div {...stylex.props(s.w380)}>
			<ThinkingSteps>
				<ThinkingStepsHeader>Research agent</ThinkingStepsHeader>
				<ThinkingStepsContent>
					<ThinkingStep icon={IconSearch} label="Searching profiles">
						<ThinkingStepSources>
							<ThinkingStepSource>x.com</ThinkingStepSource>
							<ThinkingStepSource>github.com</ThinkingStepSource>
						</ThinkingStepSources>
					</ThinkingStep>
					<ThinkingStep icon={IconGlobe} label="Reading portfolio">
						<ThinkingStepDetails
							summary="Explored 4 pages"
							details={[
								'Read about.html',
								'Read projects.html',
								'Read resume.pdf',
								'Read contact.html',
							]}
						/>
					</ThinkingStep>
					<ThinkingStep icon={IconSearch} label="Searching recent work">
						<ThinkingStepSources>
							<ThinkingStepSource>figma.com</ThinkingStepSource>
							<ThinkingStepSource>behance.net</ThinkingStepSource>
						</ThinkingStepSources>
					</ThinkingStep>
					<ThinkingStep
						icon={IconBrain}
						label="Analyzing results"
						description="Compiling findings into a summary."
						status="active"
						isLast
					/>
				</ThinkingStepsContent>
			</ThinkingSteps>
		</div>
	)
}

// Revenue over 30 days, on fixed dates at noon UTC so the server and every
// browser draw the same ticks.
const DAY = 24 * 60 * 60 * 1000
const START = Date.UTC(2026, 10, 1, 12)
const revenue = [
	120, 135, 110, 145, 138, 152, 160, 148, 155, 142, 168, 175, 162, 158, 172,
	185, 178, 165, 192, 188, 175, 198, 205, 192, 210, 218, 205, 225, 232, 240,
]
const revenueRows = revenue.map((value, i) => ({
	date: new Date(START + i * DAY),
	revenue: value * 100,
	costs: Math.round(value * 71),
}))

export function AreaChartPreview() {
	return (
		<div {...stylex.props(s.column, s.full)}>
			<div {...stylex.props(s.chartHead)}>
				<div>
					<p {...stylex.props(s.muted)}>Revenue, November</p>
					<p {...stylex.props(s.stat)}>$24,000</p>
				</div>
				<Badge variant="dot" color="success">
					+18%
				</Badge>
			</div>
			<AreaChart
				data={revenueRows}
				aspectRatio="16 / 10"
				grid={{ horizontal: true }}
				areas={[
					{
						dataKey: 'revenue',
						fill: 'var(--chart-line-primary)',
						fillOpacity: 0.3,
						fadeEdges: true,
					},
					{
						dataKey: 'costs',
						fill: 'var(--chart-line-secondary)',
						fillOpacity: 0.3,
						fadeEdges: true,
					},
				]}
				xAxis
				tooltip
			/>
		</div>
	)
}

export function SliderPreview() {
	const [opacity, setOpacity] = createSignal(60)
	const [volume, setVolume] = createSignal(50)
	return (
		<div {...stylex.props(s.column, s.gap32, s.w280)}>
			{/* A pip per step: tens keep them apart at 280px. */}
			<Slider
				label="Opacity"
				value={opacity()}
				onValueChange={setOpacity}
				step={10}
				format={(v) => `${v}%`}
			/>
			<Slider
				variant="scrubber"
				label="Volume"
				value={volume()}
				onValueChange={setVolume}
				format={(v) => `${v}%`}
			/>
		</div>
	)
}

/** FF's dropdown tile: a menu whose items keep the choice. */
export function MenuPreview() {
	const [sort, setSort] = createSignal('modified')
	const labels: Record<string, string> = {
		name: 'Name',
		modified: 'Last modified',
		size: 'Size',
		kind: 'Kind',
	}
	return (
		<Menu>
			<MenuTrigger
				render={(props) => (
					<button {...props} {...button({ variant: 'secondary' })}>
						Sort: {labels[sort()]}
					</button>
				)}
			/>
			<MenuContent>
				<MenuRadioGroup value={sort()} onValueChange={setSort}>
					<For each={Object.entries(labels)}>
						{([value, label]) => <MenuRadioItem value={value} label={label} />}
					</For>
				</MenuRadioGroup>
			</MenuContent>
		</Menu>
	)
}

/** Dismissed, the banner comes back after a beat so the tile is never empty. */
export function BannerPreview() {
	const [open, setOpen] = createSignal(true)
	createEffect(
		() => open(),
		(isOpen) => {
			if (isOpen) return
			const id = setTimeout(() => setOpen(true), 1200)
			return () => clearTimeout(id)
		},
	)
	return (
		<div {...stylex.props(s.w440)}>
			<Banner
				status="info"
				dismissible
				open={open()}
				onDismiss={() => setOpen(false)}
			>
				<BannerTitle>A new release is out</BannerTitle>
				<BannerDescription>
					Update @celados/glaze to pull the latest components.
				</BannerDescription>
				<BannerActions>
					<BannerAction variant="primary">Copy command</BannerAction>
					<BannerAction variant="ghost">Later</BannerAction>
				</BannerActions>
			</Banner>
		</div>
	)
}

export function SegmentedControlPreview() {
	const [range, setRange] = createSignal<string | null>('week')
	return (
		<SegmentedControl
			aria-label="Range"
			value={range()}
			onValueChange={setRange}
		>
			<SegmentedControlItem value="day" label="Day" />
			<SegmentedControlItem value="week" label="Week" />
			<SegmentedControlItem value="month" label="Month" />
		</SegmentedControl>
	)
}

const slides = ['Inbox', 'Drafts', 'Sent', 'Archive']

export function CarouselPreview() {
	return (
		<div {...stylex.props(s.w420)}>
			<Carousel aria-label="Mailboxes" defaultPlaying interval={2400}>
				<CarouselViewport>
					<CarouselContent>
						<For each={slides}>
							{(slide) => (
								<CarouselItem>
									<div {...stylex.props(s.slide)}>{slide}</div>
								</CarouselItem>
							)}
						</For>
					</CarouselContent>
				</CarouselViewport>
				<div {...carouselStyle().controls()}>
					<CarouselPlayToggle />
					<CarouselIndicatorGroup
						aria-label="Choose a mailbox"
						count={slides.length}
					/>
				</div>
			</Carousel>
		</div>
	)
}

// FF's TableOfContents tile: a short page with its rail in the left margin,
// scrolling edge to edge in the tile under its own fades. Rest on the rail
// for the list, click a section to scroll there. The headings' ids are the
// tile's own, so they never meet the docs page's.
const tocSections = [
	[
		'Springs',
		'Every motion runs on 1 of 3 springs, picked by how far it travels.',
	],
	['Quick exits', 'What leaves goes faster than it came, and never bounces.'],
	['Fluid hover', '1 highlight glides from row to row under your pointer.'],
	['Steady weight', 'A label gets heavier without moving the words around it.'],
	[
		'Surfaces',
		'Menus and cards stack on a ladder of surfaces, in light and in dark.',
	],
	[
		'4 layers',
		'Tokens, style functions, motion and a primitive, each yours to take.',
	],
] as const

export function TocPreview() {
	return (
		<div {...stylex.props(s.tocTile)}>
			<ScrollArea styles={s.tocPane}>
				<ScrollAreaViewport fade="vertical">
					<ScrollAreaContent>
						<article {...stylex.props(s.tocArticle)}>
							<For each={tocSections}>
								{([title, body], index) => (
									<>
										<h3
											id={`showcase-toc-${index()}`}
											{...text(
												{ role: 'body', weight: 'semibold' },
												s.tocHeading,
											)}
										>
											{title}
										</h3>
										<p {...text({ role: 'body', tone: 'muted' }, s.tocBody)}>
											{body}
										</p>
									</>
								)}
							</For>
						</article>
					</ScrollAreaContent>
				</ScrollAreaViewport>
				<ScrollAreaScrollbar />
			</ScrollArea>
			<Toc
				items={tocSections.map(([title], index) => ({
					id: `showcase-toc-${index}`,
					label: title,
				}))}
				styles={s.tocRail}
			/>
		</div>
	)
}

const buttons = [
	{ variant: 'primary', label: 'Primary' },
	{ variant: 'secondary', label: 'Secondary' },
	{ variant: 'tertiary', label: 'Tertiary' },
	{ variant: 'ghost', label: 'Ghost' },
] as const

export function ButtonPreview() {
	return (
		<div {...stylex.props(s.row)}>
			<For each={buttons}>
				{(item) => (
					<button
						type="button"
						{...button({ variant: item.variant, size: 'compact' })}
					>
						{item.label}
					</button>
				)}
			</For>
		</div>
	)
}

const people = [
	['Ada Park', 'Engineering', 'Active'],
	['Ben Ito', 'Design', 'Away'],
	['Cleo Ruiz', 'Product', 'Active'],
	['Dev Shah', 'Engineering', 'Invited'],
	['Eva Lund', 'Marketing', 'Active'],
	['Finn Cole', 'Support', 'Away'],
	['Gia Moreau', 'Design', 'Active'],
	['Hugo Berg', 'Finance', 'Invited'],
] as const

const statusColor = {
	Active: 'success',
	Away: 'warning',
	Invited: 'info',
} as const

export function TablePreview() {
	return (
		<div {...stylex.props(s.w520)}>
			<Table>
				<TableHeader>
					<TableRow>
						<TableHead>Name</TableHead>
						<TableHead>Team</TableHead>
						<TableHead>Status</TableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					<For each={people}>
						{([name, team, status], index) => (
							<TableRow index={index()}>
								<TableCell>{name}</TableCell>
								<TableCell>{team}</TableCell>
								<TableCell>
									<Badge variant="dot" color={statusColor[status]}>
										{status}
									</Badge>
								</TableCell>
							</TableRow>
						)}
					</For>
				</TableBody>
			</Table>
		</div>
	)
}

/** A fixed today: the home page is cached, so its demos never read the clock. */
const TODAY = Date.UTC(2026, 9, 16, 12)

/** TODAY plus `days`, as an ISO date. */
const isoDay = (days: number) =>
	new Date(TODAY + days * DAY).toISOString().slice(0, 10)

export function CalendarPreview() {
	const [range, setRange] = createSignal<CalendarValue>([isoDay(3), isoDay(8)])
	return (
		<Calendar
			mode="range"
			months={2}
			pageBy="page"
			size="compact"
			today={isoDay(0)}
			value={range()}
			onValueChange={setRange}
		/>
	)
}

const faq = [
	{
		value: 'start',
		title: 'Getting started',
		content:
			'Install the package and import each component from its own module.',
	},
	{
		value: 'styling',
		title: 'Styling',
		content:
			'The rows follow the shape and size themes, and every transition is a spring.',
	},
	{
		value: 'a11y',
		title: 'Accessibility',
		content: 'Each trigger is a button in a heading; Enter or Space opens it.',
	},
	{
		value: 'motion',
		title: 'Animation',
		content:
			'The panel springs to its measured height while its text fades in.',
	},
]

export function AccordionPreview() {
	return (
		<div {...stylex.props(s.w420)}>
			<Accordion defaultValue={['start']}>
				<For each={faq}>
					{(item) => (
						<AccordionItem value={item.value}>
							<AccordionHeader>
								<AccordionTrigger label={item.title} />
							</AccordionHeader>
							<AccordionPanel>{item.content}</AccordionPanel>
						</AccordionItem>
					)}
				</For>
			</Accordion>
		</div>
	)
}

// A canvas toolbar: history, one tool at a time, then inserts.
export function ToolbarPreview() {
	const [tool, setTool] = createSignal('rectangle')
	return (
		<Toolbar aria-label="Canvas">
			<ToolbarButton icon={IconRotateCcw} aria-label="Undo" />
			<ToolbarSeparator />
			<ToggleGroup
				value={[tool()]}
				onValueChange={([next]) => next && setTool(next)}
				deselectable={false}
				aria-label="Tool"
			>
				<Toggle value="rectangle" icon={IconSquare} aria-label="Rectangle" />
				<Toggle value="ellipse" icon={IconCircle} aria-label="Ellipse" />
				<Toggle value="draw" icon={IconPencil} aria-label="Draw" />
			</ToggleGroup>
			<ToolbarSeparator />
			<ToolbarButton icon={IconImage} aria-label="Insert image" />
			<ToolbarButton icon={IconLink} aria-label="Add link" />
			<ToolbarSeparator />
			<ToolbarButton label="Share" />
		</Toolbar>
	)
}

const shortcuts = [
	{ label: 'Search', keys: 'mod+k' },
	{ label: 'New page', keys: 'mod+n' },
	{ label: 'Toggle sidebar', keys: 'mod+b' },
	{ label: 'Command palette', keys: 'mod+shift+p' },
	{ label: 'Next tab', keys: 'ctrl+tab' },
	{ label: 'Move line up', keys: 'alt+arrowup' },
]

// A shortcuts sheet in 2 columns, drawn for the reader's platform.
export function KbdPreview() {
	return (
		<div {...stylex.props(s.shortcuts)}>
			<For each={shortcuts}>
				{(item) => (
					<div {...stylex.props(s.shortcut)}>
						<span {...text({ tone: 'muted' })}>{item.label}</span>
						<KeyCaps keys={item.keys} />
					</div>
				)}
			</For>
		</div>
	)
}

const componentNames = [
	'Accordion',
	'Badge',
	'Button',
	'Card',
	'CheckboxGroup',
	'ColorPicker',
	'Combobox',
	'Dialog',
	'Dropdown',
	'InputGroup',
	'RadioGroup',
	'Select',
	'Sidebar',
	'Slider',
	'Switch',
	'Table',
	'Tabs',
]

export function AutocompletePreview() {
	return (
		<div {...stylex.props(s.w280)}>
			<Autocomplete items={componentNames}>
				<AutocompleteInput
					placeholder="Find a component…"
					aria-label="Component"
					icon={IconSearch}
				/>
				<AutocompleteContent emptyText="No component matches." />
			</Autocomplete>
		</div>
	)
}
