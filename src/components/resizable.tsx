import * as Sdk from '@ui-sdk/solid/resizable'
import { omit, type ComponentProps } from 'solid-js'

import { withStyleX, type StyleArg } from '../stylex/compose'
import { resizableStyle } from '../stylex/resizable'

export {
	createResizableController,
	resizableStorageKey,
	type ResizableController,
	type ResizableHandleState,
	type ResizableLayoutChangeDetails,
	type ResizableLayoutChangeReason,
	type ResizableLayoutCommitDetails,
	type ResizablePanelState,
	type ResizableSize,
	type ResizableState,
	type ResizableStorage,
} from '@ui-sdk/solid/resizable'

type Styled = {
	/** StyleX overrides for this part, composed after Glaze's. */
	styles?: StyleArg
}

const look = resizableStyle()

export type ResizableProps = ComponentProps<typeof Sdk.Resizable> & Styled

/** The split layout. Compose panels separated by named handles. */
export function Resizable(props: ResizableProps) {
	return (
		<Sdk.Resizable
			{...omit(props, 'styles', 'class', 'style')}
			{...withStyleX(() => look.root(props.styles), props)}
		/>
	)
}

export type ResizablePanelProps = ComponentProps<typeof Sdk.ResizablePanel> &
	Styled

/** A panel sized by UI SDK. Its content belongs to the surrounding layout. */
export function ResizablePanel(props: ResizablePanelProps) {
	return (
		<Sdk.ResizablePanel
			{...omit(props, 'styles', 'class', 'style')}
			{...withStyleX(() => look.panel(props.styles), props)}
		/>
	)
}

export type ResizableHandleProps = Omit<
	ComponentProps<typeof Sdk.ResizableHandle>,
	'children'
> &
	Styled

/** A focusable separator with a grip. Give it an accessible name. */
export function ResizableHandle(props: ResizableHandleProps) {
	return (
		<Sdk.ResizableHandle
			{...omit(props, 'styles', 'class', 'style')}
			{...withStyleX(() => look.handle(props.styles), props)}
		>
			<span aria-hidden="true" {...look.grip()} />
		</Sdk.ResizableHandle>
	)
}
