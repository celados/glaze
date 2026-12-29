import type { JSX } from '@solidjs/web'

import { motion } from '@celados/glaze/motion'
import * as stylex from '@stylexjs/stylex'
import { bindLayer } from '@ui-sdk/core'
import { Tabs, TabsList, TabsPanel, TabsTab } from '@ui-sdk/solid/tabs'
import { createMemo, createSignal, For, omit, untrack } from 'solid-js'

import { compactMotion } from '../../shared/compact-motion'
import { attachExpandableTabs } from './motion'
import { expandableTabsStyles as s } from './styles'
export type ExpandableTabsItem = {
	id: string
	label: string
	icon: JSX.Element
	content: JSX.Element
}
export type ExpandableTabsClassNames = {
	root?: string
	panel?: string
	bar?: string
	tab?: string
	activeTab?: string
	icon?: string
	label?: string
	pill?: string
}
export type ExpandableTabsProps = {
	items: ExpandableTabsItem[]
	value?: string | null
	defaultValue?: string | null
	onValueChange?: (id: string | null) => void
	class?: string
	classNames?: ExpandableTabsClassNames
}
export function ExpandableTabs(props: ExpandableTabsProps) {
	// A JSX-bearing items getter must be materialized once per update, not per active read.
	const items = createMemo(() => props.items)
	const [internal, setInternal] = createSignal(
		untrack(() => props.defaultValue ?? null),
	)
	const value = () => (props.value === undefined ? internal() : props.value)
	const active = () =>
		items().some((item) => item.id === value()) ? value() : null
	const set = (id: string | null) => {
		if (props.value === undefined) setInternal(id)
		props.onValueChange?.(id)
	}
	let tablist: HTMLElement | undefined
	const attach = compactMotion(active, attachExpandableTabs)
	const dismissRef = motion<HTMLElement>(
		(element) =>
			active() === null
				? () => {}
				: bindLayer(element, {
						onDismiss: (reason) => {
							const button = tablist?.querySelector<HTMLButtonElement>(
								':scope > [role="tab"][aria-selected="true"]',
							)
							set(null)
							if (reason === 'escape-key') button?.focus()
						},
					}),
		() => active() !== null,
	)
	return (
		<Tabs
			value={active()}
			onValueChange={set}
			activation="manual"
			loop
			ref={(element) => {
				attach(element)
				dismissRef(element)
			}}
			data-slot="expandable-tabs"
			data-value={active() ?? ''}
			class={[stylex.props(s.root).class, props.class, props.classNames?.root]}
		>
			<div {...stylex.props(s.panelClip)}>
				<For each={items()} keyed={(item) => item.id}>
					{(item) => (
						<TabsPanel
							value={item().id}
							keepMounted
							data-expand-panel={item().id}
							render={(attributes, state) => {
								// Inactive panels are measured and animate out without participating in focus.
								const panel = omit(attributes, 'hidden')
								return (
									<div
										{...panel}
										aria-hidden={state.selected ? undefined : 'true'}
										inert={!state.selected}
									/>
								)
							}}
							class={[stylex.props(s.panel).class, props.classNames?.panel]}
						>
							{item().content}
						</TabsPanel>
					)}
				</For>
			</div>
			<TabsList
				ref={(element) => (tablist = element)}
				aria-label="Navigation tabs"
				class={[stylex.props(s.bar).class, props.classNames?.bar]}
			>
				<For each={items()} keyed={(item) => item.id}>
					{(item) => (
						<TabsTab
							value={item().id}
							data-expand-tab={item().id}
							aria-label={item().label}
							aria-expanded={active() === item().id ? 'true' : 'false'}
							onClick={(event) => {
								if (active() !== item().id) return
								event.preventDefault()
								set(null)
							}}
							class={[
								stylex.props(s.tab, active() === item().id ? s.active : null)
									.class,
								props.classNames?.tab,
								active() === item().id
									? props.classNames?.activeTab
									: undefined,
							]}
						>
							<span
								hidden={active() !== item().id}
								class={[stylex.props(s.pill).class, props.classNames?.pill]}
							/>
							<span
								class={[stylex.props(s.icon).class, props.classNames?.icon]}
							>
								{item().icon}
							</span>
							<span
								data-tab-label
								class={[stylex.props(s.label).class, props.classNames?.label]}
							>
								<span {...stylex.props(s.labelInner)}>{item().label}</span>
							</span>
						</TabsTab>
					)}
				</For>
			</TabsList>
		</Tabs>
	)
}
