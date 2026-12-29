import type { JSX } from '@solidjs/web'

import { dynamic } from '@solidjs/web'
import {
	children,
	createContext,
	createMemo,
	createSignal,
	For,
	omit,
	Show,
	useContext,
} from 'solid-js'

import type { IconComponent } from '../primitives/icon'
import type {
	CardButtonVariant,
	CardGroupOptions,
	CardOptions,
	CardOrientation,
	CardSurface,
} from '../stylex/card'

export type { CardSurface } from '../stylex/card'
import type { StyleArg } from '../stylex/compose'

import { attachCardGroup } from '../motion/fluid/card-group'
import { cardButton, cardGroup, card as cardStyle } from '../stylex/card'
import { isSlot, mergeStyle } from '../stylex/compose'
import { IconArrowRight, IconX } from './icons'
import { motion } from './motion'

export type CardBorder = NonNullable<CardGroupOptions['border']>

type Entry = { element: HTMLElement; selected: () => boolean }
type GroupState = {
	/** Joins the group; the returned function leaves it. */
	add: (entry: Entry) => () => void
	index: (element: HTMLElement) => number
	active: () => number | null
	selectedIndex: () => number
	count: () => number
	orientation: () => CardOrientation
	columns: () => number
	separated: () => boolean
	divided: () => boolean
	outlined: () => boolean
	fluidHover: () => boolean
}
// No group is a valid state (a standalone card), which Solid 2 cannot express
// as `undefined`.
const GroupContext = createContext<GroupState | null>(null)

// The card's state as `card()` options: each part reads it from here so the
// whole card is styled from one description. The parts' options leave out
// image and leading media, which depend on the resolved parts themselves.
type CardState = {
	options: () => CardOptions
}
const CardContext = createContext<CardState>({ options: () => ({}) })

export type CardGroupProps = Omit<
	JSX.HTMLAttributes<HTMLDivElement>,
	'ref' | 'class'
