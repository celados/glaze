import { IconBluetooth, IconWifi } from '@celados/glaze/icons'
import { Switch } from '@celados/glaze/switch'
import {
	brand,
	colors,
	font,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import { dynamic } from '@solidjs/web'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

const rows: {
	label: string
	detail: string
	icon: typeof IconWifi
	on: boolean
}[] = [
	{ label: 'Wi-Fi', detail: 'Studio 5G', icon: IconWifi, on: true },
	{ label: 'Bluetooth', detail: 'AirPods Pro', icon: IconBluetooth, on: false },
]

const s = stylex.create({
	radios: {
		width: '100%',
		maxWidth: 260,
		padding: 4,
		borderRadius: shape.panel,
		backgroundColor: colors.muted,
	},
	radio: {
		display: 'flex',
		alignItems: 'center',
		gap: 12,
		padding: 12,
		borderRadius: shape.container,
	},
	next: {
		borderTopWidth: 1,
		borderTopStyle: 'solid',
		borderTopColor: colors.border,
		borderTopLeftRadius: 0,
		borderTopRightRadius: 0,
	},
	icon: {
		display: 'grid',
		placeItems: 'center',
		flex: 'none',
		width: 30,
		height: 30,
		borderRadius: shape.item,
		backgroundColor: brand.accent,
		color: brand.accentForeground,
	},
	text: {
		display: 'flex',
		flexDirection: 'column',
		gap: 2,
		flex: 1,
		minWidth: 0,
		lineHeight: 1.3,
		fontVariationSettings: font.semibold,
	},
	detail: {
		fontSize: typography.fontSize3,
		fontVariationSettings: font.normal,
		color: colors.mutedForeground,
	},
})

/** Two settings rows: the whole row is the switch's label, so a press anywhere on it toggles. */
export default function Radios() {
	return (
		<div {...stylex.attrs(s.radios)}>
			<For each={rows}>
				{(row, index) => {
					const Icon = dynamic(() => row.icon)
					return (
						<label {...stylex.attrs(s.radio, index() > 0 && s.next)}>
							<span {...stylex.attrs(s.icon)}>
								<Icon size={16} aria-hidden="true" />
							</span>
							<span {...stylex.attrs(s.text)}>
								<span>{row.label}</span>
								<span {...stylex.attrs(s.detail)}>{row.detail}</span>
							</span>
							<Switch color="success" defaultChecked={row.on} />
						</label>
					)
				}}
			</For>
		</div>
	)
}
