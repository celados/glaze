import type { JSX } from '@solidjs/web'

import { IconMoreVertical, IconEye, IconEyeOff } from '@celados/glaze/icons'
import * as stylex from '@stylexjs/stylex'
import { createSignal, Show, untrack } from 'solid-js'

import { DigitSwap } from '../../effects/text-motion'
import { compactMotion, compactPress } from '../../shared/compact-motion'
import { CompactSwap } from './compact-swap'
import { attachCardFolder } from './motion'
import { cardFolderStyles as s } from './styles'
export type CardFolderProps = {
	title: string
	cardNumber: string
	expiry: string
	cvv: string
	card: JSX.Element
	open?: boolean
	defaultOpen?: boolean
	onOpenChange?: (open: boolean) => void
	detailsVisible?: boolean
	defaultDetailsVisible?: boolean
	onDetailsVisibleChange?: (visible: boolean) => void
	onClick?: () => void
	onAction?: () => void
	ariaLabel?: string
	actionLabel?: string
	disabled?: boolean
	class?: string
	cardClass?: string
}

export function CardFolder(props: CardFolderProps) {
	const [internal, setInternal] = createSignal(
			untrack(() => props.defaultOpen ?? false),
		),
		[internalDetails, setInternalDetails] = createSignal(
			untrack(() => props.defaultDetailsVisible ?? false),
		)
	const open = () => props.open ?? internal(),
		details = () => props.detailsVisible ?? internalDetails()
	const digits = () => props.cardNumber.replace(/\D/g, ''),
		last = () => digits().slice(-4).padStart(4, '•'),
		revealed = () =>
			digits()
				.match(/.{1,4}/g)
				?.join(' ') ?? last()
	const number = () => (details() ? revealed() : `•••• •••• •••• ${last()}`),
		cvv = () =>
			details() ? props.cvv : '•'.repeat(Math.max(3, props.cvv.length))
	const key = () => (details() ? 'revealed' : 'masked'),
		direction = () => (details() ? ('up' as const) : ('down' as const))
	const attach = compactMotion(open, attachCardFolder),
		press = compactPress(),
		privacyPress = compactPress(),
		actionPress = compactPress()
	return (
		<div
			ref={attach}
			data-open={open() ? 'true' : 'false'}
			data-details-visible={details() ? 'true' : 'false'}
			class={[stylex.attrs(s.root).class, props.class]}
		>
			<button
				ref={press}
				type="button"
				disabled={props.disabled}
				aria-label={
					props.ariaLabel ??
					`${open() ? 'Close' : 'Open'} ${props.title}, card ending in ${last()}, expires ${props.expiry}`
				}
				aria-expanded={open() ? 'true' : 'false'}
				onClick={() => {
					if (props.disabled) return
					const next = !open()
					if (props.open === undefined) setInternal(next)
					props.onOpenChange?.(next)
					props.onClick?.()
				}}
				{...stylex.attrs(s.trigger)}
			>
				<span
					data-card-back
					data-slot="card-folder-back"
					aria-hidden="true"
					{...stylex.attrs(s.back)}
				/>
				<span
					data-card-artwork
					aria-hidden="true"
					class={[stylex.attrs(s.card).class, props.cardClass]}
				>
					{props.card}
				</span>
			</button>
			<span
				data-card-front
				aria-hidden={open() ? 'true' : undefined}
				inert={open()}
				{...stylex.attrs(s.front)}
			>
				<svg
					aria-hidden="true"
					viewBox="0 0 384 110"
					preserveAspectRatio="none"
					{...stylex.attrs(s.svg)}
				>
					<path
						d="M0 17C15 7 31 4 49 4H87C110 4 126 17 144 32L158 44C176 59 206 59 225 43L240 30C257 16 271 4 295 4H335C354 4 370 8 384 18V94C384 103 377 110 368 110H16C7 110 0 103 0 94Z"
						stroke-opacity="0.12"
						vector-effect="non-scaling-stroke"
						{...stylex.attrs(s.fill)}
					/>
					<path
						d="M10 21C22 13 35 11 51 11H85C105 11 120 23 137 37L153 50C175 68 208 68 231 49L246 36C262 23 275 11 297 11H333C350 11 363 14 374 22V89C374 97 369 101 360 101H24C15 101 10 96 10 89Z"
						stroke-dasharray="5 5"
						stroke-linecap="round"
						stroke-opacity="0.22"
						vector-effect="non-scaling-stroke"
						{...stylex.attrs(s.stitch)}
					/>
				</svg>
				<span {...stylex.attrs(s.frontContent)}>
					<span {...stylex.attrs(s.details)}>
						<button
							ref={privacyPress}
							type="button"
							disabled={props.disabled}
							tabindex={open() ? -1 : undefined}
							aria-label={details() ? 'Hide card details' : 'Show card details'}
							aria-pressed={details() ? 'true' : 'false'}
							onClick={() => {
								if (props.disabled) return
								const next = !details()
								if (props.detailsVisible === undefined) setInternalDetails(next)
								props.onDetailsVisibleChange?.(next)
							}}
							{...stylex.attrs(s.privacy, open() && s.noPointer)}
						>
							<CompactSwap kind="scale" value={key()}>
								<Show when={details()} fallback={<IconEye size={16} />}>
									<IconEyeOff size={16} />
								</Show>
							</CompactSwap>
						</button>
						<span {...stylex.attrs(s.detailsColumns)}>
							<span {...stylex.attrs(s.column)}>
								<span {...stylex.attrs(s.eyebrow)}>Expiry</span>
								<span {...stylex.attrs(s.value)}>{props.expiry}</span>
							</span>
							<span {...stylex.attrs(s.column)}>
								<span {...stylex.attrs(s.eyebrow)}>CVV</span>
								<DigitSwap
									value={cvv()}
									animationKey={key()}
									direction={direction()}
									class={stylex.attrs(s.value).class}
								/>
							</span>
						</span>
					</span>
					<span {...stylex.attrs(s.bottom)}>
						<span {...stylex.attrs(s.title)}>{props.title}</span>
						<DigitSwap
							value={number()}
							animationKey={key()}
							direction={direction()}
							suffixLength={4}
							glyphStyles={details() ? s.foreground : s.muted}
							suffixStyles={s.foreground}
							class={stylex.attrs(s.number).class}
						/>
					</span>
				</span>
			</span>
			<Show when={props.onAction}>
				<button
					ref={actionPress}
					data-card-action
					type="button"
					disabled={props.disabled}
					aria-label={props.actionLabel ?? `Open actions for ${props.title}`}
					onClick={() => props.onAction?.()}
					{...stylex.attrs(s.action)}
				>
					<IconMoreVertical size={16} />
				</button>
			</Show>
		</div>
	)
}
