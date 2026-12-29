import type { JSX } from '@solidjs/web'

import { dynamic } from '@solidjs/web'
import {
	createEffect,
	createMemo,
	children,
	createContext,
	createSignal,
	omit,
	Show,
	useContext,
} from 'solid-js'

import type { IconComponent } from '../primitives/icon'
import type {
	BannerActionVariant,
	BannerContrast,
	BannerOptions,
	BannerStatus,
	BannerVariant,
} from '../stylex/banner'
import type { StyleArg } from '../stylex/compose'

import { attachBannerMotion } from '../motion/fluid/banner'
import { bannerActionStyleList, banner as bannerStyle } from '../stylex/banner'
import { button, buttonStyle } from '../stylex/button'
import { isSlot, mergeStyle } from '../stylex/compose'
import { IconInfo, IconX } from './icons'
import { motion } from './motion'
import { StatusGlyph } from './status-glyph'

// The parts answer to a description in the banner without a `:has()` selector:
// the banner learns it from its resolved children and tells them by context.
type BannerState = { hasDescription: () => boolean }
const BannerContext = createContext<BannerState>({
	hasDescription: () => false,
})

function BannerChildren(props: {
	onDescription: (has: boolean) => void
	children?: JSX.Element
}) {
	const resolved = children(() => props.children)
	createEffect(
		() => resolved.toArray().some((node) => isSlot(node, 'banner-description')),
		(has) => {
			props.onDescription(has)
		},
	)
	// Read in JSX, a tracked scope: a body read would warn and never update.
	return <>{resolved()}</>
}

export type { BannerActionVariant, BannerContrast, BannerStatus, BannerVariant }

export type BannerProps = Omit<
	JSX.HTMLAttributes<HTMLDivElement>,
	'class' | 'ref'
> & {
	/** Which status color the banner carries. Default `default`. */
	status?: BannerStatus
	/**
	 * The accent, in place of the one `status` implies: a status color, `'gray'`
	 * (ink) or an imported brand bundle (see `Color`).
	 */
	color?: BannerOptions['color']
	/** Radix's high contrast: the glyph and wash come from step 12. */
	highContrast?: boolean
	/**
	 * `low`: neutral fill, colored glyph. `high`: a light wash of the status
	 * color behind the text. Default `low`.
	 */
	contrast?: BannerContrast
	/**
	 * `inline`: a rounded block in the flow of the page. `fixed`: a full-bleed
	 * bar that sticks to the top of its scroll container and pushes the content
	 * below it down. Default `inline`.
	 */
	variant?: BannerVariant
	/** Replaces the status glyph. Rendered in the status color. */
	icon?: IconComponent
	/** Shows a dismiss button. */
	dismissible?: boolean
	/** Called when the dismiss button is pressed. */
	onDismiss?: () => void
	/** Accessible name of the dismiss button. Default `Dismiss`. */
	dismissLabel?: string
	/**
	 * Controls visibility. Omitted, the banner hides itself when dismissed.
	 * Either way, closing collapses its height so the content below slides up; a
	 * closed banner stays in the DOM, hidden, with `inert` on its outer element.
	 */
	open?: boolean
	/** Pins the banner to one density step; omitted, it follows the size theme. */
	size?: BannerOptions['size']
	class?: string
	/** StyleX overrides on the banner, composed after Glaze's. */
	styles?: StyleArg
}

type ColoredStatus = Exclude<BannerStatus, 'default'>

/**
 * Fluid Functionalism Banner: a status message built from parts. Banner owns
 * the status color, the glyph and the dismiss control; BannerTitle,
 * BannerDescription and BannerActions fill the text column. Appearing and
 * dismissing move the space it takes and the banner on separate springs.
 */
export function Banner(props: BannerProps) {
	const [openState, setOpenState] = createSignal(true)
	const open = createMemo(() => props.open ?? openState())
	// Errors and warnings interrupt a screen reader; the rest wait their turn.
	const role = () =>
		props.role ??
		(props.status === 'error' || props.status === 'warning'
			? 'alert'
			: 'status')
	// The write comes from BannerChildren's render effect (an owned scope).
	const [hasDescription, setHasDescription] = createSignal(false, {
		ownedWrite: true,
	})
	// Open and closed are the host's `inert`: the collapse, fade and grow
	// are CSS transitions on it, and a closed banner keeps its DOM. The
	// attachment gives back a column's gap and moves focus out of a closing
	// banner.
	const host = motion((element: HTMLElement) => attachBannerMotion(element))
	const handleDismiss = () => {
		props.onDismiss?.()
		if (props.open === undefined) setOpenState(false)
	}

	const rest = omit(
		props,
		'status',
		'color',
		'highContrast',
		'contrast',
		'variant',
		'icon',
		'dismissible',
		'onDismiss',
		'dismissLabel',
		'open',
		'size',
		'class',
		'styles',
		'children',
		'role',
	)
	const parts = createMemo(() =>
		bannerStyle({
			status: props.status,
			color: props.color,
			highContrast: props.highContrast,
			contrast: props.contrast,
			variant: props.variant,
			description: hasDescription(),
			size: props.size,
		}),
	)
	const attrs = () => parts().root(props.styles)
	const outlineIcon = () =>
		props.icon ??
		((props.status ?? 'default') === 'default' ? IconInfo : undefined)
	const Outline = dynamic(outlineIcon)
	const glyph = () => {
		return outlineIcon() ? (
			<Outline size={20} strokeWidth={1.5} {...parts().glyphIcon()} />
		) : (
			<StatusGlyph
				status={(props.status ?? 'default') as ColoredStatus}
				{...parts().glyphIcon()}
				strokeClass={parts().glyphStroke().class}
			/>
		)
	}
	return (
		<div ref={host} inert={!open()} {...parts().host()}>
			<div {...parts().item()}>
				<div {...parts().shell()}>
					<div
						{...rest}
						role={role()}
						{...attrs()}
						class={[attrs().class, props.class]}
						style={mergeStyle(attrs().style, props.style)}
					>
						<span aria-hidden="true" {...parts().glyph()}>
							{glyph()}
						</span>
						<BannerContext value={{ hasDescription }}>
							<BannerChildren onDescription={setHasDescription}>
								{props.children}
							</BannerChildren>
						</BannerContext>
						<Show when={props.dismissible}>
							<button
								type="button"
								onClick={handleDismiss}
								aria-label={props.dismissLabel ?? 'Dismiss'}
								{...parts().dismiss()}
							>
								<IconX strokeWidth={1.5} {...parts().dismissIcon()} />
							</button>
						</Show>
					</div>
				</div>
			</div>
		</div>
	)
}

