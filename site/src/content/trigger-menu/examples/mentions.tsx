import { Field, FieldControl, FieldLabel } from '@celados/glaze/field'
import { colors, size } from '@celados/glaze/tokens.stylex'
import {
	TriggerMenu,
	TriggerMenuContent,
	TriggerMenuEmpty,
	TriggerMenuInput,
	TriggerMenuList,
	TriggerMenuStatus,
} from '@celados/glaze/trigger-menu'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: 12, width: 360 },
	readout: { margin: 0, fontSize: size.text, color: colors.mutedForeground },
})

const people = [
	{ value: 'hollis', label: 'Hollis Grant' },
	{ value: 'ines', label: 'Inès Moreau' },
	{ value: 'kofi', label: 'Kofi Mensah' },
	{ value: 'wren', label: 'Wren Takahashi' },
	{ value: 'tomasz', label: 'Tomasz Wójcik' },
]

export default function TriggerMenuMentions() {
	const [picked, setPicked] = createSignal('nobody yet')
	return (
		<div {...stylex.props(s.column)}>
			<TriggerMenu
				triggers={[{ char: '@', type: 'mention', items: people }]}
				onSelect={(value) => void setPicked(value)}
			>
				<Field>
					<FieldLabel>Message</FieldLabel>
					<FieldControl
						render={(control) => (
							<TriggerMenuInput
								{...control}
								placeholder="Type @ to mention someone…"
							/>
						)}
					/>
				</Field>
				<TriggerMenuStatus />
				<TriggerMenuContent>
					<TriggerMenuEmpty>No one found</TriggerMenuEmpty>
					<TriggerMenuList />
				</TriggerMenuContent>
			</TriggerMenu>
			<p {...stylex.props(s.readout)}>Mentioned: {picked()}</p>
		</div>
	)
}
