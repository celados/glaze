import type { JSX } from '@solidjs/web'

import { IconCheck, IconLoaderCircle, IconX } from '@celados/glaze/icons'
import { motion } from '@celados/glaze/motion'
import { button, type ButtonStyleOptions } from '@celados/glaze/stylex/button'
import * as stylex from '@stylexjs/stylex'
import { createEffect, createMemo, For, omit, Show } from 'solid-js'

import { buttonStyles as s } from '../../shared/beui-button'
import { attachStatefulButton } from './motion'

export type ButtonState = 'idle' | 'loading' | 'success' | 'error'

export type StatefulButtonProps = Omit<
	JSX.ButtonHTMLAttributes<HTMLButtonElement>,
	'children'
> &
	Pick<ButtonStyleOptions, 'variant' | 'size' | 'shape' | 'active'> & {
		state?: ButtonState
		children: JSX.Element
		loadingText?: JSX.Element
		successText?: JSX.Element
		errorText?: JSX.Element
		icon?: JSX.Element
		iconPosition?: 'left' | 'right'
		styles?: stylex.StyleXStyles
	}

function isString(value: JSX.Element): value is string {
	return typeof value === 'string'
}

function StatefulLetters(props: { value: JSX.Element }) {
	const letters = createMemo(() =>
		isString(props.value) ? Array.from(props.value) : [],
	)
	return (
		<>
			<Show when={!isString(props.value)}>{props.value}</Show>
			<For each={letters()}>
				{(character) => (
					<span data-stateful-letter {...stylex.props(s.statefulLetter)}>
						{character}
					</span>
				)}
			</For>
		</>
	)
}

function StatefulText(props: { value: JSX.Element }) {
	return (
		<>
			<Show when={isString(props.value)}>
				<span {...stylex.props(s.statefulSrOnly)}>{props.value}</span>
			</Show>
			<span
				aria-hidden={isString(props.value) ? 'true' : undefined}
				data-current-text
				{...stylex.props(s.statefulText)}
			>
				<StatefulLetters value={props.value} />
			</span>
		</>
	)
}

export function StatefulButton(props: StatefulButtonProps) {
	const state = () => props.state ?? 'idle'
	const busy = () => state() === 'loading'
	const text = () => {
		if (state() === 'loading') return props.loadingText ?? 'Loading'
		if (state() === 'success') return props.successText ?? 'Done'
		if (state() === 'error') return props.errorText ?? 'Try again'
		return props.children
	}
	const rest = omit(
		props,
		'state',
		'loadingText',
		'successText',
		'errorText',
		'icon',
		'iconPosition',
		'children',
		'disabled',
		'variant',
		'size',
		'shape',
		'active',
		'styles',
		'class',
	)
	let controller: { sync: () => void } | undefined
	const attach = motion<HTMLElement>((element: HTMLElement) => {
		return attachStatefulButton(element, {
			onController: (next) => (controller = next),
		})
	})
	createEffect(
		() => ({ state: state(), text: text() }),
		() => {
			controller?.sync()
		},
	)
	// The busy state is this button's own content, not the faded `button()`
	// loading look.
	const look = () =>
		button(
			{
				variant: props.variant,
				size: props.size,
				shape: props.shape,
				active: props.active,
				busyContent: true,
			},
			props.styles,
		)
	return (
		<button
			type="button"
			{...rest}
			ref={attach}
			disabled={props.disabled || busy()}
			aria-busy={busy() ? 'true' : 'false'}
			{...look()}
			class={[look().class, props.class]}
		>
			<span
				data-stateful-content
				aria-live="polite"
				{...stylex.props(s.statefulContent)}
			>
				<Show when={state() === 'loading'}>
					<span
						data-stateful-icon
						data-icon-key="loading"
						data-icon-position="left"
						{...stylex.props(s.statefulIconSlot)}
					>
						<IconLoaderCircle
							aria-hidden="true"
							{...stylex.props(s.statefulSpinner)}
						/>
					</span>
				</Show>
				<Show when={state() === 'success'}>
					<span
						data-stateful-icon
						data-icon-key="success"
						data-icon-position="left"
						{...stylex.props(s.statefulIconSlot)}
					>
						<IconCheck aria-hidden="true" {...stylex.props(s.statefulGlyph)} />
					</span>
				</Show>
				<Show when={state() === 'error'}>
					<span
						data-stateful-icon
						data-icon-key="error"
						data-icon-position="left"
						{...stylex.props(s.statefulIconSlot)}
					>
						<IconX aria-hidden="true" {...stylex.props(s.statefulGlyph)} />
					</span>
				</Show>
				<span data-stateful-text-slot {...stylex.props(s.statefulTextSlot)}>
					<span
						aria-hidden="true"
						data-stateful-measure
						{...stylex.props(s.statefulMeasure)}
					>
						<StatefulLetters value={text()} />
					</span>
					<StatefulText value={text()} />
				</span>
				{/* The icon is read once: a JSX prop read twice has no server nodes. */}
				<Show when={state() === 'idle' && props.icon}>
					{(icon) => (
						<span
							data-stateful-icon
							data-icon-key="idle"
							data-icon-position={props.iconPosition ?? 'right'}
							{...stylex.props(
								s.statefulIconSlot,
								props.iconPosition === 'left' && s.statefulIconLeft,
							)}
						>
							{icon()}
						</span>
					)}
				</Show>
			</span>
		</button>
	)
}
