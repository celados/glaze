import { CheckboxGroup, CheckboxItem } from '@celados/glaze/checkbox'
import { IconCheck } from '@celados/glaze/icons'
import { button, buttonStyle } from '@celados/glaze/stylex/button'
import { Switch } from '@celados/glaze/switch'
import { colors, font, shape, typography } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { Button } from '@ui-sdk/solid/button'
import { createSignal, For } from 'solid-js'

import { wait } from './shared'

type Option = { value: string; label: string }

const s = stylex.create({
	root: {
		display: 'flex',
		flexDirection: 'column',
		gap: 10,
		width: '100%',
		maxWidth: 262,
	},
	title: {
		margin: 0,
		fontSize: typography.fontSize7,
		lineHeight: 1.05,
		letterSpacing: '-0.01em',
	},
	sub: {
		margin: '4px 0 0',
		fontSize: typography.fontSize4,
		color: colors.mutedForeground,
	},
	group: {
		position: 'relative',
		paddingTop: 6,
		borderTopWidth: 1,
		borderTopStyle: 'solid',
		borderTopColor: colors.border,
	},
	count: {
		position: 'absolute',
		insetInlineEnd: 8,
		top: 12,
		fontSize: typography.fontSize3,
		fontVariantNumeric: 'tabular-nums',
		color: colors.mutedForeground,
		pointerEvents: 'none',
	},
	// The children hang under their parent row on a guide line.
	children: {
		marginInlineStart: 15,
		paddingInlineStart: 6,
		borderInlineStartWidth: 1,
		borderInlineStartStyle: 'solid',
		borderInlineStartColor: colors.border,
	},
	quiet: {
		display: 'flex',
		alignItems: 'center',
		gap: 12,
		paddingBlock: 10,
		paddingInline: 12,
		borderRadius: shape.container,
		backgroundColor: colors.muted,
		cursor: 'pointer',
	},
	quietText: { display: 'flex', flexDirection: 'column', gap: 2, flex: 1 },
	quietTitle: {
		fontSize: typography.fontSize4,
		fontVariationSettings: font.semibold,
		color: colors.cardForeground,
	},
	quietNote: {
		fontSize: typography.fontSize3,
		color: colors.mutedForeground,
	},
	save: { width: '100%' },
})

function AlertGroup(props: {
	title: string
	items: Option[]
	initial: string[]
}) {
	const [value, setValue] = createSignal(props.initial)
	return (
		<div {...stylex.attrs(s.group)}>
			<CheckboxGroup
				aria-label={props.title}
				size="compact"
				value={value()}
				onValueChange={setValue}
				allValues={props.items.map((item) => item.value)}
			>
				<CheckboxItem index={0} parent label={props.title} />
				<div {...stylex.attrs(s.children)}>
					<For each={props.items}>
						{(item, index) => (
							<CheckboxItem
								index={index() + 1}
								value={item.value}
								label={item.label}
							/>
						)}
					</For>
				</div>
			</CheckboxGroup>
			<span {...stylex.attrs(s.count)}>
				{value().length} of {props.items.length}
			</span>
		</div>
	)
}

export default function Alerts() {
	const [quiet, setQuiet] = createSignal(true)
	const [saved, setSaved] = createSignal(false)
	return (
		<div {...stylex.attrs(s.root)}>
			<div>
				<p {...stylex.attrs(s.title)}>Notifications</p>
				<p {...stylex.attrs(s.sub)}>Sent to your phone and inbox</p>
			</div>
			<AlertGroup
				title="Trip updates"
				initial={['gate', 'delay', 'boarding']}
				items={[
					{ value: 'gate', label: 'Gate changes' },
					{ value: 'delay', label: 'Delays over 30 min' },
					{ value: 'boarding', label: 'Boarding calls' },
					{ value: 'belt', label: 'Baggage belt' },
				]}
			/>
			<AlertGroup
				title="Price drops"
				initial={[]}
				items={[
					{ value: 'routes', label: 'Watched routes' },
					{ value: 'stays', label: 'Hotels on your list' },
				]}
			/>
			<label {...stylex.attrs(s.quiet)}>
				<span {...stylex.attrs(s.quietText)}>
					<span {...stylex.attrs(s.quietTitle)}>Quiet hours</span>
					<span {...stylex.attrs(s.quietNote)}>Hold alerts 10 pm – 7 am</span>
				</span>
				<Switch
					size="compact"
					checked={quiet()}
					onCheckedChange={(next) => {
						setQuiet(next)
						setSaved(false)
					}}
				/>
			</label>
			<Button
				{...button({ size: 'compact' }, s.save)}
				onClick={async () => {
					await wait(900)
					setSaved(true)
				}}
			>
				{saved() ? (
					<>
						<IconCheck aria-hidden="true" {...buttonStyle().icon()} />{' '}
						Preferences saved
					</>
				) : (
					'Save preferences'
				)}
			</Button>
		</div>
	)
}
