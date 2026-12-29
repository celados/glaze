import { toolbarStyle } from '@celados/glaze/stylex/toolbar'
import * as stylex from '@stylexjs/stylex'
import { Toolbar, ToolbarButton, ToolbarSeparator } from '@ui-sdk/solid/toolbar'

import {
	Toolbar as StyledToolbar,
	ToolbarButton as StyledButton,
	ToolbarSeparator as StyledSeparator,
} from '../../src/components/toolbar'

// "Composed from the layers": a toolbar from `primitives/toolbar` and
// `stylex/toolbar` only, beside the pre-bound one; both have the same roles,
// names, tab stop and arrows (tests/storybook/toolbar.spec.ts).

const s = stylex.create({
	stack: { display: 'flex', flexDirection: 'column', gap: 16 },
})

export function ToolbarComposed() {
	const t = toolbarStyle()
	return (
		<div {...stylex.props(s.stack)}>
			<Toolbar aria-label="Composed" {...t.root()}>
				<ToolbarButton {...t.button()}>
					<span {...t.label()}>Cut</span>
				</ToolbarButton>
				<ToolbarButton {...t.button()}>
					<span {...t.label()}>Copy</span>
				</ToolbarButton>
				<ToolbarSeparator {...t.separator()} />
				<ToolbarButton {...t.button()}>
					<span {...t.label()}>Paste</span>
				</ToolbarButton>
			</Toolbar>
			<StyledToolbar aria-label="Pre-bound">
				<StyledButton label="Cut" />
				<StyledButton label="Copy" />
				<StyledSeparator />
				<StyledButton label="Paste" />
			</StyledToolbar>
		</div>
	)
}
