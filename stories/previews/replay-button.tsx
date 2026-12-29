import * as stylex from '@stylexjs/stylex'

import { Button } from '../../src/components/button'
import { IconRotateCcw } from '../../src/components/icons'

const s = stylex.create({
	floating: { position: 'absolute', bottom: 0, left: 0 },
})

/**
 * The agent previews' Replay control: a ghost Glaze Button that restarts a
 * scripted run, at the preview's bottom left unless `inline`.
 */
export function ReplayButton(props: { onClick: () => void; inline?: boolean }) {
	return (
		<Button
			label="Replay"
			variant="ghost"
			size="compact"
			leadingIcon={IconRotateCcw}
			styles={props.inline ? undefined : s.floating}
			onClick={() => props.onClick()}
		/>
	)
}
