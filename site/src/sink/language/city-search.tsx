import { IconSearch } from '@celados/glaze/icons'
import {
	SegmentedControl,
	SegmentedControlItem,
} from '@celados/glaze/segmented-control'
import {
	brand,
	colors,
	font,
	motion,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { fuzzyScore, matchRanges, matchSegments } from '@ui-sdk/core/text-match'
import { createMemo, createSignal, createUniqueId, For, Show } from 'solid-js'

import { clockIn, createMinute, createUserLocale } from './shared'

const CITIES = [
	{ name: 'Santiago', country: 'Chile', zone: 'America/Santiago' },
	{ name: 'San Juan', country: 'Puerto Rico', zone: 'America/Puerto_Rico' },
	{ name: 'Santorini', country: 'Greece', zone: 'Europe/Athens' },
	{ name: 'Busan', country: 'South Korea', zone: 'Asia/Seoul' },
	{ name: 'Santa Marta', country: 'Colombia', zone: 'America/Bogota' },
	{ name: 'Saint Petersburg', country: 'Russia', zone: 'Europe/Moscow' },
	{ name: 'Kyoto', country: 'Japan', zone: 'Asia/Tokyo' },
	{ name: 'Reykjavík', country: 'Iceland', zone: 'Atlantic/Reykjavik' },
	{ name: 'São Paulo', country: 'Brazil', zone: 'America/Sao_Paulo' },
	{ name: 'Kraków', country: 'Poland', zone: 'Europe/Warsaw' },
	{ name: 'Marrakesh', country: 'Morocco', zone: 'Africa/Casablanca' },
	{ name: 'Tbilisi', country: 'Georgia', zone: 'Asia/Tbilisi' },
	{ name: 'Vancouver', country: 'Canada', zone: 'America/Vancouver' },
	{ name: 'Cape Town', country: 'South Africa', zone: 'Africa/Johannesburg' },
	{ name: 'Kathmandu', country: 'Nepal', zone: 'Asia/Kathmandu' },
	{ name: 'Hanoi', country: 'Vietnam', zone: 'Asia/Ho_Chi_Minh' },
	{ name: 'Auckland', country: 'New Zealand', zone: 'Pacific/Auckland' },
	{ name: 'Istanbul', country: 'Türkiye', zone: 'Europe/Istanbul' },
	{ name: 'Oaxaca', country: 'Mexico', zone: 'America/Mexico_City' },
	{ name: 'Tallinn', country: 'Estonia', zone: 'Europe/Tallinn' },
	{ name: 'Zanzibar', country: 'Tanzania', zone: 'Africa/Dar_es_Salaam' },
	{ name: 'Muscat', country: 'Oman', zone: 'Asia/Muscat' },
	{ name: 'Honolulu', country: 'Hawaii', zone: 'Pacific/Honolulu' },
	{ name: 'Montevideo', country: 'Uruguay', zone: 'America/Montevideo' },
]

const HQ = {
	name: 'Vercel HQ',
	country: 'San Francisco ▲',
	zone: 'America/Los_Angeles',
}
const citiesFor = (query: string) => {
	const typed = query.trim().toLowerCase()
	return typed.length >= 3 && 'vercel'.startsWith(typed)
		? [HQ, ...CITIES]
		: CITIES
}

type MatchMode = 'fuzzy' | 'startsWith' | 'contains'
const MODES: { value: MatchMode; label: string }[] = [
	{ value: 'fuzzy', label: 'Fuzzy' },
	{ value: 'startsWith', label: 'Starts with' },
	{ value: 'contains', label: 'Contains' },
]

const narrow = '@container (max-width: 440px)'

const s = stylex.create({
	find: {
		containerType: 'inline-size',
		display: 'flex',
		flexDirection: 'column',
		justifyContent: 'center',
		gap: 14,
		width: '100%',
		maxWidth: 540,
		alignSelf: 'stretch',
	},
	top: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: 12,
	},
	picked: {
		display: { default: null, [narrow]: 'none' },
		margin: 0,
		fontSize: typography.fontSize3,
		color: colors.mutedForeground,
		whiteSpace: 'nowrap',
	},
	pickedName: {
		fontVariationSettings: font.semibold,
		color: colors.cardForeground,
	},
	pickedTime: { fontFamily: font.mono, color: colors.cardForeground },
	field: {
		display: 'flex',
		alignItems: 'center',
		gap: 12,
		height: 54,
		paddingInline: 16,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: { default: colors.border, ':focus-within': brand.accent },
		borderRadius: shape.panel,
		backgroundColor: colors.card,
		color: colors.mutedForeground,
		boxShadow: {
			default: null,
			':focus-within': `0 0 0 3px color-mix(in oklab, ${brand.accent} 22%, transparent)`,
		},
		transitionProperty: 'border-color, box-shadow',
		transitionDuration: motion.moderateDuration,
	},
	input: {
		flex: 1,
		minWidth: 0,
		height: '100%',
		padding: 0,
		borderWidth: 0,
		backgroundColor: 'transparent',
		outline: 'none',
		color: colors.cardForeground,
		fontFamily: font.sans,
		fontSize: 22,
		letterSpacing: '-0.01em',
	},
	count: {
		fontFamily: font.mono,
		fontSize: typography.fontSize3,
		color: colors.mutedForeground,
		fontVariantNumeric: 'tabular-nums',
		whiteSpace: 'nowrap',
	},
	list: {
		display: 'flex',
		flexDirection: 'column',
		gap: 2,
		minHeight: 348,
		margin: 0,
		padding: 0,
		listStyle: 'none',
	},
	row: {
		display: 'grid',
		gridTemplateColumns: {
			default: 'minmax(0, 1fr) 64px 92px',
			[narrow]: 'minmax(0, 1fr) auto',
		},
		alignItems: 'center',
		gap: 16,
		minHeight: 48,
		paddingBlock: 6,
		paddingInline: 12,
		borderRadius: shape.container,
		cursor: 'default',
		backgroundColor: {
			default: null,
			':is([data-highlighted])': colors.hover,
		},
		transitionProperty: 'background-color',
		transitionDuration: motion.colorFade,
	},
	name: {
		minWidth: 0,
		overflow: 'hidden',
		fontSize: typography.fontSize6,
		fontVariationSettings: font.semibold,
		lineHeight: 1.3,
		whiteSpace: 'nowrap',
		textOverflow: 'ellipsis',
	},
	mark: {
		borderRadius: shape.mark,
		backgroundColor: `color-mix(in oklab, ${brand.accent} 22%, transparent)`,
		boxShadow: `inset 0 -2px 0 ${brand.accent}`,
		color: 'inherit',
	},
	country: {
		display: 'block',
		fontSize: typography.fontSize3,
		fontVariationSettings: font.normal,
		color: colors.mutedForeground,
	},
	score: {
		display: { default: null, [narrow]: 'none' },
		position: 'relative',
		height: 4,
		overflow: 'hidden',
		borderRadius: shape.round,
		backgroundColor: colors.tint,
	},
	scoreFill: {
		position: 'absolute',
		insetBlock: 0,
		insetInlineStart: 0,
		borderRadius: 'inherit',
		backgroundColor: brand.accent,
		transitionProperty: 'width',
		transitionDuration: motion.slowDuration,
	},
	time: {
		fontFamily: font.mono,
		fontSize: typography.fontSize5,
		lineHeight: 1.3,
		fontVariantNumeric: 'tabular-nums',
		textAlign: 'end',
	},
	offset: {
		display: 'block',
		fontFamily: font.sans,
		fontSize: typography.fontSize2,
		lineHeight: 1.3,
		color: colors.mutedForeground,
	},
	empty: {
		paddingBlock: 32,
		paddingInline: 12,
		color: colors.mutedForeground,
		textAlign: 'center',
	},
})

