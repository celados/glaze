import {
	Collapsible,
	CollapsiblePanel,
	CollapsibleTrigger,
} from '@celados/glaze/collapsible'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	column: { width: 320, maxWidth: '100%' },
	line: { margin: 0 },
})

export default function CollapsibleBasic() {
	return (
		<div {...stylex.props(s.column)}>
			<Collapsible>
				<CollapsibleTrigger label="Advanced settings" />
				<CollapsiblePanel>
					<p {...stylex.props(s.line)}>
						Requests retry twice before they fail.
					</p>
					<p {...stylex.props(s.line)}>
						Timeouts follow the workspace default of 30 seconds.
					</p>
				</CollapsiblePanel>
			</Collapsible>
		</div>
	)
}
