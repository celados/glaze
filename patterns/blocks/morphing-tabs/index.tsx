import type { JSX } from '@solidjs/web'

import { IconX } from '@celados/glaze/icons'
import * as stylex from '@stylexjs/stylex'
import {
	createEffect,
	createMemo,
	createSignal,
	createUniqueId,
	For,
	Show,
	untrack,
} from 'solid-js'

import { compactMotion } from '../../shared/compact-motion'
import { attachMorphingTabs } from './motion'
import { morphingTabsStyles as s } from './styles'
export type MorphingTabsItem = {
	id: string
	label: string
	icon?: JSX.Element
	content: JSX.Element
	disabled?: boolean
}
export type MorphingTabsClassNames = {
	root?: string
	rail?: string
	tab?: string
	activeTab?: string
	icon?: string
	label?: string
	close?: string
	content?: string
}
export type MorphingTabsProps = {
	items: MorphingTabsItem[]
	value?: string | null
	defaultValue?: string | null
	onValueChange?: (id: string | null) => void
	onOrderChange?: (ids: string[]) => void
	onClose?: (id: string) => void
	ariaLabel?: string
	class?: string
	classNames?: MorphingTabsClassNames
}
export function MorphingTabs(props: MorphingTabsProps) {
	const uid = createUniqueId()
	const [internal, setInternal] = createSignal(
			untrack(() => props.defaultValue ?? null),
		),
		[order, setOrder] = createSignal(
			untrack(() => props.items.map((item) => item.id)),
		)
	const items = createMemo(() => {
		const byId = new Map(props.items.map((item) => [item.id, item]))
		return [
			...order().filter((id) => byId.has(id)),
			...props.items
				.filter((item) => !order().includes(item.id))
				.map((item) => item.id),
		].flatMap((id) => {
			const item = byId.get(id)
			return item ? [item] : []
		})
	})
	const requested = () =>
			props.value === undefined ? internal() : props.value,
		active = () =>
			items().find((item) => item.id === requested())?.id ??
			items().find((item) => !item.disabled)?.id ??
			items()[0]?.id ??
			null
	const select = (id: string | null) => {
		if (items().find((item) => item.id === id)?.disabled) return
		if (props.value === undefined) setInternal(id)
		props.onValueChange?.(id)
	}
	createEffect(
		() => ({
			requested: requested(),
			active: active(),
			controlled: props.value !== undefined,
			notify: props.onValueChange,
		}),
		(state) => {
			if (state.requested !== state.active) {
				if (!state.controlled) setInternal(state.active)
				state.notify?.(state.active)
			}
		},
	)
	const reorder = (ids: string[]) => {
		setOrder(ids)
		props.onOrderChange?.(ids)
	}
	const attach = compactMotion(
		() => ({
			ids: items().map((item) => item.id),
			active: active(),
			disabled: items()
				.filter((item) => item.disabled)
				.map((item) => item.id),
			onOrderChange: reorder,
		}),
		attachMorphingTabs,
	)
	let root: HTMLElement | undefined
	const keyboard = (event: KeyboardEvent, id: string) => {
		if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
		event.preventDefault()
		const list = items(),
			index = list.findIndex((item) => item.id === id)
		if (event.altKey && event.key.startsWith('Arrow')) {
			const next = Math.max(
				0,
				Math.min(
					list.length - 1,
					index + (event.key === 'ArrowRight' ? 1 : -1),
				),
			)
			if (next !== index) {
				const ids = list.map((item) => item.id),
					moved = ids.splice(index, 1)[0]!
				ids.splice(next, 0, moved)
				reorder(ids)
			}
			return
		}
		const enabled = list.filter((item) => !item.disabled),
			position = enabled.findIndex((item) => item.id === id),
			next =
				enabled[
					event.key === 'Home'
						? 0
						: event.key === 'End'
							? enabled.length - 1
							: (position +
									(event.key === 'ArrowRight' ? 1 : -1) +
									enabled.length) %
								enabled.length
				]
		if (next) {
			select(next.id)
			Array.from(root!.querySelectorAll<HTMLButtonElement>('[role="tab"]'))
				.find((button) => button.dataset.id === next.id)
				?.focus()
		}
	}
	return (
		<Show when={items().length}>
			<div
				ref={(element) => {
					root = element
					attach(element)
				}}
				data-slot="morphing-tabs"
				class={[
					stylex.attrs(s.root).class,
					props.class,
					props.classNames?.root,
				]}
			>
				<div
					data-morph-rail
					role="tablist"
					aria-label={props.ariaLabel ?? 'Tabs'}
					class={[stylex.attrs(s.rail).class, props.classNames?.rail]}
				>
					<svg
						aria-hidden="true"
						class={[stylex.attrs(s.surface).class, props.classNames?.activeTab]}
					>
						<path data-morph-path />
					</svg>
					<For each={items()} keyed={(item) => item.id}>
						{(item) => (
							<div
								data-morph-tab={item().id}
								class={stylex.attrs(s.tab, item().disabled && s.disabled).class}
							>
								<span
									data-morph-inactive
									hidden={active() === item().id}
									aria-hidden="true"
									{...stylex.attrs(s.inactiveBackdrop)}
								/>
								<button
									type="button"
									role="tab"
									data-id={item().id}
									id={`${uid}-tab-${encodeURIComponent(item().id)}`}
									aria-controls={`${uid}-panel-${encodeURIComponent(item().id)}`}
									aria-selected={active() === item().id ? 'true' : 'false'}
									tabindex={active() === item().id ? 0 : -1}
									disabled={item().disabled}
									onClick={() => select(item().id)}
									onKeyDown={(event) => keyboard(event, item().id)}
									class={[
										stylex.attrs(
											s.button,
											active() === item().id ? s.active : null,
										).class,
										props.classNames?.tab,
									]}
								>
									<Show when={item().icon}>
										<span
											class={[
												stylex.attrs(s.icon).class,
												props.classNames?.icon,
											]}
										>
											{item().icon}
										</span>
									</Show>
									<span
										class={[
											stylex.attrs(s.label).class,
											props.classNames?.label,
										]}
									>
										{item().label}
									</span>
								</button>
								<Show when={props.onClose}>
									<button
										data-morph-close
										type="button"
										aria-label={`Close ${item().label}`}
										onPointerDown={(event) => event.stopPropagation()}
										onClick={(event) => {
											event.stopPropagation()
											props.onClose?.(item().id)
										}}
										class={[
											stylex.attrs(
												s.close,
												active() === item().id ? s.activeClose : null,
											).class,
											props.classNames?.close,
										]}
									>
										<IconX size={14} />
									</button>
								</Show>
							</div>
						)}
					</For>
				</div>
				<div
					data-morph-content
					class={[stylex.attrs(s.content).class, props.classNames?.content]}
				>
					<For each={items()} keyed={(item) => item.id}>
						{(item) => (
							<div
								role="tabpanel"
								data-morph-panel={item().id}
								id={`${uid}-panel-${encodeURIComponent(item().id)}`}
								aria-labelledby={`${uid}-tab-${encodeURIComponent(item().id)}`}
								tabindex={0}
								hidden={active() !== item().id}
								class={
									stylex.attrs(
										s.panel,
										active() !== item().id ? s.hidden : null,
									).class
								}
							>
								{item().content}
							</div>
						)}
					</For>
				</div>
			</div>
		</Show>
	)
}
