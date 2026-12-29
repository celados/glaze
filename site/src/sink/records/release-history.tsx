// Ported from vercel-labs/ui apps/docs/app/sink/tiles/records.tsx (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0): the React shell rewritten on Glaze's Timeline.
import { button } from '@celados/glaze/stylex/button'
import {
	createTimelineController,
	Timeline,
	TimelineItem,
	type TimelineStatus,
} from '@celados/glaze/timeline'
import {
	brand,
	colors,
	font,
	motion,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

type Release = {
	version: string
	dateTime: string
	date: string
	name: string
	summary: string
	commits: number
	status: TimelineStatus
}

const releases: Release[] = [
	{
		version: '3.0',
		dateTime: '2026-03-04',
		date: 'Mar 4',
		name: 'The rewrite',
		summary: 'A new sync engine and a sidebar you can collapse.',
		commits: 1204,
		status: 'complete',
	},
	{
		version: '3.1',
		dateTime: '2026-04-15',
		date: 'Apr 15',
		name: 'Shared links',
		summary: 'Links remember the folder they were opened from.',
		commits: 318,
		status: 'complete',
	},
	{
		version: '3.2',
		dateTime: '2026-06-02',
		date: 'Jun 2',
		name: 'Search in files',
		summary: "Search matches what's inside a file, not only its name.",
		commits: 402,
		status: 'complete',
	},
	{
		version: '3.3',
		dateTime: '2026-07-21',
		date: 'Jul 21',
		name: 'Resumable uploads',
		summary: 'Uploads pick up where they stopped after the network drops.',
		commits: 276,
		status: 'complete',
	},
	{
		version: '3.4',
		dateTime: '2026-09-08',
		date: 'Sep 8',
		name: 'Dark mode',
		summary: 'Follows your system, with sharper avatars and icons.',
		commits: 189,
		status: 'complete',
	},
	{
		version: '3.5',
		dateTime: '2026-11-12',
		date: 'Nov 12',
		name: 'Offline drafts',
		summary: "Write without a connection. Drafts sync when you're back.",
		commits: 441,
		status: 'current',
	},
	{
		version: '3.6',
		dateTime: '2027-01-20',
		date: 'Jan 20',
		name: 'Comments',
		summary: 'Threads on any line, with mentions and email replies.',
		commits: 97,
		status: 'upcoming',
	},
]

const latestRelease = '3.5'

const statusText = (status: TimelineStatus) =>
	status === 'current'
		? 'Latest'
		: status === 'upcoming'
			? 'Planned'
			: 'Shipped'

const rise = stylex.keyframes({
	from: { opacity: 0, translate: '0 4px' },
})

const current = ':is([data-status="current"] *)'

const s = stylex.create({
	root: {
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
		width: '100%',
		minWidth: 0,
	},
	card: {
		display: 'grid',
		gap: 2,
		paddingBlock: 10,
		paddingInline: 14,
		borderRadius: shape.container,
		backgroundColor: colors.card,
		boxShadow: `0 0 0 1px ${colors.border}`,
	},
	head: { display: 'flex', alignItems: 'center', gap: 8, height: 24 },
	version: {
		fontFamily: font.mono,
		fontSize: typography.fontSize3,
		fontVariationSettings: font.semibold,
		lineHeight: 1,
		color: colors.mutedForeground,
	},
	status: {
		paddingBlock: 3,
		paddingInline: 7,
		borderRadius: shape.round,
		backgroundColor: {
			default: colors.tint,
			[current]: `color-mix(in oklab, ${brand.accent} 16%, transparent)`,
		},
		fontSize: typography.fontSize2,
		fontVariationSettings: font.semibold,
		lineHeight: 1,
		color: {
			default: colors.mutedForeground,
			[current]: `color-mix(in oklab, ${brand.accent} 75%, ${colors.cardForeground})`,
		},
	},
	name: {
		marginTop: 4,
		marginBottom: 0,
		fontSize: typography.fontSize6,
		fontVariationSettings: font.semibold,
		letterSpacing: '-0.01em',
		animationName: rise,
		animationDuration: motion.slowDuration,
		animationTimingFunction: 'ease-out',
	},
	summary: {
		margin: 0,
		overflow: 'hidden',
		fontSize: typography.fontSize4,
		color: colors.mutedForeground,
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
	},
	meta: {
		marginInlineStart: 'auto',
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		fontVariantNumeric: 'tabular-nums',
		color: colors.mutedForeground,
	},
	timeline: { touchAction: 'pan-y', userSelect: 'none' },
	item: { cursor: 'pointer' },
})

/** Arrow keys, a click or a drag across the markers move through the versions. */
export default function ReleaseHistory() {
	const controller = createTimelineController()
	const [selected, setSelected] = createSignal(latestRelease)
	const release = () =>
		releases.find((candidate) => candidate.version === selected()) ??
		releases[0]!

	// A drag across the markers focuses the item under the pointer, and focus
	// selects it.
	const scrub = (event: PointerEvent) => {
		if (!event.buttons) return
		const item = document
			.elementFromPoint(event.clientX, event.clientY)
			?.closest<HTMLElement>('[data-slot="timeline-item"]')
		if (item && item !== document.activeElement) {
			item.focus({ preventScroll: true })
		}
	}

	return (
		<div {...stylex.attrs(s.root)}>
			<div {...stylex.attrs(s.card)} data-status={release().status}>
				<div {...stylex.attrs(s.head)}>
					<span {...stylex.attrs(s.version)}>v{release().version}</span>
					<span {...stylex.attrs(s.status)}>
						{statusText(release().status)}
					</span>
					<span {...stylex.attrs(s.meta)}>
						{release().date} · {release().commits.toLocaleString('en-US')}{' '}
						commits
					</span>
					<button
						type="button"
						{...button({ variant: 'ghost', size: 'compact' })}
						hidden={selected() === latestRelease}
						onClick={() => controller.focus(latestRelease)}
					>
						Jump to latest
					</button>
				</div>
				<For each={[release()]} keyed={(item) => item.version}>
					{(item) => <p {...stylex.attrs(s.name)}>{item().name}</p>}
				</For>
				<p {...stylex.attrs(s.summary)}>{release().summary}</p>
			</div>
			<Timeline
				orientation="horizontal"
				loop={false}
				controller={controller}
				aria-label="Releases"
				size="compact"
				styles={s.timeline}
				onPointerDown={scrub}
				onPointerMove={scrub}
			>
				<For each={releases}>
					{(item) => (
						<TimelineItem
							value={item.version}
							status={item.status}
							label={item.version}
							time={item.date}
							datetime={item.dateTime}
							{...stylex.attrs(s.item)}
							onFocus={() => setSelected(item.version)}
						/>
					)}
				</For>
			</Timeline>
		</div>
	)
}