/** Type to rank the cities; arrows move the highlight, Enter picks. */
export default function CitySearch() {
	const [query, setQuery] = createSignal('san')
	const [mode, setMode] = createSignal<MatchMode>('fuzzy')
	const [active, setActive] = createSignal(0)
	const [picked, setPicked] = createSignal('Kyoto')
	const now = createMinute()
	const locale = createUserLocale()
	const id = createUniqueId()

	const results = createMemo(() =>
		citiesFor(query())
			.map((city) => ({
				city,
				score: fuzzyScore(city.name, query()),
				ranges: matchRanges(city.name, query(), mode()),
			}))
			.filter(({ score, ranges }) =>
				!query() ? true : mode() === 'fuzzy' ? score > 0 : ranges.length > 0,
			)
			.sort((a, b) => b.score - a.score)
			.slice(0, 7),
	)

	const pickedClock = () => {
		const city = [HQ, ...CITIES].find((item) => item.name === picked())
		return city ? clockIn(city.zone, now(), locale()) : null
	}

	function onKeyDown(event: KeyboardEvent) {
		if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
			event.preventDefault()
			const by = event.key === 'ArrowDown' ? 1 : -1
			setActive((index) =>
				Math.max(0, Math.min(results().length - 1, index + by)),
			)
		} else if (event.key === 'Enter' && results()[active()]) {
			event.preventDefault()
			setPicked(results()[active()].city.name)
		}
	}

	return (
		<div {...stylex.props(s.find)}>
			<div {...stylex.props(s.top)}>
				<SegmentedControl
					aria-label="Match mode"
					size="compact"
					value={mode()}
					onValueChange={(value) => {
						if (!value) return
						setMode(value)
						setActive(0)
					}}
				>
					<For each={MODES}>
						{(option) => (
							<SegmentedControlItem value={option.value} label={option.label} />
						)}
					</For>
				</SegmentedControl>
				<Show when={pickedClock()}>
					{(clock) => (
						<p aria-live="polite" {...stylex.props(s.picked)}>
							Next stop{' '}
							<strong {...stylex.props(s.pickedName)}>{picked()}</strong>{' '}
							<span {...stylex.props(s.pickedTime)}>{clock().time}</span>
						</p>
					)}
				</Show>
			</div>
			<label {...stylex.props(s.field)}>
				<IconSearch size={16} aria-hidden="true" />
				<input
					role="combobox"
					aria-label="Search cities"
					aria-expanded="true"
					aria-controls={`${id}-list`}
					aria-autocomplete="list"
					aria-activedescendant={
						results()[active()] ? `${id}-${active()}` : undefined
					}
					value={query()}
					spellcheck="false"
					onInput={(event) => {
						setQuery(event.currentTarget.value)
						setActive(0)
					}}
					onKeyDown={onKeyDown}
					{...stylex.props(s.input)}
				/>
				<span {...stylex.props(s.count)}>
					{results().length} of {CITIES.length}
				</span>
			</label>
			<ul
				role="listbox"
				id={`${id}-list`}
				aria-label="Cities"
				{...stylex.props(s.list)}
			>
				<For each={results()} keyed={(result) => result.city.name}>
					{(result, index) => (
						<li
							id={`${id}-${index()}`}
							role="option"
							aria-selected={index() === active() ? 'true' : 'false'}
							data-highlighted={index() === active() ? '' : undefined}
							onPointerMove={() => setActive(index())}
							onClick={() => setPicked(result().city.name)}
							{...stylex.props(s.row)}
						>
							<span {...stylex.props(s.name)}>
								<For
									each={matchSegments(result().city.name, result().ranges)}
									keyed={false}
								>
									{(segment) => (
										<Show when={segment().match} fallback={segment().text}>
											<mark {...stylex.props(s.mark)}>{segment().text}</mark>
										</Show>
									)}
								</For>
								<span {...stylex.props(s.country)}>
									{result().city.country}
								</span>
							</span>
							<span aria-hidden="true" {...stylex.props(s.score)}>
								<span
									{...stylex.props(s.scoreFill)}
									style={{ width: `${result().score * 100}%` }}
								/>
							</span>
							<span {...stylex.props(s.time)}>
								{clockIn(result().city.zone, now(), locale()).time}
								<small {...stylex.props(s.offset)}>
									{clockIn(result().city.zone, now(), locale()).offset}
								</small>
							</span>
						</li>
					)}
				</For>
				<Show when={!results().length}>
					<li {...stylex.props(s.empty)}>No city matches “{query()}”.</li>
				</Show>
			</ul>
		</div>
	)
}
