import {
	Card,
	CardDescription,
	CardGroup,
	CardHeader,
	CardImage,
	CardMedia,
	CardTitle,
} from '@celados/glaze/card'
import { useSurface } from '@celados/glaze/surface'
import { shadows, shape, surfaces } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import {
	createEffect,
	createSignal,
	For,
	onSettled,
	Show,
	untrack,
} from 'solid-js'

import {
	calloutBanner,
	sidebarCalloutGeometry as geometry,
	sidebarCalloutStack,
	type SidebarDocsIcon,
} from './demo-data'
import { icons } from './demo-parts'

const canHover = '@media (hover: hover) and (pointer: fine)'

// The sidebar's footer callouts (FF: FooterCallout and FooterCalloutStack in
// lib/docs/playgrounds/sidebar.tsx, DemoCallout in app/docs/sidebar/page.tsx):
// a Card on a surface one step above the rail, rising another under the
// pointer, as one card or as a sonner-style pile.

const surface = stylex.create({
	l1: {
		backgroundColor: {
			default: surfaces.surface1,
			':hover': { default: null, [canHover]: surfaces.surface2 },
		},
	},
	l2: {
		backgroundColor: {
			default: surfaces.surface2,
			':hover': { default: null, [canHover]: surfaces.surface3 },
		},
	},
	l3: {
		backgroundColor: {
			default: surfaces.surface3,
			':hover': { default: null, [canHover]: surfaces.surface4 },
		},
	},
	l4: {
		backgroundColor: {
			default: surfaces.surface4,
			':hover': { default: null, [canHover]: surfaces.surface5 },
		},
	},
	l5: {
		backgroundColor: {
			default: surfaces.surface5,
			':hover': { default: null, [canHover]: surfaces.surface6 },
		},
	},
	l6: {
		backgroundColor: {
			default: surfaces.surface6,
			':hover': { default: null, [canHover]: surfaces.surface7 },
		},
	},
	l7: {
		backgroundColor: {
			default: surfaces.surface7,
			':hover': { default: null, [canHover]: surfaces.surface8 },
		},
	},
	l8: {
		backgroundColor: {
			default: surfaces.surface8,
			':hover': { default: null, [canHover]: surfaces.surface8 },
		},
	},
})

const s = stylex.create({
	card: {
		overflow: 'hidden',
		borderRadius: shape.container,
		boxShadow: {
			default: shadows.shadow2Inset,
			':hover': { default: null, [canHover]: shadows.shadow3Inset },
		},
		transitionProperty: 'background-color, box-shadow',
		transitionDuration: '80ms',
	},
	flat: { minHeight: 0 },
	inline: { minHeight: 0, paddingLeft: 10 },
	banner: { aspectRatio: '2 / 1', maxHeight: 112 },
	headerBanner: { gap: 0, paddingTop: 12 },
	headerInline: { gap: 2, paddingBlock: 12 },
	truncate: {
		overflow: 'hidden',
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
	},
	caption: { fontSize: 12, lineHeight: '16px' },
	pile: { position: 'relative' },
	layer: {
		position: 'absolute',
		insetInline: 0,
		bottom: 0,
		transformOrigin: 'bottom center',
		transitionProperty: 'transform, opacity',
		transitionDuration: '160ms',
		transitionTimingFunction: 'cubic-bezier(0.2, 0, 0, 1)',
	},
	pileHeight: {
		transitionProperty: 'height',
		transitionDuration: '160ms',
		transitionTimingFunction: 'cubic-bezier(0.2, 0, 0, 1)',
	},
	// `geometry.brand` (StyleX needs literals here).
	brandGlyph: { color: '#6B97FF' },
})

/** Scales every opacity stop of the brand mesh, so one asset gives the ladder. */
function meshAt(src: string, k: number) {
	return src.replace(
		/(stop-opacity='|fill-opacity=')([0-9.]+)/g,
		(_, prefix: string, value: string) =>
			`${prefix}${Math.round(Number(value) * k * 1000) / 1000}`,
	)
}

type CalloutContent = {
	title: string
	description: string
	icon: SidebarDocsIcon
}

