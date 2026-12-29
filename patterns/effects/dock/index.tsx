import type { JSX } from '@solidjs/web'

import { motion } from '@celados/glaze/motion'
import * as stylex from '@stylexjs/stylex'
import { createContext, useContext, Show } from 'solid-js'

import { attachDock } from './motion'
import { dockStyles as s } from './styles'
const DockContext = createContext<{ size: () => number }>()
export interface DockProps {
	children: JSX.Element
	class?: string
	size?: number
}
export function Dock(props: DockProps) {
	return (
		<DockContext value={{ size: () => props.size ?? 44 }}>
			<div
				ref={motion(attachDock)}
				class={[stylex.attrs(s.root).class, props.class]}
			>
				{props.children}
			</div>
		</DockContext>
	)
}
export interface DockItemProps {
	children: JSX.Element
	class?: string
	onClick?: () => void
	active?: boolean
	'aria-label'?: string
}
export function DockItem(props: DockItemProps) {
	const context = useContext(DockContext)
	const content = () => (
		<>
			{props.active && <span data-dock-pill {...stylex.attrs(s.pill)} />}
			{props.children}
		</>
	)
	// Whether the item is interactive can change after mount; keep the element in step.
	return (
		<Show
			when={props.onClick}
			fallback={
				<div
					{...stylex.attrs(s.item, s.size(context?.size() ?? 44))}
					class={[
						stylex.attrs(s.item, s.size(context?.size() ?? 44)).class,
						props.class,
					]}
				>
					{content()}
				</div>
			}
		>
			<button
				type="button"
				aria-label={props['aria-label']}
				aria-pressed={
					props.active === undefined
						? undefined
						: props.active
							? 'true'
							: 'false'
				}
				onClick={() => props.onClick?.()}
				{...stylex.attrs(s.item, s.button, s.size(context?.size() ?? 44))}
				class={[
					stylex.attrs(s.item, s.button, s.size(context?.size() ?? 44)).class,
					props.class,
				]}
			>
				{content()}
			</button>
		</Show>
	)
}
export function DockSeparator(props: { class?: string }) {
	return (
		<span
			aria-hidden="true"
			class={[stylex.attrs(s.separator).class, props.class]}
		/>
	)
}
