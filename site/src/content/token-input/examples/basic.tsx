import { IconFile, IconUser } from '@celados/glaze/icons'
import {
	TokenInput,
	TokenInputEditor,
	type TokenInputValue,
} from '@celados/glaze/token-input'
import {
	TriggerMenu,
	TriggerMenuContent,
	TriggerMenuList,
} from '@celados/glaze/trigger-menu'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const people = [
	{ value: 'hollis', label: 'Hollis Grant' },
	{ value: 'ines', label: 'Inès Moreau' },
	{ value: 'kofi', label: 'Kofi Mensah' },
	{ value: 'wren', label: 'Wren Takahashi' },
]

const draft: TokenInputValue = [
	'Ask ',
	{ type: 'mention', value: 'ines', label: 'Inès Moreau' },
	' about ',
	{ type: 'file', value: 'src/routes.ts', label: 'routes.ts' },
]

const icon = (token: { type: string }) =>
	token.type === 'file'
		? IconFile
		: token.type === 'mention'
			? IconUser
			: undefined

const s = stylex.create({ column: { width: 360, maxWidth: '100%' } })

export default function TokenInputBasic() {
	const [value, setValue] = createSignal<TokenInputValue>(draft)
	return (
		<div {...stylex.attrs(s.column)}>
			<TokenInput value={value()} onValueChange={setValue} tokenIcon={icon}>
				<TokenInputEditor
					aria-label="Message"
					placeholder="Type @ to mention someone…"
				/>
				<TriggerMenu triggers={[{ char: '@', type: 'mention', items: people }]}>
					<TriggerMenuContent>
						<TriggerMenuList />
					</TriggerMenuContent>
				</TriggerMenu>
			</TokenInput>
		</div>
	)
}
