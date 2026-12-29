import { DateInput } from '@celados/glaze/date-input'
import { Field, FieldLabel } from '@celados/glaze/field'
import { IconPin } from '@celados/glaze/icons'
import { TimeInput } from '@celados/glaze/time-input'
import { brand, colors, font, typography } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const pickupFormat = new Intl.DateTimeFormat('en-US', {
	weekday: 'short',
	month: 'short',
	day: 'numeric',
})
const pickupTimeFormat = new Intl.DateTimeFormat('en-US', {
	hour: 'numeric',
	minute: '2-digit',
})

const deskOpens = '06:00'
const deskCloses = '23:00'

function pickupSummary(date: string | null, time: string | null) {
	if (!date || !time) return 'Pick a day and time.'
	if (time < deskOpens || time > deskCloses)
		return 'The desk is open 6 AM to 11 PM.'
	const at = new Date(`${date}T${time}`)
	return `${pickupFormat.format(at)} at ${pickupTimeFormat.format(at)}`
}

const s = stylex.create({
	root: {
		display: 'flex',
		flexDirection: 'column',
		gap: 14,
		width: '100%',
		maxWidth: 260,
	},
	place: {
		display: 'flex',
		alignItems: 'center',
		gap: 8,
		margin: 0,
		fontSize: typography.fontSize5,
		fontVariationSettings: font.semibold,
	},
	icon: { color: brand.accent },
	fields: {
		display: 'grid',
		gridTemplateColumns: 'auto auto',
		justifyContent: 'start',
		gap: 10,
	},
	summary: {
		margin: 0,
		paddingTop: 12,
		borderTopWidth: 1,
		borderTopStyle: 'dashed',
		borderTopColor: colors.border,
		fontSize: typography.fontSize4,
		color: colors.mutedForeground,
	},
})

export default function PickupTime() {
	const [date, setDate] = createSignal<string | null>('2026-11-20')
	const [time, setTime] = createSignal<string | null>('14:30')
	return (
		<div {...stylex.attrs(s.root)}>
			<p {...stylex.attrs(s.place)}>
				<IconPin {...stylex.attrs(s.icon)} aria-hidden="true" />
				Lisbon Airport, Terminal 1
			</p>
			<div {...stylex.attrs(s.fields)}>
				<Field>
					<FieldLabel>Date</FieldLabel>
					<DateInput min="2026-11-18" value={date()} onValueChange={setDate} />
				</Field>
				<Field>
					<FieldLabel>Time</FieldLabel>
					<TimeInput
						min={deskOpens}
						max={deskCloses}
						value={time()}
						onValueChange={setTime}
					/>
				</Field>
			</div>
			<p {...stylex.attrs(s.summary)} aria-live="polite">
				{pickupSummary(date(), time())}
			</p>
		</div>
	)
}
