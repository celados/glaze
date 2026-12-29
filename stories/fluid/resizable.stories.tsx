import type { Meta } from 'storybook-solidjs-vite'

import { Checkbox } from '@celados/glaze/checkbox'
import {
	Resizable,
	ResizableHandle,
	ResizablePanel,
} from '@celados/glaze/resizable'
import { resizableStyle } from '@celados/glaze/stylex/resizable'
import { colors, shape } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import * as Sdk from '@ui-sdk/solid/resizable'
import { createSignal } from 'solid-js'

import { reviewStory } from './review-stage'

const meta = { title: 'Fluid/Resizable' } satisfies Meta
export default meta

const s = stylex.create({
	split: {
		width: 380,
		maxWidth: '100%',
		height: 180,
		overflow: 'hidden',
		borderRadius: shape.panel,
		backgroundColor: colors.muted,
		color: colors.foreground,
	},
	panel: { padding: 16, overflow: 'hidden' },
	editor: { backgroundColor: colors.card },
	stack: { display: 'flex', flexDirection: 'column', gap: 12 },
})

function HorizontalSplit() {
	const [layout, setLayout] = createSignal([32, 68])
	return (
		<Resizable
			styles={s.split}
			layout={layout()}
			onLayoutChange={(next) => {
				setLayout(next)
			}}
		>
			<ResizablePanel id="files" minSize={20} collapsible styles={s.panel}>
				Files
			</ResizablePanel>
			<ResizableHandle aria-label="Resize files" />
			<ResizablePanel id="editor" minSize={30} styles={[s.panel, s.editor]}>
				Editor
			</ResizablePanel>
		</Resizable>
	)
}

export const Horizontal = reviewStory(() => <HorizontalSplit />, {
	case: 'resizable-horizontal',
})

export const Vertical = reviewStory(
	() => (
		<Resizable orientation="vertical" styles={s.split}>
			<ResizablePanel
				defaultSize={60}
				minSize={30}
				styles={[s.panel, s.editor]}
			>
				Editor
			</ResizablePanel>
			<ResizableHandle aria-label="Resize editor" />
			<ResizablePanel minSize={20} styles={s.panel}>
				Terminal
			</ResizablePanel>
		</Resizable>
	),
	{ case: 'resizable-vertical' },
)

/**
 * Disabled: the first handle is fixed in place (a fainter line and grip, no
 * resize cursor, out of the tab order); Lock layout disables the whole group.
 */
function DisabledSplit() {
	const [locked, setLocked] = createSignal(false)
	return (
		<div {...stylex.props(s.stack)}>
			<Checkbox
				label="Lock layout"
				checked={locked()}
				onCheckedChange={(next) => setLocked(next === true)}
			/>
			<Resizable disabled={locked()} styles={s.split}>
				<ResizablePanel minSize={15} styles={s.panel}>
					Pinned
				</ResizablePanel>
				<ResizableHandle disabled aria-label="Resize pinned" />
				<ResizablePanel minSize={15} styles={[s.panel, s.editor]}>
					Inbox
				</ResizablePanel>
				<ResizableHandle aria-label="Resize inbox" />
				<ResizablePanel minSize={15} styles={s.panel}>
					Message
				</ResizablePanel>
			</Resizable>
		</div>
	)
}

export const Disabled = reviewStory(() => <DisabledSplit />, {
	case: 'resizable-disabled',
})

const look = resizableStyle()

export const ComposedFromTheLayers = reviewStory(
	() => (
		<Sdk.Resizable {...look.root(s.split)}>
			<Sdk.ResizablePanel
				defaultSize={32}
				minSize={20}
				collapsible
				{...look.panel(s.panel)}
			>
				Files
			</Sdk.ResizablePanel>
			<Sdk.ResizableHandle aria-label="Resize files" {...look.handle()}>
				<span aria-hidden="true" {...look.grip()} />
			</Sdk.ResizableHandle>
			<Sdk.ResizablePanel minSize={30} {...look.panel(s.panel, s.editor)}>
				Editor
			</Sdk.ResizablePanel>
		</Sdk.Resizable>
	),
	{ case: 'resizable-composed' },
)
