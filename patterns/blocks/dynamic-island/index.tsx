import type { JSX } from '@solidjs/web'

import { motion } from '@celados/glaze/motion'
import * as stylex from '@stylexjs/stylex'
import {
	createContext,
	createMemo,
	useContext,
	createSignal,
	Show,
	untrack,
} from 'solid-js'

import { attachDynamicIsland, attachIslandSlot } from './motion'
import { dynamicIslandStyles as s } from './styles'
const IslandContext = createContext<{ view: () => string | null }>()
export interface DynamicIslandProps {
	view: string | null
	compact?: JSX.Element
	children?: JSX.Element
	class?: string
	styles?: stylex.StyleXStyles
}
export interface DynamicIslandViewProps {
	id: string
	children: JSX.Element
	class?: string
	styles?: stylex.StyleXStyles
}
function Slot(props: {
	active: boolean
	compact?: boolean
	children: JSX.Element
	class?: string
	styles?: stylex.StyleXStyles
}) {
	const active = createMemo(() => props.active)
	// Mounted while active and through the exit.
	const [present, setPresent] = createSignal<boolean>(
		(prev) => active() || (prev ?? false),
	)
	let first = untrack(active)
	const ref = motion((element) => {
		const initial = !first
		first = false
		return attachIslandSlot(element, {
			initial,
			onExited: () => {
				if (!active()) setPresent(false)
			},
		})
	})
	const slot = () =>
		stylex.attrs(s.slot, props.compact ? s.compact : s.view, props.styles)
	return (
		<Show when={present()}>
			<div
				ref={ref}
				data-island-slot
				data-open={props.active ? 'true' : 'false'}
				{...slot()}
				class={[slot().class, props.class]}
			>
				{props.children}
			</div>
		</Show>
	)
}
export function DynamicIsland(props: DynamicIslandProps) {
	const ref = motion(attachDynamicIsland)
	return (
		<IslandContext value={{ view: () => props.view }}>
			<div
				ref={ref}
				role="status"
				aria-live="polite"
				data-dynamic-island
				{...stylex.attrs(s.root, props.styles)}
				class={[stylex.attrs(s.root, props.styles).class, props.class]}
			>
				<div data-island-sizer {...stylex.attrs(s.sizer)}>
					{/* Read `compact` once: a second read would build its JSX twice. */}
					<Show when={props.compact}>
						{(compact) => (
							<Slot active={props.view === null} compact>
								{compact()}
							</Slot>
						)}
					</Show>
					{props.children}
				</div>
			</div>
		</IslandContext>
	)
}
export function DynamicIslandView(props: DynamicIslandViewProps) {
	const context = useContext(IslandContext)
	return (
		<Slot
			active={context.view() === props.id}
			class={props.class}
			styles={props.styles}
		>
			{props.children}
		</Slot>
	)
}
