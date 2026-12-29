import { IconCheck, IconCopy, IconMoon, IconSun } from '@celados/glaze/icons'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import { ActionSwapBlurButton } from '~/patterns/effects/action-swap-blur'

const s = stylex.create({
	row: {
		display: 'flex',
		flexWrap: 'wrap',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 12,
	},
})

export default function ActionSwapBlur() {
	const [text, setText] = createSignal('idle')
	const [theme, setTheme] = createSignal('light')
	const [cta, setCta] = createSignal('idle')
	return (
		<div {...stylex.attrs(s.row)}>
			<ActionSwapBlurButton
				items={[
					{ id: 'idle', label: 'Copy' },
					{ id: 'done', label: 'Copied' },
				]}
				value={text()}
				onValueChange={setText}
				variant="secondary"
			/>
			<ActionSwapBlurButton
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
			<ActionSwapBlurButton
				items={[
					{
						id: 'idle',
						label: 'Copy link',
						icon: () => <IconCopy size={16} />,
						ariaLabel: 'Copy link',
					},
					{
						id: 'done',
						label: 'Copied',
						icon: () => <IconCheck size={16} />,
						ariaLabel: 'Copied',
					},
				]}
				value={cta()}
				onValueChange={setCta}
				variant="primary"
			/>
		</div>
	)
}
