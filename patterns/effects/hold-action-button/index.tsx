import type { JSX } from '@solidjs/web'

import { motion } from '@celados/glaze/motion'
import * as stylex from '@stylexjs/stylex'
import { createMemo, createSignal, omit, untrack } from 'solid-js'

import { attachHoldActionButton, type HoldState } from './motion'
import { holdActionStyles as s } from './styles'
export type HoldActionButtonProps = Omit<
	JSX.ButtonHTMLAttributes<HTMLButtonElement>,
	| 'type'
	| 'children'
	| 'onClick'
	| 'onPointerDown'
	| 'onPointerUp'
	| 'onPointerCancel'
	| 'onPointerLeave'
	| 'onPointerMove'
	| 'onKeyDown'
	| 'onKeyUp'
> & {
	children: JSX.Element
	type?: 'vertical' | 'horizontal'
	holdingLabel?: JSX.Element
	completeLabel?: JSX.Element
	holdDuration?: number
	onHoldComplete?: () => void
	fillClassName?: string
	labelClassName?: string
}
export function HoldActionButton(props: HoldActionButtonProps) {
	const rest = omit(
			props,
			'children',
			'type',
			'holdingLabel',
			'completeLabel',
			'holdDuration',
			'onHoldComplete',
			'fillClassName',
			'labelClassName',
			'class',
			'ref',
		),
		[state, setState] = createSignal<HoldState>('idle'),
		horizontal = createMemo(() => props.type === 'horizontal'),
		attach = motion<HTMLButtonElement>((element) =>
			attachHoldActionButton(element, setState, () =>
				untrack(() => props.onHoldComplete?.()),
			),
		)
	return (
		<button
			type="button"
			aria-label={
				typeof props.children === 'string' ? props.children : undefined
			}
			{...rest}
			ref={[attach, props.ref]}
			data-hold-type={props.type ?? 'vertical'}
			data-hold-duration={props.holdDuration ?? 1600}
			data-hold-state={state()}
			class={[stylex.props(s.root).class, props.class]}
		>
			<span aria-hidden="true" {...stylex.props(s.clip)}>
				<span
					data-hold-fill
					aria-hidden="true"
					class={[stylex.props(s.fill).class, props.fillClassName]}
				>
					<svg
						data-hold-wave
						viewBox={horizontal() ? '0 0 24 240' : '0 0 240 24'}
						preserveAspectRatio="none"
						aria-hidden="true"
						{...stylex.props(s.wave, horizontal() ? s.horizontal : s.vertical)}
					>
						<path
							d={
								horizontal()
									? 'M0 0h12C2 20 2 40 12 60s10 40 0 60-10 40 0 60 10 40 0 60H0Z'
									: 'M0 12C20 2 40 2 60 12s40 10 60 0 40-10 60 0 40 10 60 0v12H0Z'
							}
							fill="currentColor"
						/>
					</svg>
				</span>
			</span>
			<span class={[stylex.props(s.labels).class, props.labelClassName]}>
				<span data-hold-label {...stylex.props(s.label)}>
					{props.children}
				</span>
				<span
					data-hold-label
					aria-hidden={state() !== 'holding' ? 'true' : 'false'}
					{...stylex.props(s.label, s.hidden)}
				>
					{props.holdingLabel ?? 'Keep holding'}
				</span>
				<span
					data-hold-label
					aria-hidden={state() !== 'complete' ? 'true' : 'false'}
					{...stylex.props(s.label, s.hidden)}
				>
					{props.completeLabel ?? 'Done'}
				</span>
			</span>
		</button>
	)
}
