// Ported from vercel-labs/ui apps/docs/app/sink/tiles/records.tsx (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0): the React shell rewritten on Glaze's Switch, SegmentedControl and
// Slider, heard through UI SDK's observe.
import {
	SegmentedControl,
	SegmentedControlItem,
} from '@celados/glaze/segmented-control'
import { Slider } from '@celados/glaze/slider'
import { Switch } from '@celados/glaze/switch'
import {
	brand,
	colors,
	font,
	motion,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { elementOf, observe, type ObservedChange } from '@ui-sdk/solid/observe'
import { createSignal, createUniqueId, For, onSettled, Show } from 'solid-js'

type Change = ObservedChange & { at: number }

const quietTime = (hour: number) =>
	`${Math.floor(hour) % 24}:${hour % 1 ? '30' : '00'}`

const shownValue = (change: ObservedChange, value: unknown) =>
	typeof value === 'boolean'
		? value
			? 'on'
			: 'off'
		: change.component === 'slider' && typeof value === 'number'
			? quietTime(value)
			: String(value)

const flash = stylex.keyframes({
	from: {
		boxShadow: `0 0 0 4px color-mix(in oklab, ${brand.accent} 45%, transparent)`,
	},
})
const pulse = stylex.keyframes({ '50%': { opacity: 0.35 } })
const rise = stylex.keyframes({
	from: { opacity: 0, translate: '0 4px' },
})

const s = stylex.create({
	root: {
		display: 'flex',
		flexDirection: 'column',
		gap: 14,
		alignSelf: 'stretch',
		width: '100%',
		minWidth: 0,
		minHeight: 0,
	},
	prefs: {
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
		padding: 14,
		borderRadius: shape.panel,
		backgroundColor: colors.card,
		boxShadow: `0 0 0 1px ${colors.border}`,
	},
	pref: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: 10,
	},
	prefName: {
		fontSize: typography.fontSize4,
		fontVariationSettings: font.semibold,
	},
	flash: {
		animationName: { default: null, ':is([data-flash])': flash },
		animationDuration: '700ms',
		animationTimingFunction: 'ease-out',
	},
	feed: {
		display: 'flex',
		flexDirection: 'column',
		gap: 6,
		flex: 1,
		minHeight: 0,
	},
	feedTitle: {
		display: 'flex',
		alignItems: 'center',
		gap: 7,
		paddingInline: 2,
		fontSize: typography.fontSize3,
		fontVariationSettings: font.semibold,
		color: colors.mutedForeground,
	},
	live: {
		width: 7,
		height: 7,
		borderRadius: shape.round,
		backgroundColor: brand.accent,
		animationName: pulse,
		animationDuration: '1.8s',
		animationTimingFunction: 'ease-in-out',
		animationIterationCount: 'infinite',
	},
	list: {
		display: 'flex',
		flexDirection: 'column',
		gap: 6,
		margin: 0,
		padding: 0,
		overflow: 'hidden',
		listStyle: 'none',
	},
	item: {
		display: 'grid',
		gridTemplateColumns: 'minmax(0, 1fr) auto',
		columnGap: 8,
		rowGap: 1,
		paddingBlock: 7,
		paddingInline: 10,
		borderRadius: shape.container,
		backgroundColor: colors.card,
		boxShadow: `0 0 0 1px ${colors.border}`,
		animationName: rise,
		animationDuration: motion.slowDuration,
		animationTimingFunction: 'ease-out',
	},
	label: {
		overflow: 'hidden',
		fontSize: typography.fontSize3,
		fontVariationSettings: font.semibold,
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
	},
	values: {
		display: 'flex',
		gap: 5,
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		fontVariantNumeric: 'tabular-nums',
		color: colors.mutedForeground,
	},
	to: { color: colors.cardForeground, fontWeight: 'inherit' },
	source: {
		gridColumn: '1 / -1',
		fontSize: typography.fontSize2,
		color: colors.mutedForeground,
	},
	empty: {
		margin: 0,
		paddingBlock: 14,
		paddingInline: 12,
		borderWidth: 1,
		borderStyle: 'dashed',
		borderColor: colors.border,
		borderRadius: shape.panel,
		fontSize: typography.fontSize4,
		textAlign: 'center',
		color: colors.mutedForeground,
	},
})

/** Every change in the panel, who made it and how, as it happens. */
export default function ActivityFeed() {
	let root!: HTMLDivElement
	const digestLabel = createUniqueId()
	const [changes, setChanges] = createSignal<Change[]>([])

	onSettled(() => {
		let count = 0
		const timers = new Set<number>()
		const stop = observe(
			(change) => {
				setChanges((current) =>
					[{ ...change, at: ++count }, ...current].slice(0, 5),
				)
				const element = elementOf(change.ref)
				if (!element) return
				element.removeAttribute('data-flash')
				void element.offsetWidth
				element.setAttribute('data-flash', '')
				const timer = window.setTimeout(() => {
					element.removeAttribute('data-flash')
					timers.delete(timer)
				}, 700)
				timers.add(timer)
			},
			{ within: () => root },
		)
		return () => {
			stop()
			timers.forEach((timer) => window.clearTimeout(timer))
		}
	})

	return (
		<div ref={root} {...stylex.attrs(s.root)}>
			<div {...stylex.attrs(s.prefs)}>
				<div {...stylex.attrs(s.pref)}>
					<span {...stylex.attrs(s.prefName)} id={digestLabel}>
						Email digest
					</span>
					<Switch
						aria-labelledby={digestLabel}
						size="compact"
						defaultChecked
						styles={s.flash}
					/>
				</div>
				<div {...stylex.attrs(s.pref)}>
					<span {...stylex.attrs(s.prefName)}>Send</span>
					<SegmentedControl
						aria-label="Send"
						size="compact"
						defaultValue="Daily"
						styles={s.flash}
					>
						<SegmentedControlItem value="Daily" label="Daily" />
						<SegmentedControlItem value="Weekly" label="Weekly" />
					</SegmentedControl>
				</div>
				<Slider
					label="Quiet after"
					defaultValue={21}
					min={18}
					max={24}
					step={0.5}
					format={quietTime}
					size="compact"
					styles={s.flash}
				/>
			</div>
			<div {...stylex.attrs(s.feed)}>
				<span {...stylex.attrs(s.feedTitle)}>
					<span {...stylex.attrs(s.live)} aria-hidden="true" />
					Changes
				</span>
				<Show
					when={changes().length}
					fallback={<p {...stylex.attrs(s.empty)}>Change a setting.</p>}
				>
					<ol {...stylex.attrs(s.list)}>
						<For each={changes()} keyed={(change) => change.at}>
							{(change) => (
								<li {...stylex.attrs(s.item)}>
									<span {...stylex.attrs(s.label)}>{change().label}</span>
									<span {...stylex.attrs(s.values)}>
										<s>{shownValue(change(), change().previous)}</s>
										<span aria-label="to">→</span>
										<strong {...stylex.attrs(s.to)}>
											{shownValue(change(), change().value)}
										</strong>
									</span>
									<span {...stylex.attrs(s.source)}>
										{change().source} · {change().reason}
									</span>
								</li>
							)}
						</For>
					</ol>
				</Show>
			</div>
		</div>
	)
}