/** The card of one callout; the media stays a direct child (Card scans them). */
function CalloutCard(props: {
	variant: 'inline' | 'banner'
	content: CalloutContent
	label: string
	href?: string
	banner?: string
	tile?: string
	onDismiss: () => void
}) {
	// Rests one step above the rail and rises another under the pointer.
	const substrate = useSurface()
	const surfaceStyle = () => surface[`l${Math.min(substrate + 1, 8)}` as 'l1']
	// A function: the card must be created inside the group's context.
	const card = () => (
		<Card
			size="compact"
			dismissible
			onDismiss={props.onDismiss}
			href={props.href ?? '#'}
			label={props.label}
			styles={[
				s.card,
				surfaceStyle(),
				props.variant === 'inline' ? s.inline : s.flat,
			]}
		>
			<Show
				when={props.variant === 'banner'}
				fallback={
					<CardMedia
						icon={icons[props.content.icon]}
						size={18}
						styles={props.tile ? tileStyle(props.tile) : undefined}
						iconStyles={props.tile ? s.brandGlyph : undefined}
					/>
				}
			>
				<CardImage src={props.banner ?? calloutBanner} styles={s.banner} />
			</Show>
			<CardHeader
				styles={props.variant === 'banner' ? s.headerBanner : s.headerInline}
			>
				<CardTitle styles={s.truncate}>{props.content.title}</CardTitle>
				<CardDescription styles={[s.truncate, s.caption]}>
					{props.content.description}
				</CardDescription>
			</CardHeader>
		</Card>
	)
	return (
		<Show when={props.variant === 'inline'} fallback={card()}>
			<CardGroup orientation="inline" fluidHover={false}>
				{card()}
			</CardGroup>
		</Show>
	)
}

const tints = stylex.create({
	t0: { backgroundColor: '#6B97FF40' },
	t1: { backgroundColor: '#6B97FF14' },
	t2: { backgroundColor: '#6B97FF26' },
})
const tileStyle = (tint: string) =>
	tint === geometry.tileTints[0]
		? tints.t0
		: tint === geometry.tileTints[1]
			? tints.t1
			: tints.t2

/** A single anchored callout (the playground's FooterCallout). */
export function FooterCallout(props: {
	variant: 'inline' | 'banner'
	content: CalloutContent
	label: string
	onDismiss: () => void
}) {
	return (
		<CalloutCard
			variant={props.variant}
			content={props.content}
			label={props.label}
			onDismiss={props.onDismiss}
		/>
	)
}

/**
 * The page's callout (DemoCallout): dismissing really removes the card, and the
 * demo brings it back a beat later so the section keeps its subject.
 */
export function RestockingCallout(props: {
	variant: 'inline' | 'banner'
	content: CalloutContent
	label: string
}) {
	const [dismissed, setDismissed] = createSignal(false)
	let restock: ReturnType<typeof setTimeout> | undefined
	onSettled(() => {
		return () => clearTimeout(restock)
	})
	return (
		<Show when={!dismissed()}>
			<CalloutCard
				variant={props.variant}
				content={props.content}
				label={props.label}
				onDismiss={() => {
					setDismissed(true)
					clearTimeout(restock)
					restock = setTimeout(() => setDismissed(false), 1600)
				}}
			/>
		</Show>
	)
}

type PileCard = (typeof sidebarCalloutStack)[number]

/**
 * A sonner-style pile of three cards: each peeks 12px behind the front one,
 * scaling down a step, capped at two peeks. Only the inline pile fans out on
 * hover; dismissing the front card promotes the one below. Each card keeps its
 * own step of the brand-blue ladder.
 */
