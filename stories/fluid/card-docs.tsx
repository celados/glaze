import * as stylex from '@stylexjs/stylex'
import { createMemo, createSignal, For, Show } from 'solid-js'

import type { IconComponent } from '../../src/primitives/icon'

import {
	Card,
	CardButton,
	CardContent,
	CardDescription,
	CardFeature,
	CardFooter,
	CardGroup,
	CardHeader,
	CardImage,
	CardMedia,
	CardTitle,
} from '../../src/components/card'
import {
	IconCircle,
	IconLightbulb,
	IconMoon,
	IconPaintbrush,
	IconPalette,
	IconSearch,
	IconShield,
	IconSquareLibrary,
} from '../../src/components/icons'
import { colors, size } from '../../src/styles/tokens.stylex'
import {
	cardDocsAllItems,
	cardDocsBanner,
	cardDocsDefaults,
	cardDocsFrame,
	cardDocsFrames,
	cardDocsItems,
	cardDocsPromo,
	cardDocsThumb,
	type CardDocsArgs,
} from '../../verification/fluid/docs-data/card'

const canHover = '@media (hover: hover) and (pointer: fine)'

// The sections of the FF Card docs page (app/docs/card/page.tsx).
// "Playground" is lib/docs/playgrounds/card.tsx's `preview`, driven by the
// story's args; the others mirror the page's demos, which compose the same four
// feature cards a different way. The reference cases render the same
// (the removed FF reference app's docs/card.tsx).

const icons = {
	circle: IconCircle,
	shield: IconShield,
	palette: IconPalette,
	moon: IconMoon,
	search: IconSearch,
	lightbulb: IconLightbulb,
	paintbrush: IconPaintbrush,
	'square-library': IconSquareLibrary,
} satisfies Record<string, IconComponent>

const s = stylex.create({
	// `border border-border/60 overflow-hidden rounded-xl`
	promo: {
		overflow: 'hidden',
		borderRadius: 12,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: `color-mix(in oklab, ${colors.border} 60%, transparent)`,
	},
	restore: {
		fontSize: size.body,
		color: {
			default: colors.mutedForeground,
			':hover': { default: null, [canHover]: colors.foreground },
		},
		textDecorationLine: 'underline',
		textUnderlineOffset: 4,
		cursor: 'pointer',
		backgroundColor: 'transparent',
		borderWidth: 0,
		padding: 0,
	},
})

function frame(width: number) {
	return `width: ${width}px`
}

export const cardPlaygroundArgs: CardDocsArgs = { ...cardDocsDefaults }

export const cardPlaygroundArgTypes = {
	media: { control: 'select', options: ['icon', 'logo', 'image', 'none'] },
	orientation: { control: 'inline-radio', options: ['card', 'inline'] },
	columns: {
		control: 'inline-radio',
		options: [1, 2, 3],
		description: 'Inline cards are a one-column list, as in FF.',
	},
	border: { control: 'inline-radio', options: ['none', 'outlined'] },
	separated: {
		description: 'An image media forces separated tiles, as in FF.',
	},
} as const

export function CardPlayground(props: CardDocsArgs) {
	const [selectedIndex, setSelectedIndex] = createSignal(0)
	const inline = () => props.orientation === 'inline'
	const cols = () => (inline() ? 1 : Number(props.columns))
	const items = createMemo(() =>
		cardDocsAllItems.slice(0, cols() === 3 ? 6 : 4),
	)
	const activeSelected = () => Math.min(selectedIndex(), items().length - 1)
	const isImage = () => props.media === 'image'
	const isSmall = () => props.media === 'icon' || props.media === 'logo'
	const separated = () => isImage() || props.separated
	const hasButtons = () =>
		props.primaryBtn || props.secondaryBtn || props.ghostBtn
	// Stacked order: primary, secondary, ghost. A plain inline row reverses it so
	// the primary sits on the right; an inline image card drops the actions
	// below the text in the natural order.
	const reverse = () => inline() && !isImage()
	const small = (icon: IconComponent) => (
		<Show when={props.media === 'logo'} fallback={<CardMedia icon={icon} />}>
			<CardMedia logo={cardDocsThumb} size={32} />
		</Show>
	)
	return (
		<div style={frame(cardDocsFrame.width)} data-docs-frame>
			<CardGroup
				orientation={props.orientation}
				columns={cols()}
				border={props.border}
				separated={separated()}
				fluidHover={props.fluidHover}
			>
				<For each={items()}>
					{(item, i) => (
						<Card
							label={item.title}
							selected={props.selected && i() === activeSelected()}
							// Always a click target, so the fluid hover toggle has something
							// to light; selection only listens when it is on.
							onClick={() => {
								if (props.selected) setSelectedIndex(i())
							}}
						>
							<Show when={isImage()}>
								<CardImage src={cardDocsBanner} />
							</Show>
							<Show when={isSmall() && inline()}>
								{small(icons[item.icon])}
							</Show>
							<CardHeader>
								<Show when={isSmall() && !inline()}>
									{small(icons[item.icon])}
								</Show>
								<CardTitle>{item.title}</CardTitle>
								<Show when={props.description}>
									<CardDescription>{item.description}</CardDescription>
								</Show>
							</CardHeader>
							<Show when={hasButtons()}>
								<CardFooter>
									<Show
										when={reverse()}
										fallback={
											<>
												<Show when={props.primaryBtn}>
													<CardButton variant="primary">Get started</CardButton>
												</Show>
												<Show when={props.secondaryBtn}>
													<CardButton variant="secondary">
														Learn more
													</CardButton>
												</Show>
												<Show when={props.ghostBtn}>
													<CardButton>Connect</CardButton>
												</Show>
											</>
										}
									>
										<Show when={props.ghostBtn}>
											<CardButton>Connect</CardButton>
										</Show>
										<Show when={props.secondaryBtn}>
											<CardButton variant="secondary">Learn more</CardButton>
										</Show>
										<Show when={props.primaryBtn}>
											<CardButton variant="primary">Get started</CardButton>
										</Show>
									</Show>
								</CardFooter>
							</Show>
						</Card>
					)}
				</For>
			</CardGroup>
		</div>
	)
}

