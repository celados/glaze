import type { IconUser } from '@celados/glaze/icons'

import {
	Combobox,
	ComboboxContent,
	ComboboxInput,
	ComboboxItem,
	createComboboxController,
	type ComboboxController,
} from '@celados/glaze/combobox'
import { Field, FieldLabel } from '@celados/glaze/field'
import {
	IconArrowUpRight,
	IconPin,
	IconRepeat,
	IconSearch,
} from '@celados/glaze/icons'
import {
	SegmentedControl,
	SegmentedControlItem,
} from '@celados/glaze/segmented-control'
import { button, buttonStyle } from '@celados/glaze/stylex/button'
import { colors, shape, typography } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { Button } from '@ui-sdk/solid/button'
import { createSignal, For } from 'solid-js'

import { wait } from './shared'

const airports = [
	{ code: 'SFO', city: 'San Francisco', country: 'United States' },
	{ code: 'SEA', city: 'Seattle', country: 'United States' },
	{ code: 'JFK', city: 'New York', country: 'United States' },
	{ code: 'MEX', city: 'Mexico City', country: 'Mexico' },
	{ code: 'CDG', city: 'Paris', country: 'France' },
	{ code: 'AMS', city: 'Amsterdam', country: 'Netherlands' },
	{ code: 'KEF', city: 'Reykjavík', country: 'Iceland' },
	{ code: 'CPT', city: 'Cape Town', country: 'South Africa' },
	{ code: 'ICN', city: 'Seoul', country: 'South Korea' },
	{ code: 'SYD', city: 'Sydney', country: 'Australia' },
]
const airportLabel = (code: string | null) => {
	const airport = airports.find((item) => item.code === code)
	return airport ? `${airport.city} (${airport.code})` : ''
}

const s = stylex.create({
	root: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'flex-start',
		gap: 12,
		width: '100%',
	},
	bar: {
		display: 'flex',
		alignItems: 'flex-end',
		gap: 8,
		width: '100%',
		padding: 10,
		borderRadius: shape.panel,
		backgroundColor: colors.card,
		boxShadow: `inset 0 0 0 1px ${colors.border}`,
	},
	field: { flex: 1, minWidth: 0 },
	status: {
		minHeight: 18,
		margin: 0,
		paddingInlineStart: 4,
		fontSize: typography.fontSize4,
		lineHeight: 1.35,
		color: colors.mutedForeground,
	},
})

function AirportField(props: {
	label: string
	icon: typeof IconUser
	value: string | null
	query: string
	onValueChange: (value: string | null) => void
	onQueryChange: (query: string) => void
	controller?: ComboboxController<string>
}) {
	return (
		<Field styles={s.field}>
			<FieldLabel>{props.label}</FieldLabel>
			<Combobox
				value={props.value}
				onValueChange={(next) => props.onValueChange(next)}
				query={props.query}
				onQueryChange={props.onQueryChange}
				itemToLabel={(code) => airportLabel(code)}
				autoHighlight
				controller={props.controller}
			>
				<ComboboxInput icon={props.icon} placeholder="City or airport" />
				<ComboboxContent emptyText="No airports match.">
					<For each={airports}>
						{(airport) => (
							<ComboboxItem
								value={airport.code}
								label={airportLabel(airport.code)}
								keywords={[airport.code, airport.country]}
							/>
						)}
					</For>
				</ComboboxContent>
			</Combobox>
		</Field>
	)
}

export default function FlightSearch() {
	const [trip, setTrip] = createSignal('round')
	const [from, setFrom] = createSignal<string | null>('SFO')
	const [fromQuery, setFromQuery] = createSignal(airportLabel('SFO'))
	const [to, setTo] = createSignal<string | null>(null)
	const [toQuery, setToQuery] = createSignal('')
	const [result, setResult] = createSignal('')
	const toController = createComboboxController<string>()
	const swap = () => {
		const [a, b, qa, qb] = [from(), to(), fromQuery(), toQuery()]
		setFrom(b)
		setTo(a)
		setFromQuery(qb)
		setToQuery(qa)
		setResult('')
	}
	const search = async () => {
		const origin = from()
		const destination = to()
		if (!origin || !destination) {
			setResult('Choose both airports first.')
			if (!destination) toController.focus()
			return
		}
		setResult('')
		await wait(1000)
		const seed = [...origin, ...destination].reduce(
			(sum, char) => sum + char.charCodeAt(0),
			0,
		)
		const way =
			trip() === 'oneway'
				? 'one-way'
				: trip() === 'multi'
					? 'multi-city'
					: 'round-trip'
		setResult(
			`${(seed % 40) + 14} ${way} fares from $${300 + ((seed * 7) % 520)}`,
		)
	}
	return (
		<div {...stylex.attrs(s.root)}>
			<SegmentedControl
				aria-label="Trip type"
				value={trip()}
				onValueChange={(value) => value && setTrip(value)}
			>
				<SegmentedControlItem value="round" label="Round trip" />
				<SegmentedControlItem value="oneway" label="One way" />
				<SegmentedControlItem value="multi" label="Multi-city" />
			</SegmentedControl>
			<div {...stylex.attrs(s.bar)}>
				<AirportField
					label="From"
					icon={IconArrowUpRight}
					value={from()}
					query={fromQuery()}
					onValueChange={(value) => {
						setFrom(value)
						setResult('')
					}}
					onQueryChange={setFromQuery}
				/>
				<button
					type="button"
					{...button({ variant: 'ghost', iconOnly: true })}
					aria-label="Swap origin and destination"
					onClick={swap}
				>
					<IconRepeat aria-hidden="true" {...buttonStyle().icon()} />
				</button>
				<AirportField
					label="To"
					icon={IconPin}
					value={to()}
					query={toQuery()}
					onValueChange={(value) => {
						setTo(value)
						setResult('')
					}}
					onQueryChange={setToQuery}
					controller={toController}
				/>
				<Button
					{...button({ leadingIcon: true })}
					pendingAnnouncement="Searching flights"
					onClick={search}
				>
					<IconSearch aria-hidden="true" {...buttonStyle().icon()} /> Search
				</Button>
			</div>
			<p {...stylex.attrs(s.status)} role="status">
				{result()}
			</p>
		</div>
	)
}
