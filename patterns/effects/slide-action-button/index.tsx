import type { JSX } from '@solidjs/web'

import { motion } from '@celados/glaze/motion'
import * as stylex from '@stylexjs/stylex'
import { createSignal, omit, Show, untrack } from 'solid-js'

import { attachSlideActionButton } from './motion'
import { slideActionStyles as s } from './styles'
export type SlideActionButtonProps = JSX.HTMLAttributes<HTMLDivElement> & {
	children: JSX.Element
	completeLabel?: JSX.Element
	threshold?: number
	resetDelay?: number
	onComplete?: () => void
	thumbClassName?: string
	fillClassName?: string
}
export function SlideActionButton(props: SlideActionButtonProps) {
	const rest = omit(
			props,
			'children',
			'completeLabel',
			'threshold',
			'resetDelay',
			'onComplete',
			'thumbClassName',
			'fillClassName',
			'class',
			'ref',
		),
		[completed, setCompleted] = createSignal(false),
		attach = motion<HTMLDivElement>((element) =>
			attachSlideActionButton(element, setCompleted, () =>
				untrack(() => props.onComplete?.()),
			),
		)
	return (
		<div
			{...rest}
			ref={[attach, props.ref]}
			data-slide-threshold={props.threshold ?? 0.82}
			data-slide-reset={props.resetDelay ?? 1200}
			data-slide-state={completed() ? 'complete' : 'idle'}
			class={[stylex.props(s.root).class, props.class]}
		>
			<span
				data-slide-fill
				aria-hidden="true"
				class={[stylex.props(s.fill).class, props.fillClassName]}
			/>
			<span data-slide-label aria-hidden="true" {...stylex.props(s.label)}>
				{props.children}
			</span>
			<span
				data-slide-complete
				aria-live="polite"
				{...stylex.props(s.complete)}
			>
				<Show when={completed()}>{props.completeLabel ?? 'Complete'}</Show>
			</span>
			<button
				data-slide-thumb
				type="button"
				aria-label={
					typeof props.children === 'string' ? props.children : 'Slide action'
				}
				class={[
					stylex.props(s.thumb, completed() && s.thumbComplete).class,
					props.thumbClassName,
				]}
			>
				<svg viewBox="0 0 24 24" aria-hidden="true" {...stylex.props(s.icon)}>
					<path
						d="M 8 5 L 15 12 L 8 19"
						fill="none"
						stroke="currentColor"
						stroke-linecap="round"
						stroke-linejoin="round"
						stroke-width="2"
					/>
				</svg>
			</button>
		</div>
	)
}
