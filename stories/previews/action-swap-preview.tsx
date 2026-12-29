import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import {
	ActionSwapButton,
	type ActionSwapAnimation,
} from '../../patterns/effects/action-swap'
import { buttonStyles as s } from '../../patterns/shared/beui-button'
import {
	IconCheck,
	IconCopy,
	IconMoon,
	IconSend,
	IconSparkles,
	IconSun,
} from '../../src/components/icons'

// All three public previews come from the pinned action-swap-*.preview.tsx.
export function ActionSwapPreview(props: { animation: ActionSwapAnimation }) {
	const [text, setText] = createSignal('idle')
	const [icon, setIcon] = createSignal('light')
	const [cta, setCta] = createSignal('idle')
	const roll = () => props.animation === 'roll'
	const cascade = () => props.animation === 'cascade'
	const icons = [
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
	]
	const ctas = () => [
		{
			id: 'idle',
			label: roll() ? 'Send invite' : 'Copy link',
			icon: () => (roll() ? <IconSend size={16} /> : <IconCopy size={16} />),
			ariaLabel: roll() ? 'Send invite' : 'Copy link',
		},
		{
			id: 'done',
			label: roll() ? 'Invite sent' : cascade() ? 'Copied!' : 'Copied',
			icon: () =>
				roll() ? <IconSparkles size={16} /> : <IconCheck size={16} />,
			ariaLabel: roll() ? 'Invite sent' : 'Copied',
		},
	]
	return (
		<div {...stylex.props(s.row)}>
			{!cascade() && (
				<>
					<ActionSwapButton
						animation={props.animation}
						items={[
							{ id: 'idle', label: roll() ? 'Save' : 'Copy' },
							{ id: 'done', label: roll() ? 'Saved' : 'Copied' },
						]}
						value={text()}
						onValueChange={setText}
						variant="secondary"
					/>
					<ActionSwapButton
						animation={props.animation}
						items={icons}
						value={icon()}
						onValueChange={setIcon}
						variant="outline"
						size="icon"
						iconOnly
					/>
				</>
			)}
			<ActionSwapButton
				animation={props.animation}
				items={ctas()}
				value={cta()}
				onValueChange={setCta}
				variant="primary"
			/>
		</div>
	)
}
