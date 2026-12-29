import { IconCheck, IconCopy } from '@celados/glaze/icons'
import { createSignal } from 'solid-js'

import { ActionSwapCascadeButton } from '~/patterns/effects/action-swap-cascade'

export default function ActionSwapCascade() {
	const [value, setValue] = createSignal('idle')
	return (
		<ActionSwapCascadeButton
			items={[
				{
					id: 'idle',
					label: 'Copy link',
					icon: () => <IconCopy size={16} />,
					ariaLabel: 'Copy link',
				},
				{
					id: 'done',
					label: 'Copied!',
					icon: () => <IconCheck size={16} />,
					ariaLabel: 'Copied',
				},
			]}
			value={value()}
			onValueChange={setValue}
			variant="primary"
		/>
	)
}