> & {
	/**
	 * How each card lays its own content out: stacked vertically (media and
	 * header on top) or a horizontal row (leading media, trailing footer).
	 */
	orientation?: CardOrientation
	/** Grid columns. */
	columns?: number
	/**
	 * `none`: borderless, separated only by hairlines. `outlined`: one shared
	 * frame, or one per card when `separated`.
	 */
	border?: CardBorder
	/** Individually shaped cards with a gap between them instead of one block. */
	separated?: boolean
	/** The magnetic highlight that previews where a click will land. */
	fluidHover?: boolean
	class?: string
	/** StyleX overrides on the group, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * Fluid Functionalism card group: owns layout (a list, rows or a grid), the
 * hairlines between cards and the fluid hover highlight. Cards join by
 * position; only an enabled clickable card is a hover target, and the pointer
 * resting on any other card lights nothing.
 */
export function CardGroup(props: CardGroupProps) {
	const [active, setActive] = createSignal<number | null>(null)
	// Cards leave the group from their disposal, an owned scope.
	const [entries, setEntries] = createSignal<Entry[]>([], { ownedWrite: true })
	const selectedIndex = createMemo(() =>
		entries().findIndex((entry) => entry.selected()),
	)
	const view = {
		get orientation() {
			return props.orientation ?? 'card'
		},
		get columns() {
			return props.columns ?? 1
		},
		get separated() {
			return props.separated ?? false
		},
		get outlined() {
			return props.border === 'outlined'
		},
		get fluid() {
			return props.fluidHover ?? true
		},
	}
	const look = () =>
		cardGroup({
			border: props.border,
			separated: props.separated,
			columns: props.columns,
		})
	// Off, no hover at all; turning it on or off re-attaches.
	const attach = motion(
		(element: HTMLElement) =>
			view.fluid
				? attachCardGroup(element, {
						highlight: look().highlight(),
						onActiveChange: setActive,
					})
				: () => {},
		() => view.fluid,
	)
	const group: GroupState = {
		add(entry) {
			setEntries((list) =>
				[...list, entry].sort((a, c) =>
					a.element.compareDocumentPosition(c.element) &
					Node.DOCUMENT_POSITION_FOLLOWING
						? -1
						: 1,
				),
			)
			return () => setEntries((list) => list.filter((item) => item !== entry))
		},
		index: (element) =>
			entries().findIndex((entry) => entry.element === element),
		active,
		selectedIndex,
		count: () => entries().length,
		orientation: () => view.orientation,
		columns: () => view.columns,
		separated: () => view.separated,
		divided: () => !view.separated,
		outlined: () => view.outlined,
		fluidHover: () => view.fluid,
	}
	const rest = omit(
		props,
		'orientation',
		'columns',
		'border',
		'separated',
		'fluidHover',
		'class',
		'styles',
		'children',
	)
	const attrs = () => look().group(props.styles)
	return (
		<GroupContext value={group}>
			<div
				{...rest}
				ref={attach}
				data-slot="card-group"
				data-orientation={props.orientation ?? 'card'}
				{...attrs()}
				class={[attrs().class, props.class]}
				style={mergeStyle(attrs().style, props.style)}
			>
				{props.children}
			</div>
		</GroupContext>
	)
}

export type CardProps = Omit<
	JSX.HTMLAttributes<HTMLDivElement>,
	'onClick' | 'class' | 'ref'
> & {
	/**
	 * Makes the whole card an interactive target; fluid hover previews it.
	 * Renders a stretched link when `href` is set, else a stretched button.
	 */
	onClick?: () => void
	href?: string
	external?: boolean
	/** Accessible name of the stretched link or button. */
	label?: string
	/** Persistent selected state, on top of the transient fluid hover. */
	selected?: boolean
	disabled?: boolean
	/** Shows a dismiss button in the corner. */
	dismissible?: boolean
	/**
	 * Where a pointer can hover, keep the dismiss control hidden until the card
	 * is hovered or holds focus. Touch always shows it. Pass false for an
	 * always-visible control.
	 */
	dismissOnHover?: boolean
	onDismiss?: () => void
	/**
	 * Visual surface of a standalone card (`'plain'` transparent by default, or
	 * `'raised'` for a padded elevated tile around free-form content or Card
	 * parts). Ignored inside a `CardGroup`.
	 */
	surface?: CardSurface
	/** Standalone layout. Defaults to stacked. A group sets the orientation of all its cards. */
	orientation?: CardOrientation
	/** Pins this card to one density step; omitted, it follows the size theme. */
	size?: CardOptions['size']
	class?: string
	/** StyleX overrides on the card, composed after Glaze's. */
	styles?: StyleArg
}

const touches = (i: number, self: number, step: number) =>
	i === self || i === self + step

const isImage = (node: unknown) => isSlot(node, 'card-image')

/**
 * An inline card holding a CardImage reflows: the image leads and the other
 * parts ride in a centred column beside it (FF splits the child list the same
 * way).
 */
function CardParts(props: {
	inlineImage: boolean
	parts: JSX.Element[]
	options: CardOptions
}) {
	return (
		<Show when={props.inlineImage} fallback={props.parts}>
			<For each={props.parts.filter(isImage)}>{(node) => node}</For>
			<div {...cardStyle(props.options).inlineColumn()}>
				<For each={props.parts.filter((node) => !isImage(node))}>
					{(node) => node}
				</For>
			</div>
		</Show>
	)
}

/**
 * Fluid Functionalism Card: shadcn's compositional card with transparent,
 * borderless surfaces, a weight-animated title and, inside a CardGroup, hover
 * previews and hairline dividers.
 */
export function Card(props: CardProps) {
	const group = useContext(GroupContext)
	const [element, setElement] = createSignal<HTMLElement | null>(null, {
		ownedWrite: true,
	})
	const view = {
		get orientation(): CardOrientation {
			return group?.orientation() ?? props.orientation ?? 'card'
		},
		get inline() {
			return this.orientation === 'inline'
		},
		get inlineImage() {
			return this.inline && image()
		},
		get interactive() {
			return (!!props.href || !!props.onClick) && !props.disabled
		},
		get overMedia() {
			return image()
		},
		get hideOnHover() {
			return props.dismissOnHover ?? true
		},
		get index() {
			const el = element()
			return group && el ? group.index(el) : -1
		},
		get active() {
			return group?.active() ?? null
		},
		get selectedIndex() {
			return group?.selectedIndex() ?? -1
		},
		get columns() {
			return group?.columns() ?? 1
		},
		get count() {
			return group?.count() ?? 1
		},
		get divided() {
			return group?.divided() ?? false
		},
		get separated() {
			return group?.separated() ?? true
		},
		get outlined() {
			return group?.outlined() ?? false
		},
		// Divider geometry: a hairline toward the neighbour below and to the
		// right, dropped next to the lit or selected card so the highlight and
		// the selection fill read clean.
		get showBottom() {
			const self = this.index
			return (
				this.divided &&
				self >= 0 &&
				self + this.columns < this.count &&
				!(
					touches(this.active ?? -1, self, this.columns) ||
					touches(this.selectedIndex, self, this.columns)
				)
			)
		},
		get showRight() {
			const self = this.index
			return (
				this.divided &&
				self >= 0 &&
				self % this.columns < this.columns - 1 &&
				self + 1 < this.count &&
				!(
					touches(this.active ?? -1, self, 1) ||
					touches(this.selectedIndex, self, 1)
				)
			)
		},
	}
	const selected = createMemo(() => !!props.selected)
	const register = motion((el: HTMLElement) => {
		setElement(el)
		const leave = group?.add({ element: el, selected })
		return () => {
			leave?.()
			setElement(null)
		}
	})
	const partOptions = createMemo((): CardOptions => ({
		surface: props.surface,
		orientation: view.orientation,
		selected: props.selected,
		disabled: props.disabled,
		interactive: view.interactive,
		grouped: !!group,
		fluidHover: group?.fluidHover(),
		framed: !!group && view.separated && view.outlined,
		dismissible: props.dismissible,
		dismissOnHover: view.hideOnHover,
		size: props.size,
	}))
	// The provider is called here, not rendered around the root, so the parts
	// resolve under this card's context and the image fact derives from them.
	const resolved = children(() => (
		<CardContext value={{ options: partOptions }}>{props.children}</CardContext>
	))
	const parts = () => resolved.toArray()
	// Derived from the resolved parts, so the server renders the same layout.
	const image = createMemo(() => parts().some(isImage))
	const options = createMemo((): CardOptions => ({
		...partOptions(),
		image: image(),
		leadsWithMedia: isSlot(parts()[0], 'card-media'),
	}))
	const rest = omit(
		props,
		'onClick',
		'href',
		'external',
		'label',
		'selected',
		'disabled',
		'dismissible',
		'dismissOnHover',
		'onDismiss',
		'surface',
		'orientation',
		'size',
		'class',
		'styles',
		'children',
	)
	const look = () => cardStyle({ ...options(), bottomDivider: view.showBottom })
	const attrs = () => look().root(props.styles)
	const overlayAttrs = () => look().overlay()
	return (
		<div
			{...rest}
			ref={register}
			data-fluid-hover-index={view.index >= 0 ? view.index : undefined}
			aria-disabled={props.disabled ? 'true' : undefined}
			{...attrs()}
			class={[attrs().class, props.class]}
			style={mergeStyle(attrs().style, props.style)}
		>
			<Show when={props.selected}>
				<span aria-hidden="true" {...look().selectedFill()} />
			</Show>
			<Show when={view.showBottom}>
				<span aria-hidden="true" {...look().dividerBottom()} />
			</Show>
			<Show when={view.showRight}>
				<span aria-hidden="true" {...look().dividerRight()} />
			</Show>
			<Show when={view.interactive}>
				<Show
					when={props.href}
					fallback={
						<button
							type="button"
							onClick={() => props.onClick?.()}
							aria-label={props.label}
							aria-pressed={props.selected ? 'true' : undefined}
							{...overlayAttrs()}
						/>
					}
				>
					<a
						href={props.href}
						onClick={() => props.onClick?.()}
						target={props.external ? '_blank' : undefined}
						rel={props.external ? 'noopener noreferrer' : undefined}
						aria-label={props.label}
						{...overlayAttrs()}
					/>
				</Show>
			</Show>
			<CardParts
				inlineImage={view.inlineImage}
				parts={parts()}
				options={options()}
			/>
			<Show when={props.dismissible}>
				<button
					type="button"
					onClick={() => props.onDismiss?.()}
					aria-label="Dismiss"
					{...look().dismiss()}
				>
					<IconX strokeWidth={1.5} {...cardStyle().dismissIcon()} />
				</button>
			</Show>
		</div>
	)
}

type PartProps<T extends HTMLElement> = Omit<JSX.HTMLAttributes<T>, 'class'> & {
	class?: string
	/** StyleX overrides on the part, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * The header grid: title and description stack, with a CardAction pinned to the
 * top-right column. In an inline card it is the flexible text column.
 */
export function CardHeader(props: PartProps<HTMLDivElement>) {
	const cardState = useContext(CardContext)
	const rest = omit(props, 'class', 'styles', 'children')
	const resolved = children(() => props.children)
	const view = {
		// A CardAction among the children takes its own column.
		get hasAction() {
			return resolved.toArray().some((node) => isSlot(node, 'card-action'))
		},
	}
	const attrs = () =>
		cardStyle({ ...cardState.options(), action: view.hasAction }).header(
			props.styles,
		)
	return (
		<div
			{...rest}
			{...attrs()}
			class={[attrs().class, props.class]}
			style={mergeStyle(attrs().style, props.style)}
		>
			{resolved()}
		</div>
	)
}

export function CardTitle(props: PartProps<HTMLSpanElement>) {
	const cardState = useContext(CardContext)
	const rest = omit(props, 'class', 'styles', 'children')
	const parts = () => cardStyle(cardState.options())
	const attrs = () => parts().title(props.styles)
	return (
		<span
			{...rest}
			{...attrs()}
			class={[attrs().class, props.class]}
			style={mergeStyle(attrs().style, props.style)}
		>
			<span aria-hidden="true" {...parts().titleGhost()}>
				{props.children}
			</span>
			<span {...parts().titleText()}>{props.children}</span>
		</span>
	)
}

export function CardDescription(props: PartProps<HTMLParagraphElement>) {
	const rest = omit(props, 'class', 'styles')
	const attrs = () => cardStyle().description(props.styles)
	return (
		<p
			{...rest}
			{...attrs()}
			class={[attrs().class, props.class]}
			style={mergeStyle(attrs().style, props.style)}
		/>
	)
}

/** Pinned to the header's top-right column; above the stretched overlay. */
export function CardAction(props: PartProps<HTMLDivElement>) {
	const rest = omit(props, 'class', 'styles')
	const attrs = () => cardStyle().action(props.styles)
	return (
		<div
			{...rest}
			{...attrs()}
			class={[attrs().class, props.class]}
			style={mergeStyle(attrs().style, props.style)}
		/>
	)
}

export function CardContent(props: PartProps<HTMLDivElement>) {
	const cardState = useContext(CardContext)
	const rest = omit(props, 'class', 'styles')
	const attrs = () => cardStyle(cardState.options()).content(props.styles)
	return (
		<div
			{...rest}
			{...attrs()}
			class={[attrs().class, props.class]}
			style={mergeStyle(attrs().style, props.style)}
		/>
	)
}

/**
 * The actions row, above the stretched overlay so buttons stay clickable. In an
 * inline card it is the trailing slot.
 */
export function CardFooter(props: PartProps<HTMLDivElement>) {
	const cardState = useContext(CardContext)
	const rest = omit(props, 'class', 'styles')
	const attrs = () => cardStyle(cardState.options()).footer(props.styles)
	return (
		<div
			{...rest}
			{...attrs()}
			class={[attrs().class, props.class]}
			style={mergeStyle(attrs().style, props.style)}
		/>
	)
}

export type CardLogo = string | [string, string]

type CardMediaOwn = {
	logo?: CardLogo
	logoAlt?: string
	icon?: IconComponent
	/**
	 * Tint the icon tile with the brand accent and draw its icon in that accent.
	 * Cards with a hover fill keep the tile neutral. Logos are unchanged.
	 * @default false
	 */
	accent?: boolean
	/** Logo edge length in px. */
	size?: number
	class?: string
	/** StyleX overrides on the icon tile (e.g. a tint), composed after Glaze's. */
	styles?: StyleArg
	/** StyleX overrides on the tile's glyph (e.g. its color). */
	iconStyles?: StyleArg
}

/**
 * Native attributes and handlers land on the outer `<span>` (tile or logo
 * strip).
 */
export type CardMediaProps = Omit<
	JSX.HTMLAttributes<HTMLSpanElement>,
	keyof CardMediaOwn | 'children' | 'ref'
> &
	CardMediaOwn

/**
 * A leading icon or brand logo(s); a tuple renders a connected logo pair. The
 * icon sits in a 32px tinted tile so it reads as a media slot.
 */
export function CardMedia(props: CardMediaProps) {
	const native = omit(
		props,
		'logo',
		'logoAlt',
		'accent',
		'icon',
		'size',
		'class',
		'styles',
		'iconStyles',
	)
	const cardState = useContext(CardContext)
	const logos = () =>
		props.logo === undefined
			? []
			: Array.isArray(props.logo)
				? props.logo
				: [props.logo]
	const parts = () =>
		cardStyle({ ...cardState.options(), mediaAccent: props.accent })
	const tile = () => parts().media(props.styles)
	const strip = () => parts().logos()
	const Icon = dynamic(() => props.icon)
	return (
		<Show
			when={props.logo}
			fallback={
				<Show when={props.icon}>
					<span
						{...native}
						{...tile()}
						class={[tile().class, props.class]}
						style={mergeStyle(tile().style, props.style)}
					>
						<Icon
							size={16}
							strokeWidth={1.5}
							{...parts().mediaIcon(props.iconStyles)}
						/>
					</span>
				</Show>
			}
		>
			<span
				{...native}
				{...strip()}
				class={[strip().class, props.class]}
				style={mergeStyle(strip().style, props.style)}
			>
				<For each={logos()}>
					{(src, i) => (
						<span {...parts().logo()}>
							<Show when={i() > 0}>
								<span aria-hidden="true" {...parts().logoJoin()} />
							</Show>
							<img
								src={src}
								alt={props.logoAlt ?? ''}
								width={props.size ?? 22}
								height={props.size ?? 22}
								{...parts().logoImage()}
								style={`width:${props.size ?? 22}px;height:${props.size ?? 22}px`}
							/>
						</span>
					)}
				</For>
			</span>
		</Show>
	)
}

type CardImageOwn = {
	src: string
	alt?: string
	class?: string
	/** StyleX overrides on the image (e.g. a height cap), composed after Glaze's. */
	styles?: StyleArg
}

/** Native attributes and handlers land on the `<img>`. */
export type CardImageProps = Omit<
	JSX.ImgHTMLAttributes<HTMLImageElement>,
	keyof CardImageOwn | 'children' | 'ref'
> &
	CardImageOwn

/**
 * The prominent, full-bleed image: a 16:9 banner when stacked, a 160px leading
 * square in an inline card.
 */
export function CardImage(props: CardImageProps) {
	const native = omit(props, 'src', 'alt', 'class', 'styles')
	const cardState = useContext(CardContext)
	const attrs = () => cardStyle(cardState.options()).image(props.styles)
	return (
		<img
			{...native}
			src={props.src}
			alt={props.alt ?? ''}
			{...attrs()}
			class={[attrs().class, props.class]}
			style={mergeStyle(attrs().style, props.style)}
		/>
	)
}

/** Small uppercase label above the title. */
export function CardEyebrow(props: PartProps<HTMLSpanElement>) {
	const rest = omit(props, 'class', 'styles')
	const attrs = () => cardStyle().eyebrow(props.styles)
	return (
		<span
			{...rest}
			{...attrs()}
			class={[attrs().class, props.class]}
			style={mergeStyle(attrs().style, props.style)}
		/>
	)
}

type CardFeatureOwn = {
	icon?: IconComponent
	title: string
	description?: string
	/** StyleX overrides for the row, composed after Glaze's. */
	styles?: StyleArg
}

/** Native attributes and handlers land on the row's `<div>`. */
export type CardFeatureProps = Omit<
	JSX.HTMLAttributes<HTMLDivElement>,
	keyof CardFeatureOwn | 'children' | 'ref'
> &
	CardFeatureOwn

/** An icon, title and description row for feature lists inside CardContent. */
export function CardFeature(props: CardFeatureProps) {
	const native = omit(props, 'icon', 'title', 'description', 'styles')
	const Icon = dynamic(() => props.icon)
	const parts = cardStyle()
	const row = () => parts.feature(props.styles)
	return (
		<div
			{...native}
			{...row()}
			class={[row().class, props.class]}
			style={mergeStyle(row().style, props.style)}
		>
			<Show when={props.icon}>
				<Icon size={16} strokeWidth={1.5} {...parts.featureIcon()} />
			</Show>
			<div {...parts.featureText()}>
				<span {...parts.featureTitle()}>{props.title}</span>
				<Show when={props.description}>
					<span {...parts.featureDescription()}>{props.description}</span>
				</Show>
			</div>
		</div>
	)
}

type CardButtonOwn = {
	children?: JSX.Element
	onClick?: () => void
	href?: string
	variant?: CardButtonVariant
	icon?: IconComponent
	iconPosition?: 'start' | 'end'
	/** Opens the href in a new tab and appends an outward arrow glyph. */
	external?: boolean
	disabled?: boolean
}

/**
 * Native attributes and handlers land on the `<button>` (or the `<a>` when
 * `href` is set). `onClick` keeps Glaze's no-argument form.
 */
export type CardButtonProps = Omit<
	JSX.HTMLAttributes<HTMLElement>,
	keyof CardButtonOwn | 'ref'
> &
	CardButtonOwn

/**
 * A self-contained footer action (the card does not depend on Button). Renders
 * an anchor when `href` is set.
 */
export function CardButton(props: CardButtonProps) {
	const native = omit(
		props,
		'children',
		'onClick',
		'href',
		'variant',
		'icon',
		'iconPosition',
		'external',
		'disabled',
		'class',
	)
	const position = () =>
		props.iconPosition ?? (props.external ? 'end' : 'start')
	const look = () => cardButton({ variant: props.variant })
	const glyph = () =>
		props.icon && <Icon size={14} strokeWidth={1.5} {...look().glyph()} />
	const inner = () => (
		<>
			<Show when={position() === 'start'}>{glyph()}</Show>
			<span {...look().label()}>{props.children}</span>
			<Show when={position() === 'end'}>{glyph()}</Show>
			<Show when={props.external}>
				<IconArrowRight size={13} strokeWidth={1.5} {...look().external()} />
			</Show>
		</>
	)
	const attrs = () => look().root()
	const Icon = dynamic(() => props.icon)
	return (
		<Show
			when={props.href}
			fallback={
				<button
					{...(native as JSX.ButtonHTMLAttributes<HTMLButtonElement>)}
					type="button"
					onClick={() => props.onClick?.()}
					disabled={props.disabled}
					{...attrs()}
					class={[attrs().class, props.class]}
				>
					{inner()}
				</button>
			}
		>
			<a
				{...(native as JSX.AnchorHTMLAttributes<HTMLAnchorElement>)}
				href={props.href}
				onClick={() => props.onClick?.()}
				target={props.external ? '_blank' : undefined}
				rel={props.external ? 'noopener noreferrer' : undefined}
				{...attrs()}
				class={[attrs().class, props.class]}
			>
				{inner()}
			</a>
		</Show>
	)
}

export type { CardButtonVariant, CardOrientation }
