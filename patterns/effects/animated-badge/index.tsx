import {
	IconCircle,
	IconInfo,
	IconCheck,
	IconTriangleAlert,
	IconX,
	IconLoaderCircle,
} from '@celados/glaze/icons'
import { type JSX } from '@solidjs/web'
import * as stylex from '@stylexjs/stylex'
import { Show } from 'solid-js'

import { textControllerRef } from '../text-motion'
import { attachAnimatedBadge, type AnimatedBadgeStatus } from './motion'
import { badgeStyles as s } from './styles'
export type AnimatedBadgeProps = {
	status?: AnimatedBadgeStatus
	size?: 'sm' | 'md'
	children?: JSX.Element
	icon?: JSX.Element
	showIcon?: boolean
	pulse?: boolean
	contentKey?: string | number
	class?: string
	'aria-live'?: 'off' | 'polite' | 'assertive'
}
export function AnimatedBadge(props: AnimatedBadgeProps) {
	const status = () => props.status ?? 'neutral',
		size = () => props.size ?? 'md'
	const ref = textControllerRef(
		() => ({
			status: status(),
			pulse: props.pulse,
			customIcon: props.icon !== undefined,
			contentKey:
				props.contentKey ??
				(typeof props.children === 'string' ||
				typeof props.children === 'number'
					? props.children
					: status()),
		}),
		attachAnimatedBadge,
	)
	const iconAttrs = () => stylex.props(size() === 'sm' ? s.iconSm : s.iconMd)
	const icon = () => {
		switch (status()) {
			case 'neutral':
				return <IconCircle {...iconAttrs()} />
			case 'info':
				return <IconInfo {...iconAttrs()} />
			case 'success':
				return <IconCheck {...iconAttrs()} />
			case 'warning':
				return <IconTriangleAlert {...iconAttrs()} />
			case 'danger':
				return <IconX {...iconAttrs()} />
			case 'loading':
				return <IconLoaderCircle {...iconAttrs()} />
		}
	}
	return (
		<span
			ref={ref}
			{...stylex.props(s.root, s[status()], s[size()])}
			class={[stylex.props(s.root, s[status()], s[size()]).class, props.class]}
			aria-live={props['aria-live']}
		>
			<Show when={props.showIcon !== false}>
				<span {...stylex.props(s.part)}>
					<span data-badge-icon aria-hidden="true" {...stylex.props(s.icon)}>
						<span data-badge-spin {...stylex.props(s.icon)}>
							{props.icon ?? icon()}
						</span>
					</span>
				</span>
			</Show>
			<Show when={props.children != null}>
				<span {...stylex.props(s.part)}>
					<span data-badge-label {...stylex.props(s.label)}>
						{props.children}
					</span>
				</span>
			</Show>
		</span>
	)
}
