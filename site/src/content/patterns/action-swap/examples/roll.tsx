import { IconMoon, IconSend, IconSparkles, IconSun } from '@celados/glaze/icons'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import { ActionSwapRollButton } from '~/patterns/effects/action-swap-roll'

const s = stylex.create({
	row: {
		display: 'flex',
		flexWrap: 'wrap',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 12,
	},
})

export default function ActionSwapRoll() {
	const [text, setText] = createSignal('idle')
	const [theme, setTheme] = createSignal('light')
	const [cta, setCta] = createSignal('idle')
	return (
		<div {...stylex.props(s.row)}>
			<ActionSwapRollButton
				items={[
					{ id: 'idle', label: 'Save' },
					{ id: 'done', label: 'Saved' },
				]}
				value={text()}
				onValueChange={setText}
				variant="secondary"
			/>
			<ActionSwapRollButton
				items={[
					{
						id: 'light',
						label: 'Light',
						icon: () => <IconSun size={16} />,
						ariaLabel: 'Use light theme',
					},
					{
						id: 'dark',
						label: 'Dark',
						icon: () => <IconMoon size={16} />,
						ariaLabel: 'Use dark theme',
					},
				]}
				value={theme()}
				onValueChange={setTheme}
				variant="outline"
				size="icon"
				iconOnly
			/>
			<ActionSwapRollButton
				items={[
					{
						id: 'idle',
						label: 'Send invite',
						icon: () => <IconSend size={16} />,
						ariaLabel: 'Send invite',
					},
					{
						id: 'done',
						label: 'Invite sent',
						icon: () => <IconSparkles size={16} />,
						ariaLabel: 'Invite sent',
					},
				]}
				value={cta()}
				onValueChange={setCta}
				variant="primary"
			/>
		</div>
	)
}
