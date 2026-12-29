import type { JSX } from '@solidjs/web'

import { motion } from '@celados/glaze/motion'
import * as stylex from '@stylexjs/stylex'
import { createEffect, omit, untrack } from 'solid-js'

import { agentStyles as s } from './agents-styles'
import {
	attachAgentDisclosure,
	type AgentDisclosureController,
} from './disclosure.motion'

export type AgentDisclosureProps = Omit<
	JSX.HTMLAttributes<HTMLDivElement>,
	'style'
> & {
	open: boolean
	openHeight?: number | 'auto'
	style?: JSX.CSSProperties
}

export function AgentDisclosure(props: AgentDisclosureProps) {
	let controller: AgentDisclosureController | undefined
	let state = untrack(() => ({
		open: props.open,
		height: props.openHeight ?? ('auto' as const),
	}))
	const attach = motion<HTMLDivElement>((element) =>
		attachAgentDisclosure(element, {
			open: () => state.open,
			openHeight: () => state.height,
			onController: (next) => (controller = next),
		}),
	)
	createEffect(
		() => ({ open: props.open, height: props.openHeight ?? ('auto' as const) }),
		(current) => {
			state = current
			controller?.sync()
		},
	)
	const rest = omit(props, 'open', 'openHeight', 'class', 'style')
	const attrs = () => stylex.props(s.disclosure)
	return (
		<div
			{...rest}
			ref={attach}
			{...attrs()}
			class={[attrs().class, props.class]}
			// oxlint-disable-next-line glaze-stylex/no-conflicting-attrs -- consumer style prop forwarded as-is (the disclosure has no dynamic style of its own)
			style={props.style}
		>
			{props.children}
		</div>
	)
}