export function FooterCalloutStack(props: {
	variant: 'inline' | 'banner'
	onEmpty: () => void
}) {
	const [cards, setCards] = createSignal<readonly PileCard[]>([
		...sidebarCalloutStack,
	])
	const [leaving, setLeaving] = createSignal<string | null>(null)
	const [hovered, setHovered] = createSignal(false)
	const expanded = () => props.variant === 'inline' && hovered()
	const [cardH, setCardH] = createSignal<number>(
		untrack(() =>
			props.variant === 'banner'
				? geometry.bannerHeight
				: geometry.inlineHeight,
		),
	)
	// The front card's measured height drives the pile: a banner's follows the
	// rail's width.
	const wrappers = new Map<string, HTMLDivElement>()
	const [front, setFront] = createSignal<HTMLDivElement | undefined>()
	createEffect(
		() => cards()[0]?.id,
		(id) => {
			setFront(id ? wrappers.get(id) : undefined)
		},
	)
	createEffect(front, (element) => {
		if (!element) return
		const measure = () => {
			if (element.offsetHeight) setCardH(element.offsetHeight)
		}
		measure()
		const observer = new ResizeObserver(measure)
		observer.observe(element)
		return () => observer.disconnect()
	})
	onSettled(() => {
		const element = wrappers.get(cards()[0]?.id ?? '')
		if (element) setFront(element)
	})

	const collapsedHeight = () =>
		cardH() +
		Math.min(Math.max(cards().length - 1, 0), geometry.maxPeek) * geometry.peek
	const expandedHeight = () =>
		cards().length * cardH() + Math.max(cards().length - 1, 0) * geometry.gap

	let exit: ReturnType<typeof setTimeout> | undefined
	onSettled(() => {
		return () => clearTimeout(exit)
	})
	const dismiss = (id: string) => {
		setLeaving(id)
		clearTimeout(exit)
		exit = setTimeout(() => {
			const next = cards().filter((card) => card.id !== id)
			setLeaving(null)
			setCards(next)
			if (next.length === 0) props.onEmpty()
		}, 120)
	}

	return (
		<div
			{...stylex.props(s.pile, s.pileHeight)}
			style={`height:${expanded() ? expandedHeight() : collapsedHeight()}px`}
			onPointerEnter={() => setHovered(true)}
			onPointerLeave={() => setHovered(false)}
		>
			<For each={cards()}>
				{(card, index) => {
					const peek = () => Math.min(index(), geometry.maxPeek)
					const step = () =>
						sidebarCalloutStack.findIndex((item) => item.id === card.id)
					const transform = () =>
						leaving() === card.id
							? 'translateY(0px) scale(0.9)'
							: expanded()
								? `translateY(${-index() * (cardH() + geometry.gap)}px) scale(1)`
								: `translateY(${-peek() * geometry.peek}px) scale(${1 - peek() * geometry.scale})`
					const opacity = () =>
						leaving() === card.id
							? 0
							: expanded() || index() <= geometry.maxPeek
								? 1
								: 0
					return (
						<div
							ref={(node: HTMLDivElement) => {
								wrappers.set(card.id, node)
								if (untrack(index) === 0) setFront(node)
							}}
							{...stylex.props(s.layer)}
							style={`z-index:${100 - index()};transform:${transform()};opacity:${opacity()}`}
						>
							<CalloutCard
								variant={props.variant}
								content={{
									title: card.title,
									description: card.desc,
									icon: card.icon,
								}}
								label={`${card.title} — ${card.desc}`}
								banner={meshAt(
									calloutBanner,
									geometry.meshSteps[step()] ?? 0.4,
								)}
								tile={geometry.tileTints[step()] ?? geometry.tileTints[2]}
								onDismiss={() => dismiss(card.id)}
							/>
						</div>
					)
				}}
			</For>
		</div>
	)
}

/** The pile with a restock a beat after it empties, as the page's demo does. */
export function RestockingCalloutStack(props: {
	variant: 'inline' | 'banner'
}) {
	const [restock, setRestock] = createSignal(0)
	const [hidden, setHidden] = createSignal(false)
	return (
		<Show when={!hidden()}>
			<For each={[restock()]}>
				{() => (
					<FooterCalloutStack
						variant={props.variant}
						onEmpty={() => {
							setHidden(true)
							setTimeout(() => {
								setRestock((key) => key + 1)
								setHidden(false)
							}, 1600)
						}}
					/>
				)}
			</For>
		</Show>
	)
}
