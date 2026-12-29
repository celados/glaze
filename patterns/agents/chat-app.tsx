import * as stylex from '@stylexjs/stylex'
import { createEffect, omit, Show } from 'solid-js'

import {
	SidebarProvider,
	useSidebar,
	type SidebarProviderProps,
} from '../blocks/sidebar'
import { chatAppStyles as s } from './chat-app-styles'
/**
 * Derived from pinned beUI agents/chat-app.tsx; source and MIT notice:
 * docs/provenance.md.
 */
export interface ChatAppProps extends SidebarProviderProps {
	collapseSidebarBelow?: number
}
function ShellFit(props: { minWidth: number }) {
	const sidebar = useSidebar()
	let marker: HTMLDivElement | undefined,
		narrow: boolean | null = null
	createEffect(
		() => props.minWidth,
		(minWidth) => {
			const shell = marker?.parentElement
			if (!shell) return
			const observer = new ResizeObserver((entries) => {
				const next = entries[0].contentRect.width < minWidth
				if (narrow === next) return
				const first = narrow === null
				narrow = next
				// A roomy mount does not override defaultOpen; only a width crossing opens it.
				if (first && !next) return
				if (sidebar.open !== !next) sidebar.setOpen(!next)
			})
			observer.observe(shell)
			return () => observer.disconnect()
		},
	)
	return (
		<div
			ref={(element) => {
				marker = element
			}}
			{...stylex.attrs(s.marker)}
		/>
	)
}
export function ChatApp(props: ChatAppProps) {
	const rest = omit(
		props,
		'children',
		'collapseSidebarBelow',
		'width',
		'persist',
		'styles',
	)
	return (
		<SidebarProvider
			{...rest}
			width={props.width ?? '17rem'}
			persist={props.persist ?? false}
			styles={[s.shell, props.styles]}
		>
			{/* Controlled state belongs to the consumer, including decisions to keep a narrow shell open. */}
			<Show when={props.open === undefined}>
				<ShellFit minWidth={props.collapseSidebarBelow ?? 600} />
			</Show>
			{props.children}
		</SidebarProvider>
	)
}