export function CardBasicExample() {
	return (
		<div style={frame(cardDocsFrames.basic)} data-docs-frame>
			<CardGroup orientation="inline">
				<For each={cardDocsItems}>
					{(item) => (
						<Card onClick={() => {}}>
							<CardMedia icon={icons[item.icon]} />
							<CardHeader>
								<CardTitle>{item.title}</CardTitle>
								<CardDescription>{item.description}</CardDescription>
							</CardHeader>
							<CardFooter>
								<CardButton>Connect</CardButton>
							</CardFooter>
						</Card>
					)}
				</For>
			</CardGroup>
		</div>
	)
}

export function CardGridExample() {
	return (
		<div style={frame(cardDocsFrames.grid)} data-docs-frame>
			<CardGroup columns={2} border="outlined" separated>
				<For each={cardDocsItems}>
					{(item) => (
						<Card onClick={() => {}}>
							<CardImage src={cardDocsBanner} />
							<CardHeader>
								<CardTitle>{item.title}</CardTitle>
								<CardDescription>{item.description}</CardDescription>
							</CardHeader>
							<CardFooter>
								<CardButton variant="primary">Get started</CardButton>
								<CardButton variant="secondary">Learn more</CardButton>
							</CardFooter>
						</Card>
					)}
				</For>
			</CardGroup>
		</div>
	)
}

export function CardOutlinedExample() {
	return (
		<div style={frame(cardDocsFrames.outlined)} data-docs-frame>
			<CardGroup orientation="inline" border="outlined">
				<For each={cardDocsItems}>
					{(item) => (
						<Card onClick={() => {}}>
							<CardMedia logo={cardDocsThumb} />
							<CardHeader>
								<CardTitle>{item.title}</CardTitle>
								<CardDescription>{item.description}</CardDescription>
							</CardHeader>
							<CardFooter>
								<CardButton variant="primary">Get started</CardButton>
							</CardFooter>
						</Card>
					)}
				</For>
			</CardGroup>
		</div>
	)
}

export function CardSeparatedExample() {
	return (
		<div style={frame(cardDocsFrames.separated)} data-docs-frame>
			<CardGroup orientation="inline" separated>
				<For each={cardDocsItems}>
					{(item) => (
						<Card onClick={() => {}}>
							<CardImage src={cardDocsBanner} />
							<CardHeader>
								<CardTitle>{item.title}</CardTitle>
								<CardDescription>{item.description}</CardDescription>
							</CardHeader>
							<CardFooter>
								<CardButton variant="primary">Get started</CardButton>
								<CardButton variant="secondary">Learn more</CardButton>
								<CardButton>Connect</CardButton>
							</CardFooter>
						</Card>
					)}
				</For>
			</CardGroup>
		</div>
	)
}

export function CardComposeExample() {
	const [dismissed, setDismissed] = createSignal(false)
	return (
		<Show
			when={!dismissed()}
			fallback={
				<button
					type="button"
					onClick={() => setDismissed(false)}
					{...stylex.attrs(s.restore)}
				>
					Restore card
				</button>
			}
		>
			<div style={frame(cardDocsFrames.compose)} data-docs-frame>
				<Card dismissible onDismiss={() => setDismissed(true)} styles={s.promo}>
					<CardImage src={cardDocsBanner} />
					<CardHeader>
						<CardTitle>{cardDocsPromo.title}</CardTitle>
					</CardHeader>
					<CardContent>
						<For each={cardDocsPromo.features}>
							{(feature) => (
								<CardFeature
									icon={icons[feature.icon]}
									title={feature.title}
									description={feature.description}
								/>
							)}
						</For>
					</CardContent>
					<CardFooter>
						<CardButton variant="primary">Get started</CardButton>
						<CardButton variant="ghost">Learn more</CardButton>
					</CardFooter>
				</Card>
			</div>
		</Show>
	)
}

export function CardSelectedExample() {
	// Clickable selection: one card carries the persistent fill, its title bolds,
	// and the group drops the dividers around it so the fill reads clean.
	const [selected, setSelected] = createSignal(1)
	return (
		<div style={frame(cardDocsFrames.selected)} data-docs-frame>
			<CardGroup orientation="inline">
				<For each={cardDocsItems}>
					{(item, i) => (
						<Card
							label={item.title}
							selected={selected() === i()}
							onClick={() => setSelected(i())}
						>
							<CardMedia icon={icons[item.icon]} />
							<CardHeader>
								<CardTitle>{item.title}</CardTitle>
								<CardDescription>{item.description}</CardDescription>
							</CardHeader>
						</Card>
					)}
				</For>
			</CardGroup>
		</div>
	)
}