type PartProps<T extends HTMLElement> = Omit<JSX.HTMLAttributes<T>, 'class'> & {
	class?: string
	/** StyleX overrides on the part, composed after Glaze's. */
	styles?: StyleArg
}

export function BannerTitle(props: PartProps<HTMLParagraphElement>) {
	const rest = omit(props, 'class', 'styles')
	const attrs = () => bannerStyle().title(props.styles)
	return (
		<p
			{...rest}
			{...attrs()}
			class={[attrs().class, props.class]}
			style={mergeStyle(attrs().style, props.style)}
		/>
	)
}

export function BannerDescription(props: PartProps<HTMLParagraphElement>) {
	const rest = omit(props, 'class', 'styles')
	const attrs = () => bannerStyle().description(props.styles)
	return (
		<p
			{...rest}
			{...attrs()}
			class={[attrs().class, props.class]}
			style={mergeStyle(attrs().style, props.style)}
		/>
	)
}

export function BannerActions(props: PartProps<HTMLDivElement>) {
	const banner = useContext(BannerContext)
	const rest = omit(props, 'class', 'styles')
	const attrs = () =>
		bannerStyle({ description: banner.hasDescription() }).actions(props.styles)
	return (
		<div
			{...rest}
			{...attrs()}
			class={[attrs().class, props.class]}
			style={mergeStyle(attrs().style, props.style)}
		/>
	)
}

export type BannerActionProps = Omit<
	JSX.ButtonHTMLAttributes<HTMLButtonElement>,
	'children'
> & {
	/** Default `secondary`. */
	variant?: BannerActionVariant
	/** Renders a link with the action's look. */
	href?: string
	target?: string
	rel?: string
	/** Opens the href in a new tab. */
	external?: boolean
	leadingIcon?: IconComponent
	trailingIcon?: IconComponent
	/** Pressed colors at rest. */
	active?: boolean
	/** StyleX overrides on the action, composed after Glaze's. */
	styles?: StyleArg
	children?: JSX.Element
}

/**
 * The library `button()` look at its compact 28px size, so it presses like
 * every other button and a one-line banner does not grow. Primary is ink on any
 * status; secondary's see-through tint darkens (or, in dark mode, lightens)
 * whatever fill the banner has. Tab order follows the markup: write primary
 * first.
 */
export function BannerAction(props: BannerActionProps) {
	const banner = useContext(BannerContext)
	const rest = omit(
		props,
		'variant',
		'external',
		'styles',
		'href',
		'target',
		'rel',
		'leadingIcon',
		'trailingIcon',
		'active',
		'class',
		'children',
		'type',
	)
	const look = () =>
		button(
			{
				variant: props.variant ?? 'secondary',
				size: 'compact',
				active: props.active,
				leadingIcon: props.leadingIcon !== undefined,
				trailingIcon: props.trailingIcon !== undefined,
			},
			bannerActionStyleList({
				variant: props.variant,
				description: banner.hasDescription(),
			}),
			props.styles,
		)
	const icon = () => buttonStyle().icon()
	const content = () => (
		<>
			<Show when={props.leadingIcon}>
				<LeadingIcon aria-hidden="true" {...icon()} />
			</Show>
			{props.children}
			<Show when={props.trailingIcon}>
				<TrailingIcon aria-hidden="true" {...icon()} />
			</Show>
		</>
	)
	const LeadingIcon = dynamic(() => props.leadingIcon)
	const TrailingIcon = dynamic(() => props.trailingIcon)
	return (
		<Show
			when={props.href !== undefined}
			fallback={
				<button
					type={(props.type as 'button' | undefined) ?? 'button'}
					{...rest}
					data-slot="banner-action"
					{...look()}
					class={[look().class, props.class]}
					style={mergeStyle(look().style, props.style)}
				>
					{content()}
				</button>
			}
		>
			<a
				{...(rest as JSX.AnchorHTMLAttributes<HTMLAnchorElement>)}
				href={props.href}
				target={props.external ? '_blank' : props.target}
				rel={props.external ? 'noopener noreferrer' : props.rel}
				data-slot="banner-action"
				{...look()}
				class={[look().class, props.class]}
			>
				{content()}
			</a>
		</Show>
	)
}
